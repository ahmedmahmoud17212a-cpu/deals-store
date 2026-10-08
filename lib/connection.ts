import { getConnectionString } from '@netlify/database';

export const hasDatabase = () =>
  !!process.env.DATABASE_URL || process.env.DEALS_STORAGE === 'postgres';

export const usesLocalDemo = () =>
  process.env.STORE_MODE !== 'live' && process.env.DEALS_STORAGE !== 'postgres';

export function databaseUrl() {
  if (process.env.DATABASE_URL) return process.env.DATABASE_URL;
  if (process.env.DEALS_STORAGE === 'postgres') return getConnectionString();
  return undefined;
}
