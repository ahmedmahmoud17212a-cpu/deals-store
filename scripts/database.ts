import { promises as fs } from 'node:fs';
import postgres from 'postgres';
import { products } from '../lib/catalog';
if (!process.env.DATABASE_URL) throw new Error('Set DATABASE_URL in .env.local first.');
const sql = postgres(process.env.DATABASE_URL, {
  ssl: process.env.DATABASE_SSL === 'false' ? false : 'require',
});
try {
  await sql.begin(async (tx) => {
    await tx.unsafe(await fs.readFile('database/schema.sql', 'utf8'));
    for (const p of products)
      await tx`INSERT INTO inventory(id,stock) VALUES (${p.id},0) ON CONFLICT DO NOTHING`;
  });
  console.log(
    'Database ready. Products start at zero stock. Set actual quantities in Store Studio.',
  );
} finally {
  await sql.end();
}
