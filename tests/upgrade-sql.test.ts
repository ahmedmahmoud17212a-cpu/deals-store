import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { PGlite } from '@electric-sql/pglite';
import { pgliteSql } from './helpers/pglite-sql';
import { withDatabaseScope, scopedDatabase } from '../lib/database-scope';
import { products, catalogVersion, calculate } from '../lib/catalog';
import { createOrder, changeStatus, getOrder, catalogStock, type Order } from '../lib/store';
import { processNotifications } from '../lib/notifications';
import { scanLowStock } from '../lib/store-operations';
import { manageSharing } from '../lib/sharing-service';
import { matchesTrackingHash, sharedOrder } from '../lib/tracking';
test('isolated PostgreSQL migration, persisted orders, outbox leases, inventory, sharing and full local restore', async () => {
  const pg = new PGlite(),
    previous = { ...process.env };
  const sql = pgliteSql(pg),
    env = {
      ...process.env,
      STORE_MODE: 'live',
      DEALS_STORAGE: 'postgres',
      DATABASE_URL: 'postgres://unused.invalid/local-test',
      DEALS_RUNTIME: 'node',
      UPGRADE_SCHEMA_ENABLED: 'true',
      SHARED_TRACKING_ENABLED: 'true',
      SESSION_SECRET: 'test-sql-key-'.repeat(4),
      APP_URL: 'https://shop.example',
      ORDER_EMAIL_ENABLED: 'true',
      STATUS_EMAIL_ENABLED: 'true',
      CANCEL_EMAIL_ENABLED: 'false',
      SLACK_ORDERS_ENABLED: 'true',
      LOW_STOCK_SLACK_ENABLED: 'true',
      SMTP_USER: 'deals.customer.support@gmail.com',
      SMTP_PASSWORD: 'test-only',
      SLACK_WEBHOOK_URL: 'https://hooks.slack.com/services/TTEST/BTEST/TEST',
    };
  Object.assign(process.env, env);
  try {
    await pg.exec(readFileSync('database/schema.sql', 'utf8'));
    for (const p of products)
      await pg.query('INSERT INTO inventory(id,stock) VALUES($1,20)', [p.id]);
    const legacy: Order = {
      ...calculate([{ id: 'ember-flow', quantity: 1 }]),
      id: randomUUID(),
      reference: 'LEGACY-LOCAL-ONLY',
      owner: 'legacy-owner',
      key: randomUUID(),
      tokenHash: 'a'.repeat(64),
      createdAt: new Date().toISOString(),
      customer: {
        name: 'Local test',
        email: 'local@example.com',
        phone: '01012345678',
        city: 'Cairo',
        address: 'Local fixture only',
      },
      payment: 'cod',
      paymentStatus: 'due_on_delivery',
      status: 'confirmed',
      demo: false,
    };
    await pg.query(
      'INSERT INTO orders(id,reference,owner,idempotency_key,created_at,status,payload) VALUES($1,$2,$3,$4,$5,$6,$7)',
      [
        legacy.id,
        legacy.reference,
        legacy.owner,
        legacy.key,
        legacy.createdAt,
        legacy.status,
        JSON.stringify(legacy),
      ],
    );
    const original = (await pg.query('SELECT payload FROM orders')).rows;
    const migration = readFileSync('database/migrations/20261011-free-upgrade.sql', 'utf8');
    await pg.transaction((tx) => tx.exec(migration));
    await pg.transaction((tx) => tx.exec(migration));
    assert.deepEqual((await pg.query('SELECT payload FROM orders')).rows, original);
    await assert.rejects(pg.query('UPDATE store_settings SET low_stock_threshold=-1 WHERE id=1'));
    await withDatabaseScope(async () => {
      scopedDatabase(() => sql);
      const input = {
        items: [{ id: 'ember-flow', quantity: 2 }],
        customer: legacy.customer,
        payment: 'cod' as const,
        idempotencyKey: randomUUID(),
        language: 'ar' as const,
      };
      const order = await createOrder(input, 'test-owner', catalogVersion);
      const repeats = await Promise.all([
        createOrder(input, 'test-owner', catalogVersion),
        createOrder(input, 'test-owner', catalogVersion),
      ]);
      assert.ok(repeats.every((result) => !result.fresh && result.order.id === order.order.id));
      assert.equal((await catalogStock())['ember-flow'], 18);
      assert.equal((await catalogStock())['incense-10'], 18);
      assert.equal((await pg.query('SELECT * FROM notification_jobs')).rows.length, 2);
      let emailSends = 0,
        slackSends = 0;
      const processed = await processNotifications(sql, {
        env,
        factory: () => ({
          sendMail: async () => {
            emailSends++;
            return { accepted: ['local@example.com'] };
          },
          close() {},
        }),
        transport: (async () => {
          slackSends++;
          return new Response('ok');
        }) as typeof fetch,
      });
      assert.equal(processed.sent, 2);
      assert.equal(emailSends, 1);
      assert.equal(slackSends, 1);
      assert.equal((await processNotifications(sql, { env })).claimed, 0);
      await changeStatus(order.order.id, 'processing');
      await changeStatus(order.order.id, 'processing');
      assert.equal(
        (await pg.query("SELECT * FROM notification_jobs WHERE kind='status'")).rows.length,
        1,
      );
      const token = order.sharedToken!;
      assert.ok(matchesTrackingHash(token, (await getOrder(order.order.id))!.shareTokenHash));
      await manageSharing(order.order.id, 'regenerate', 'test-owner', false);
      assert.ok(!matchesTrackingHash(token, (await getOrder(order.order.id))!.shareTokenHash));
      await manageSharing(order.order.id, 'revoke', 'test-owner', false);
      const revoked = (await getOrder(order.order.id))!;
      assert.equal(revoked.shareTokenHash, undefined);
      assert.equal(revoked.tokenHash, order.order.tokenHash);
      assert.equal(sharedOrder(revoked).customerCanCancel, false);
      await assert.rejects(manageSharing(order.order.id, 'get', 'wrong-owner', false));
      const stockBefore = await catalogStock();
      await pg.query('UPDATE inventory SET stock=1 WHERE id=$1', ['ember-flow']);
      await scanLowStock();
      await scanLowStock();
      assert.equal(
        (await pg.query("SELECT * FROM notification_jobs WHERE kind='slack_stock'")).rows.length,
        1,
      );
      assert.equal((await catalogStock())['ember-flow'], 1);
      await pg.query('UPDATE inventory SET stock=10 WHERE id=$1', ['ember-flow']);
      await scanLowStock();
      await pg.query('UPDATE inventory SET stock=1 WHERE id=$1', ['ember-flow']);
      await scanLowStock();
      assert.equal(
        (await pg.query("SELECT * FROM notification_jobs WHERE kind='slack_stock'")).rows.length,
        2,
      );
      assert.equal((await catalogStock())['incense-10'], stockBefore['incense-10']);
      const countBefore = (await pg.query('SELECT id FROM orders')).rows.length;
      await pg.query('UPDATE inventory SET stock=0 WHERE id=$1', ['ember-flow']);
      await assert.rejects(
        createOrder({ ...input, idempotencyKey: randomUUID() }, 'test-owner', catalogVersion),
      );
      assert.equal((await pg.query('SELECT id FROM orders')).rows.length, countBefore);
      assert.equal((await catalogStock())['incense-10'], stockBefore['incense-10']);
      assert.deepEqual((await getOrder(legacy.id))?.customer, legacy.customer);
    });
    const dump = await pg.dumpDataDir();
    const restored = new PGlite({ loadDataDir: dump });
    try {
      for (const table of [
        'orders',
        'inventory',
        'notification_jobs',
        'stock_alert_state',
        'shop_catalog',
        'support_requests',
      ])
        assert.deepEqual(
          (await restored.query(`SELECT count(*)::int AS n FROM ${table}`)).rows,
          (await pg.query(`SELECT count(*)::int AS n FROM ${table}`)).rows,
        );
      assert.deepEqual(
        (await restored.query('SELECT payload FROM orders ORDER BY reference')).rows,
        (await pg.query('SELECT payload FROM orders ORDER BY reference')).rows,
      );
    } finally {
      await restored.close();
    }
  } finally {
    await pg.close();
    for (const key of Object.keys(process.env)) if (!(key in previous)) delete process.env[key];
    Object.assign(process.env, previous);
  }
});
