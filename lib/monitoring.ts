import { createHash, timingSafeEqual } from 'node:crypto';
import { z } from 'zod';
export const monitorReportSchema = z
  .object({
    status: z.enum(['healthy', 'website_failure', 'probe_failure']),
    checks: z
      .object({
        home: z.enum(['pass', 'fail', 'unknown']),
        studio: z.enum(['pass', 'fail', 'unknown']),
        api: z.enum(['pass', 'fail', 'unknown']),
        checkout: z.enum(['pass', 'fail', 'unknown']),
      })
      .strict(),
  })
  .strict()
  .refine(
    (r) => r.status !== 'healthy' || Object.values(r.checks).every((v) => v === 'pass'),
    'Healthy requires every check to pass.',
  );
export function monitorAuthorized(
  request: Request,
  env: Record<string, string | undefined> = process.env,
) {
  const expected = env.MONITOR_TOKEN;
  if (env.MONITORING_ENABLED !== 'true' || !expected || expected.length < 32) return false;
  const value = request.headers.get('authorization') || '';
  if (!value.startsWith('Bearer ') || value.length > 512) return false;
  const hash = (s: string) => createHash('sha256').update(s).digest();
  return timingSafeEqual(hash(value.slice(7)), hash(expected));
}
