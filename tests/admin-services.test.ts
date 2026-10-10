import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import path from 'node:path';
import { products, variantsFor, calculate, availableCartQuantity } from '../lib/catalog';
import { colourPreviewPhotos } from '../lib/colour-previews';

test('confirmed Ember finishes keep independent stock and prices with marked preview images', () => {
  const choices = variantsFor(products.find((p) => p.id === 'ember-flow')!);
  assert.deepEqual(
    choices.map((p) => p.colour!.id),
    ['red', 'black', 'gold', 'silver', 'blue'],
  );
  assert(choices.every((p) => p.price === 680 && p.heightCm === 26));
  assert(choices.slice(1).every((p) => colourPreviewPhotos.has(p.image)));
  assert.equal(
    availableCartQuantity(
      { id: 'ember-black', quantity: 1 },
      { 'ember-black': 0, 'ember-gold': 8, 'incense-10': 8 },
    ),
    0,
  );
  assert.equal(
    availableCartQuantity(
      { id: 'ember-gold', quantity: 1 },
      { 'ember-black': 0, 'ember-gold': 8, 'incense-10': 8 },
    ),
    8,
  );
  const quote = calculate([
    { id: 'ember-black', quantity: 1 },
    { id: 'ember-gold', quantity: 1 },
  ]);
  assert.equal(quote.total, 1289);
  assert.equal(quote.discount, 136);
  assert.deepEqual(
    quote.lines.filter((p) => !p.free).map((p) => p.colour!.id),
    ['black', 'gold'],
  );
});

function runLocal(context: { after(fn: () => void): void }, scenario: string) {
  const root = path.resolve(import.meta.dirname, '..');
  const dir = mkdtempSync(path.join(root, '.admin-test-'));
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
    const {products,catalogVersion}=require('./lib/catalog.ts');
    const {local}=require('./lib/store.ts');
    const {signSession}=require('./lib/http.ts');
    const expires=String(Date.now()+60000), admin='deals-admin='+expires+'.'+signSession(expires);
    const work=createWorkStore({page:'/api/studio/catalogue/route',buildId:'test',deploymentId:'test',previouslyRevalidatedTags:[],renderOpts:{cacheLifeProfiles:{},staticPageGenerationTimeout:60,cacheComponents:false,experimental:{isRoutePPREnabled:false,authInterrupts:false,useCacheTimeout:1000,durableUseCacheEntries:false}}});
    async function call(route,method='GET',body,session='a',isAdmin=false,origin='http://localhost:3000'){
      const request=new NextRequest('http://localhost:3000/api/'+route, {method,headers:{origin,cookie:'deals-visitor='+session.repeat(64)+(isAdmin?'; '+admin:''),'content-type':'application/json'},...(body===undefined?{}:{body:JSON.stringify(body)})});
      const req=createRequestStoreForAPI(request,{pathname:'/api/'+route},{tags:[],expirationsByCacheKind:new Map()},undefined,undefined,undefined);
      const handler=require('./app/api/'+route+'/route.ts')[method];
      const response=await workAsyncStorage.run(work,()=>workUnitAsyncStorage.run(req,()=>handler(request)));
      return {status:response.status,body:await response.json()};
    }
    async function main(){await local(d=>{d.orders=[];d.inventory=Object.fromEntries(products.map(p=>[p.id,50]));});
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
        AI_SUPPORT_ENABLED: 'false',
        OPENAI_API_KEY: '',
        ADMIN_PASSWORD: 'test-only',
        SESSION_SECRET: 'local-admin-integration-test-secret',
      },
    },
  );
  assert.equal(output.trim(), 'PASS');
}

test('Studio email tests require admin ownership and same origin, and never mutate orders or stock', (context) =>
  runLocal(
    context,
    String.raw`
  const before=await local(d=>structuredClone({orders:d.orders,inventory:d.inventory}));
  assert.equal((await call('studio','PATCH',{action:'email-test'})).status,401);
  assert.equal((await call('studio','PATCH',{action:'email-test'},'a',true,'https://untrusted.invalid')).status,400);
  const checked=await call('studio','PATCH',{action:'email-test',to:'attacker@example.com'},'a',true);
  assert.equal(checked.status,409);
  assert.deepEqual(checked.body,{ok:false,emailTest:'not_configured'});
  assert.equal((await call('studio','PATCH',{action:'email-test'},'a',true)).status,400);
  const after=await local(d=>structuredClone({orders:d.orders,inventory:d.inventory}));
  assert.deepEqual(after,before);
`,
  ));

test('Studio can save a complete new design with selected photos and its own initial stock', (context) =>
  runLocal(
    context,
    String.raw`
  const loaded=await call('studio/catalogue','GET',undefined,'a',true);
  const product={...products.find(p=>p.id==='ember-flow'),id:'artwork-test-new',designId:'design-test-new',designName:'New Burner',designAr:'مبخرة جديدة',name:'New Burner · Black · 21 cm',ar:'مبخرة جديدة · أسود · 21 سم',price:650,heightCm:21,colour:{id:'black',name:'Black',ar:'أسود',hex:'#252525'},gallery:[]};
  const saved=await call('studio/catalogue','POST',{product,action:'save',revision:loaded.body.revision,initialStock:4},'a',true);
  assert.equal(saved.status,200);assert.equal(saved.body.entries.length,loaded.body.entries.length+1);
  const catalog=await call('catalog');
  assert.equal(catalog.body.stock[product.id],4);
  assert.equal(catalog.body.products.find(p=>p.id===product.id).designName,'New Burner');
`,
  ));

test('admin catalogue authorizes edits, rejects stale changes and preserves historical orders', (context) =>
  runLocal(
    context,
    String.raw`
  assert.equal((await call('studio/catalogue')).status,401);
  let loaded=await call('studio/catalogue','GET',undefined,'a',true);
  assert.equal(loaded.status,200);assert(loaded.body.photos.includes('/products/ember-black-preview.png'));
  const original=loaded.body.entries.find(p=>p.id==='ember-flow');
  const checkout={customer:{name:'Local Buyer',email:'local@example.com',phone:'01012345678',city:'Cairo',address:'Local test address'},items:[{id:original.id,quantity:1}],payment:'cod',idempotencyKey:randomUUID(),quoteVersion:catalogVersion};
  const order=await call('orders','POST',checkout);assert.equal(order.status,201);assert.equal(order.body.order.total,745);
  const edited={...original,price:710,name:'Renamed Ember · Ruby · 26 cm',designName:'Renamed Ember'};
  const body={product:edited,action:'save',revision:loaded.body.revision};
  assert.equal((await call('studio/catalogue','POST',body,'a',false)).status,401);
  assert.equal((await call('studio/catalogue','POST',body,'a',true,'https://untrusted.invalid')).status,400);
  assert.equal((await call('studio/catalogue','POST',{...body,product:{...edited,image:'/products/missing.jpg'}},'a',true)).status,400);
  let changed=await call('studio/catalogue','POST',body,'a',true);assert.equal(changed.status,200);
  assert(changed.body.entries.filter(p=>p.designId==='ember').every(p=>p.price===710&&p.designName==='Renamed Ember'));
  assert.equal((await call('studio/catalogue','POST',body,'a',true)).status,409);
  assert.equal((await call('orders','POST',{...checkout,idempotencyKey:randomUUID()})).status,409);
  const publicCatalog=await call('catalog');assert.notEqual(publicCatalog.body.quoteVersion,catalogVersion);
  const newOrder=await call('orders','POST',{...checkout,idempotencyKey:randomUUID(),quoteVersion:publicCatalog.body.quoteVersion});assert.equal(newOrder.status,201);assert.equal(newOrder.body.order.total,775);
  const orders=await call('orders');assert.equal(orders.body.orders.find(p=>p.id===order.body.order.id).total,745);assert.match(orders.body.orders.find(p=>p.id===order.body.order.id).lines[0].name,/Ember Flow/);
  const newColour={...edited,id:'ember-test-green',colour:{id:'green',name:'Green',ar:'أخضر',hex:'#229977'}};
  const duplicate=await call('studio/catalogue','POST',{product:{...edited,id:'duplicate-red'},action:'save',revision:changed.body.revision},'a',true);assert.equal(duplicate.status,400);
  changed=await call('studio/catalogue','POST',{product:newColour,action:'save',revision:changed.body.revision,initialStock:3},'a',true);assert.equal(changed.status,200);
  assert.equal((await call('catalog')).body.stock['ember-test-green'],3);
  changed=await call('studio/catalogue','POST',{product:newColour,action:'archive',revision:changed.body.revision},'a',true);assert.equal(changed.status,200);assert(!(await call('catalog')).body.products.some(p=>p.id===newColour.id));
  changed=await call('studio/catalogue','POST',{product:newColour,action:'restore',revision:changed.body.revision},'a',true);assert.equal(changed.status,200);assert((await call('catalog')).body.products.some(p=>p.id===newColour.id));
  assert.equal((await call('studio/catalogue','POST',{product:products.find(p=>p.id==='incense-10'),action:'archive',revision:changed.body.revision},'a',true)).status,400);
`,
  ));

test('support inbox keeps requests private and delivers one idempotent admin reply to the customer', (context) =>
  runLocal(
    context,
    String.raw`
  assert.equal((await call('studio/support')).status,401);
  const input={name:'Preview Customer',email:'preview@example.com',message:'Please help me choose a burner for my room.',orderReference:'DLS-TEST',idempotencyKey:randomUUID()};
  const created=await call('customer-support','POST',input);assert.equal(created.status,201);assert.equal(created.body.request.status,'open');assert.equal('owner' in created.body.request,false);assert.equal('key' in created.body.request,false);
  const duplicate=await call('customer-support','POST',input);assert.equal(duplicate.body.request.id,created.body.request.id);
  const other=await call('customer-support','POST',{...input,idempotencyKey:randomUUID(),name:'Another Customer'},'b');assert.equal(other.status,201);
  assert.equal((await call('customer-support','GET',undefined,'a')).body.requests.length,1);assert.equal((await call('customer-support','GET',undefined,'b')).body.requests.length,1);assert.equal((await call('customer-support','GET',undefined,'c')).body.requests.length,0);
  const inbox=await call('studio/support','GET',undefined,'a',true);assert.equal(inbox.body.requests.length,2);
  const reply={id:created.body.request.id,status:'resolved',reply:'Cascade has a tall oval shape and five finishes. We can help you compare them.',replyId:randomUUID()};
  assert.equal((await call('studio/support','PATCH',reply)).status,401);
  assert.equal((await call('studio/support','PATCH',reply,'a',true,'https://untrusted.invalid')).status,400);
  assert.equal((await call('studio/support','PATCH',reply,'a',true)).status,200);
  assert.equal((await call('studio/support','PATCH',reply,'a',true)).status,200);
  const mine=(await call('customer-support')).body.requests[0];assert.equal(mine.status,'resolved');assert.equal(mine.replies.length,1);assert.equal(mine.replies[0].content,reply.reply);
  const theirs=(await call('customer-support','GET',undefined,'b')).body.requests[0];assert.equal(theirs.status,'open');assert.equal(theirs.replies.length,0);
  assert.equal((await call('customer-support','POST',{...input,idempotencyKey:randomUUID()},'a','', 'https://untrusted.invalid')).status,400);
`,
  ));
