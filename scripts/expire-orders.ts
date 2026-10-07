import { database, type Order } from '../lib/store';
if (process.env.STORE_MODE !== 'live')
  throw new Error('Reservation expiration is for live mode only.');
const sql = database();
try {
  let count = 0;
  await sql.begin(async (tx) => {
    const rows = await tx<
      { payload: Order }[]
    >`SELECT payload FROM orders WHERE status='awaiting_payment' AND created_at<NOW()-INTERVAL '2 hours' ORDER BY created_at FOR UPDATE SKIP LOCKED LIMIT 100`;
    for (const { payload: order } of rows) {
      for (const line of [...order.lines].sort((a, b) => a.id.localeCompare(b.id)))
        await tx`UPDATE inventory SET stock=stock+${line.quantity} WHERE id=${line.id}`;
      order.status = 'expired';
      await tx`UPDATE orders SET status='expired',payload=${tx.json(order)} WHERE id=${order.id}`;
      count++;
    }
    await tx`DELETE FROM request_limits WHERE window<${Math.floor(Date.now() / 60000) - 10}`;
  });
  console.log(`Expired ${count} unpaid reservations.`);
} finally {
  await sql.end();
}
