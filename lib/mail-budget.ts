import type postgres from 'postgres';
export async function reserveMailAllowance(sql: postgres.Sql, env = process.env) {
  const parsed = Number(env.SMTP_DAILY_LIMIT || 100);
  const limit = Number.isInteger(parsed) ? Math.max(1, Math.min(100, parsed)) : 100;
  // Reserve before any send; SMTP retries and cancellations share the same allowance.
  // A 24-hour window is conservative: two UTC-day bursts cannot bypass this guard.
  return sql.begin(async tx => {
    await tx`SELECT pg_advisory_xact_lock(827019301)`;
    // Separate statement after the lock: its READ COMMITTED snapshot includes prior reservations.
    const result = await tx<{allowed:boolean}[]>`INSERT INTO mail_send_reservations(created_at)
      SELECT NOW() WHERE (SELECT count(*) FROM mail_send_reservations WHERE created_at>NOW()-INTERVAL '24 hours')<${limit} RETURNING true AS allowed`;
    return !!result[0]?.allowed;
  });
}
