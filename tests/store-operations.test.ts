import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { csvCell,ordersCsv,lowStockEntries } from '../lib/store-operations';
import { products,calculate } from '../lib/catalog';
import type { Order } from '../lib/store';
test('CSV protects formula injection including whitespace and quotes; includes business details without credentials',()=>{
  for(const value of ['=HYPERLINK("bad")',' +SUM(A1)','\t@danger','-danger']) assert.ok(csvCell(value).startsWith('"\''));
  assert.equal(csvCell('safe "quoted", text'),'"safe ""quoted"", text"');
  const order={...calculate([{id:'ember-flow',quantity:1}]),reference:'REF',createdAt:'2026-10-11',status:'confirmed',payment:'cod',paymentStatus:'due_on_delivery',customer:{name:'=evil',email:'buyer@example.com',phone:'01012345678',city:'Cairo',address:'address'},tokenHash:'SECRET',owner:'SECRET'} as Order;
  const csv=ordersCsv([order]);assert.ok(csv.startsWith('\uFEFF'));assert.match(csv,/buyer@example.com/);assert.match(csv,/Delivery EGP/);assert.match(csv,/Order total EGP/);assert.ok(!csv.includes('SECRET'));assert.match(csv,/'=evil/);
});
test('low stock warnings honour threshold without modifying stock or products',()=>{
  const list=products.slice(0,2),stock={[list[0].id]:3,[list[1].id]:5},snapshot=JSON.stringify(stock);
  assert.equal(lowStockEntries(list,stock,2).length,0);assert.equal(lowStockEntries(list,stock,4).length,1);assert.equal(lowStockEntries(list,stock,5).length,2);
  assert.equal(JSON.stringify(stock),snapshot);
});
test('CSV and operation endpoints require owner authentication before private reads; sandbox test avoids live webhook',()=>{
  for(const path of ['app/api/studio/export/route.ts','app/api/studio/operations/route.ts']) {
    const source=readFileSync(path,'utf8');const auth=source.search(/!\s*\(?\s*await isAdmin\(\)/);const read=source.search(/try\s*\{/);assert.ok(auth>=0 && read>auth);
    assert.match(source,/no-store/);
  }
  const service=readFileSync('lib/store-operations.ts','utf8');assert.match(service,/SLACK_TEST_WEBHOOK_URL\s*===\s*process.env.SLACK_WEBHOOK_URL/);assert.match(service,/ON CONFLICT\(event_key\) DO NOTHING/);
});
