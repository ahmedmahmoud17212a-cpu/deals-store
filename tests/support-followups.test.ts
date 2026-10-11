import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import path from 'node:path';

function runLocal(context: { after(fn: () => void): void }, scenario: string) {
  const root = path.resolve(import.meta.dirname, '..');
  const dir = mkdtempSync(path.join(root, '.support-followup-test-'));
  assert.equal(path.dirname(path.resolve(dir)), root);
  context.after(() => rmSync(dir, { recursive: true, force: true }));
  const bootstrap = String.raw`
    require('next/dist/server/node-environment-baseline');
    const assert=require('node:assert/strict');
    const {randomUUID}=require('node:crypto');
    const {NextRequest}=require('next/server');
    const {createWorkStore}=require('next/dist/server/async-storage/work-store');
    const {createRequestStoreForAPI}=require('next/dist/server/async-storage/request-store');
    const {workAsyncStorage}=require('next/dist/server/app-render/work-async-storage.external');
    const {workUnitAsyncStorage}=require('next/dist/server/app-render/work-unit-async-storage.external');
    const {local,rateLimit}=require('./lib/store.ts');
    const {signSession}=require('./lib/http.ts');
    const expires=String(Date.now()+60000), admin='deals-admin='+expires+'.'+signSession(expires);
    const work=createWorkStore({page:'/api/customer-support/route',buildId:'test',deploymentId:'test',previouslyRevalidatedTags:[],renderOpts:{cacheLifeProfiles:{},staticPageGenerationTimeout:60,cacheComponents:false,experimental:{isRoutePPREnabled:false,authInterrupts:false,useCacheTimeout:1000,durableUseCacheEntries:false}}});
    async function call(route,method='GET',body,session='a',isAdmin=false,origin='http://localhost:3000'){
      const request=new NextRequest('http://localhost:3000/api/'+route,{method,headers:{origin,cookie:(session?'deals-visitor='+session.repeat(64):'')+(isAdmin?'; '+admin:''),'content-type':'application/json'},...(body===undefined?{}:{body:JSON.stringify(body)})});
      const req=createRequestStoreForAPI(request,{pathname:'/api/'+route},{tags:[],expirationsByCacheKind:new Map()},undefined,undefined,undefined);
      const response=await workAsyncStorage.run(work,()=>workUnitAsyncStorage.run(req,()=>require('./app/api/'+route+'/route.ts')[method](request)));
      return {status:response.status,headers:response.headers,body:await response.json()};
    }
    async function create(){
      const result=await call('customer-support','POST',{name:'Local Customer',email:'local@example.com',message:'Can you help me choose the right burner?',idempotencyKey:randomUUID()});
      assert.equal(result.status,201);return result.body.request;
    }
    async function main(){await local(d=>{d.supportRequests=[];});
  `;
  const output = execFileSync(
    process.execPath,
    [
      '--import',
      'tsx',
      '--eval',
      bootstrap +
        scenario +
        String.raw`
      console.log('PASS');} main().catch(e=>{console.error(e);process.exitCode=1;});`,
    ],
    {
      cwd: root,
      encoding: 'utf8',
      timeout: 30000,
      env: {
        ...process.env,
        STORE_MODE: 'demo',
        DEALS_STORAGE: 'local',
        DATABASE_URL: '',
        DEALS_DEMO_DIR: dir,
        APP_URL: 'http://localhost:3000',
        ONLINE_PAYMENTS_ENABLED: 'false',
        CANCEL_EMAIL_ENABLED: 'false',
        SUPPORT_AI_ENABLED: 'false',
        OPENAI_API_KEY: '',
        ADMIN_PASSWORD: 'test-only',
        SESSION_SECRET: 'local-support-followup-integration-test-secret',
      },
    },
  );
  assert.equal(output.trim(), 'PASS');
}

test('customer support follow-ups reject forged fields, wrong owners and cross-site writes', (context) =>
  runLocal(
    context,
    String.raw`
  const ticket=await create(), reply={id:ticket.id,reply:'One more question about the silver finish.',replyId:randomUUID()};
  for(const body of [{...reply,id:'invalid'}, {...reply,replyId:'invalid'}, {...reply,reply:'  '}, {...reply,reply:'x'.repeat(1501)}, {...reply,status:'resolved'}, {...reply,role:'admin'}, {...reply,owner:'forged'}, {...reply,key:'forged'}]){
    const rejected=await call('customer-support','PATCH',body);assert.equal(rejected.status,400);assert.equal(rejected.headers.get('cache-control'),'no-store');
  }
  assert.equal((await call('customer-support','PATCH',reply,'a',false,'https://untrusted.invalid')).status,400);
  assert.equal((await call('customer-support','PATCH',reply,null)).status,404);
  const outsider=await call('customer-support','PATCH',reply,'b');assert.equal(outsider.status,404);assert.deepEqual(outsider.body,{error:'Request not found.'});
  const unknown=await call('customer-support','PATCH',{...reply,id:randomUUID()});assert.equal(unknown.status,404);assert.deepEqual(unknown.body,outsider.body);
  const mine=(await call('customer-support')).body.requests[0];assert.deepEqual(mine,ticket);
  assert.deepEqual((await call('customer-support','GET',undefined,'b')).body.requests,[]);
  const saved=await call('customer-support','PATCH',{...reply,reply:'  '+reply.reply+'  '});assert.equal(saved.status,200);
  assert.equal(saved.body.request.replies[0].content,reply.reply);assert.equal(saved.body.request.replies[0].role,'customer');
  assert.equal('owner' in saved.body.request,false);assert.equal('key' in saved.body.request,false);
`,
  ));

test('customer follow-ups reopen resolved conversations once and preserve the team reply on retry', (context) =>
  runLocal(
    context,
    String.raw`
  const ticket=await create();
  const adminReply={id:ticket.id,status:'resolved',reply:'The team recommends Silver for your room.',replyId:randomUUID()};
  assert.equal((await call('studio/support','PATCH',adminReply,'a',true)).status,200);
  await local(d=>{delete d.supportRequests[0].replies[0].role;});
  const reply={id:ticket.id,reply:'Could you also explain how to care for it?',replyId:randomUUID()};
  const concurrent=await Promise.all([call('customer-support','PATCH',reply),call('customer-support','PATCH',reply)]);
  assert(concurrent.every(result=>result.status===200));
  let mine=(await call('customer-support')).body.requests[0];assert.equal(mine.status,'open');assert.equal(mine.replies.length,2);
  assert.equal(mine.replies[0].role,undefined);assert.equal(mine.replies[1].role,'customer');
  const resolved=await call('studio/support','PATCH',{id:ticket.id,status:'resolved',reply:'Wipe gently after it has cooled.',replyId:randomUUID()},'a',true);
  assert.equal(resolved.status,200);assert.equal(resolved.body.request.replies[2].role,'admin');
  const retry=await call('customer-support','PATCH',{...reply,reply:'A retry cannot replace the saved message.'});assert.equal(retry.status,200);
  assert.equal(retry.body.request.status,'resolved');assert.equal(retry.body.request.replies.length,3);assert.equal(retry.body.request.replies[1].content,reply.reply);
  assert.equal((await call('customer-support','PATCH',{...reply,replyId:adminReply.replyId})).status,409);
  assert.equal((await call('customer-support','PATCH',{...reply,replyId:randomUUID(),reply:'Thank you. I have another question.'})).status,200);
  const inbox=(await call('studio/support','GET',undefined,'a',true)).body.requests[0];assert.equal(inbox.status,'open');assert.equal(inbox.replies.length,4);assert.equal(inbox.replies.at(-1).role,'customer');
  assert.equal('owner' in inbox,false);assert.equal('key' in inbox,false);
`,
  ));

test('reply limit still permits idempotent retries and visitor quota blocks new writes', (context) =>
  runLocal(
    context,
    String.raw`
  const ticket=await create(), retryId=randomUUID();
  await local(d=>{d.supportRequests[0].replies=Array.from({length:100},(_,i)=>({id:i===99?retryId:randomUUID(),content:'Saved customer message '+i,createdAt:new Date().toISOString(),role:'customer'}));d.supportRequests[0].status='resolved';});
  const newReply={id:ticket.id,reply:'A new message above the cap.',replyId:randomUUID()};
  assert.equal((await call('customer-support','PATCH',newReply)).status,409);
  const replay=await call('customer-support','PATCH',{...newReply,replyId:retryId});assert.equal(replay.status,200);assert.equal(replay.body.request.status,'resolved');
  for(let i=0;i<4;i++)assert.equal((await call('customer-support','PATCH',{...newReply,replyId:randomUUID()})).status,409);
  assert.equal((await call('customer-support','PATCH',{...newReply,replyId:randomUUID()})).status,429);
  const mine=(await call('customer-support')).body.requests[0];assert.equal(mine.replies.length,100);assert.equal(mine.replies.at(-1).content,'Saved customer message 99');assert.equal(mine.status,'resolved');
`,
  ));

test('shared support reply quota stops writes across visitors', (context) =>
  runLocal(
    context,
    String.raw`
  const ticket=await create();for(let i=0;i<59;i++)await rateLimit('ticket-reply-global',60);
  const reply={id:ticket.id,reply:'A permitted follow-up message.',replyId:randomUUID()};
  assert.equal((await call('customer-support','PATCH',reply)).status,200);
  assert.equal((await call('customer-support','PATCH',{...reply,replyId:randomUUID()})).status,429);
  const mine=(await call('customer-support')).body.requests[0];assert.equal(mine.replies.length,1);assert.equal(mine.replies[0].content,reply.reply);
`,
  ));
