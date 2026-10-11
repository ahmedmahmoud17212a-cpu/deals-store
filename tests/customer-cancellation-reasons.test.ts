import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import path from 'node:path';
import type postgres from 'postgres';
import { calculate } from '../lib/catalog';
import { changeStatusInTransaction, digest, type Order } from '../lib/store';
import {
  customerCancellationReasons,
  parseCustomerCancellationReason,
} from '../lib/cancellation-reasons';

test('customer reasons require a customer-only choice and bounded Other text', () => {
  for (const value of [
    undefined,
    null,
    [],
    {},
    'changed_mind',
    { code: '' },
    { code: 'customer_requested' },
    { code: 'item_unavailable' },
    { code: 'dispatch_delay' },
    { code: 'forged' },
    { code: 'other' },
    { code: 'other', message: '  ' },
    { code: 'other', message: 123 },
    { code: 'other', message: 'x'.repeat(301) },
  ])
    assert.throws(() => parseCustomerCancellationReason(value), /reason/);
  for (const choice of customerCancellationReasons.filter((reason) => reason.code !== 'other')) {
    const canonical = parseCustomerCancellationReason({ code: choice.code });
    assert(canonical.message.length > 0);
    assert.deepEqual(
      parseCustomerCancellationReason({
        code: choice.code,
        message: 'Forged message: payment refunded.',
      }),
      canonical,
    );
    assert(choice.label.length > 0 && choice.ar.length > 0);
  }
  assert.deepEqual(
    parseCustomerCancellationReason({ code: 'other', message: '  My plans changed.  ' }),
    { code: 'other', message: 'My plans changed.' },
  );
  assert.equal(
    parseCustomerCancellationReason({ code: 'other', message: ' ' + 'x'.repeat(300) + ' ' }).message
      .length,
    300,
  );
});

test('actual customer cancellation route rejects missing and forged reasons without changing an order', (context) => {
  const root = path.resolve(import.meta.dirname, '..');
  const dir = mkdtempSync(path.join(root, '.customer-cancel-test-'));
  assert.equal(path.dirname(path.resolve(dir)), root);
  context.after(() => rmSync(dir, { recursive: true, force: true }));
  const scenario = String.raw`
    require('next/dist/server/node-environment-baseline');
    const assert=require('node:assert/strict');
    const {randomUUID}=require('node:crypto');
    const {NextRequest}=require('next/server');
    const {createWorkStore}=require('next/dist/server/async-storage/work-store');
    const {createRequestStoreForAPI}=require('next/dist/server/async-storage/request-store');
    const {workAsyncStorage}=require('next/dist/server/app-render/work-async-storage.external');
    const {workUnitAsyncStorage}=require('next/dist/server/app-render/work-unit-async-storage.external');
    const {calculate,products}=require('./lib/catalog.ts');
    const {local,digest}=require('./lib/store.ts');
    const {POST}=require('./app/api/orders/[id]/cancel/route.ts');
    const work=createWorkStore({page:'/api/orders/[id]/cancel/route',buildId:'test',deploymentId:'test',previouslyRevalidatedTags:[],renderOpts:{cacheLifeProfiles:{},staticPageGenerationTimeout:60,cacheComponents:false,experimental:{isRoutePPREnabled:false,authInterrupts:false,useCacheTimeout:1000,durableUseCacheEntries:false}}});
    const order={...calculate([{id:'ember-flow',quantity:2},{id:'incense-10',quantity:1}]),id:randomUUID(),reference:'DLS-LOCAL-REASONS',owner:digest('a'.repeat(64)),key:randomUUID(),tokenHash:digest('private-local-token'),createdAt:'2026-10-09T00:00:00Z',customer:{name:'Local Buyer',email:'local@example.com',phone:'01012345678',city:'Cairo',address:'Local test address'},payment:'cod',paymentStatus:'due_on_delivery',status:'confirmed',demo:true};
    async function call(body,session='a',origin='http://localhost:3000',id=order.id){
      const request=new NextRequest('http://localhost:3000/api/orders/'+id+'/cancel',{method:'POST',headers:{origin,cookie:'deals-visitor='+session.repeat(64),'content-type':'application/json'},body:JSON.stringify(body)});
      const req=createRequestStoreForAPI(request,{pathname:'/api/orders/'+id+'/cancel'},{tags:[],expirationsByCacheKind:new Map()},undefined,undefined,undefined);
      const response=await workAsyncStorage.run(work,()=>workUnitAsyncStorage.run(req,()=>POST(request,{params:Promise.resolve({id})})));
      return {status:response.status,body:await response.json()};
    }
    async function snapshot(){return local(d=>structuredClone(d),false);}
    async function main(){
      await local(d=>{d.orders=[structuredClone(order)];d.inventory=Object.fromEntries(products.map(p=>[p.id,50]));});
      const original=await snapshot();
      for(const reason of [undefined,null,[],{},'changed_mind',{code:'customer_requested'},{code:'item_unavailable'},{code:'forged'},{code:'other',message:' '},{code:'other',message:'x'.repeat(301)}]){
        const response=await call({reason});assert.equal(response.status,400);assert.deepEqual(await snapshot(),original);
      }
      assert.equal((await call({reason:{code:'changed_mind'}},'b')).status,404);assert.deepEqual(await snapshot(),original);
      assert.equal((await call({reason:{code:'changed_mind'},token:'wrong-token'},'b')).status,404);assert.deepEqual(await snapshot(),original);
      assert.equal((await call({reason:{code:'changed_mind'}},'a','https://untrusted.invalid')).status,400);assert.deepEqual(await snapshot(),original);
      const cancelled=await call({reason:{code:'changed_mind',message:'Forged payment refund claim.'}});assert.equal(cancelled.status,200);
      assert.equal(cancelled.body.order.status,'cancelled');assert.equal(cancelled.body.emailStatus,'not_required');
      assert.deepEqual(cancelled.body.order.cancellationReason,{code:'changed_mind',message:'Your order was cancelled because you changed your mind.'});
      assert.equal(cancelled.body.order.total,order.total);assert.deepEqual(cancelled.body.order.lines,JSON.parse(JSON.stringify(order.lines)));
      const after=await snapshot();assert.deepEqual(after.inventory,original.inventory);
      const retry=await call({reason:{code:'other',message:'A different reason on retry'}});assert.equal(retry.status,200);assert.deepEqual(retry.body.order.cancellationReason,cancelled.body.order.cancellationReason);assert.deepEqual(await snapshot(),after);
      assert.equal((await call({reason:{code:'duplicate_order'}},'b')).status,404);assert.deepEqual(await snapshot(),after);
      const tokenOrder={...structuredClone(order),id:randomUUID(),key:randomUUID(),reference:'DLS-LOCAL-TOKEN'};
      const shipped={...structuredClone(order),id:randomUUID(),key:randomUUID(),reference:'DLS-LOCAL-SHIPPED',status:'shipped'};
      const paid={...structuredClone(order),id:randomUUID(),key:randomUUID(),reference:'DLS-LOCAL-PAID',paymentStatus:'paid'};
      await local(d=>{d.orders.push(tokenOrder,shipped,paid);});
      const tokenResult=await call({token:'private-local-token',reason:{code:'other',message:'  My plans have changed.  '}},'b','http://localhost:3000',tokenOrder.id);
      assert.equal(tokenResult.status,200);assert.deepEqual(tokenResult.body.order.cancellationReason,{code:'other',message:'My plans have changed.'});
      const terminalSnapshot=await snapshot();
      assert.equal((await call({reason:{code:'ordered_by_mistake'}},'a','http://localhost:3000',shipped.id)).status,409);
      assert.equal((await call({reason:{code:'delivery_timing'}},'a','http://localhost:3000',paid.id)).status,409);
      assert.deepEqual(await snapshot(),terminalSnapshot);
      console.log('PASS');
    }
    main().catch(e=>{console.error(e);process.exitCode=1;});
  `;
  const output = execFileSync(process.execPath, ['--import', 'tsx', '--eval', scenario], {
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
      SESSION_SECRET: 'local-cancellation-test-only',
    },
  });
  assert.equal(output.trim(), 'PASS');
});

test('a selected customer reason survives replay while reserved stock and the email job change once', async () => {
  const original: Order = {
    ...calculate([
      { id: 'ember-flow', quantity: 2 },
      { id: 'incense-10', quantity: 1 },
    ]),
    id: 'd82f4446-e635-4f44-bf61-e4c12202b3b8',
    reference: 'DLS-LOCAL-LOCK',
    owner: 'local-owner',
    key: 'local-key',
    tokenHash: digest('local-token'),
    createdAt: '2026-10-09T00:00:00Z',
    customer: {
      name: 'Local buyer',
      email: 'local@example.com',
      phone: '01012345678',
      city: 'Cairo',
      address: 'Local test address',
    },
    payment: 'cod',
    paymentStatus: 'due_on_delivery',
    status: 'processing',
    demo: false,
  };
  let saved = structuredClone(original),
    jobs = 0,
    events = 0,
    writes = 0;
  const stock: Record<string, number> = {};
  const tx = Object.assign(
    (strings: TemplateStringsArray, ...values: unknown[]) => {
      const query = strings.join('?');
      if (query.startsWith('SELECT payload'))
        return Promise.resolve([{ payload: structuredClone(saved) }]);
      writes++;
      if (query.startsWith('UPDATE orders')) saved = values[1] as Order;
      if (query.startsWith('UPDATE inventory'))
        stock[values[1] as string] = (stock[values[1] as string] || 0) + (values[0] as number);
      if (query.startsWith('INSERT INTO order_events')) events++;
      if (query.startsWith('INSERT INTO cancellation_email_jobs')) jobs++;
      return Promise.resolve([]);
    },
    { json: (value: unknown) => structuredClone(value) },
  ) as unknown as postgres.TransactionSql;
  const selected = parseCustomerCancellationReason({
    code: 'ordered_by_mistake',
    message: 'Forged reason',
  });
  const access = { owner: null, tokenHash: original.tokenHash };
  await changeStatusInTransaction(tx, original.id, 'cancelled', selected, access);
  assert.equal(saved.cancellationReason?.code, 'ordered_by_mistake');
  assert.equal(
    saved.cancellationReason?.message,
    'Your order was cancelled because it was placed by mistake.',
  );
  assert.equal(saved.total, original.total);
  assert.deepEqual(saved.lines, original.lines);
  assert.deepEqual(stock, { 'ember-flow': 2, 'incense-10': 3 });
  assert.equal(jobs, 1);
  assert.equal(events, 1);
  const writeCount = writes;
  const retry = await changeStatusInTransaction(
    tx,
    original.id,
    'cancelled',
    parseCustomerCancellationReason({ code: 'delivery_timing' }),
    access,
  );
  assert.equal(retry.changed, false);
  assert.equal(writes, writeCount);
  assert.equal(saved.cancellationReason?.code, 'ordered_by_mistake');
  await assert.rejects(
    changeStatusInTransaction(tx, original.id, 'cancelled', selected, { owner: 'wrong-owner' }),
    /Order not found/,
  );
  assert.equal(writes, writeCount);
  assert.equal(jobs, 1);
  assert.equal(events, 1);
});
