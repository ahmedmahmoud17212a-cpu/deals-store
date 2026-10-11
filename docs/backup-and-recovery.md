# Protected database backup and recovery

Backup verification completed on 2026-10-11. The owner-approved additive production migration completed at 19:59:59 UTC, with all seven legacy business-table fingerprints unchanged, five orders and 32 inventory rows preserved. CSV is a useful owner-only export, not a backup of inventory, catalogue, event history, support conversations, notification jobs or access controls. Do not email dumps or store them in GitHub, public storage or the website's public directory.

## Verified recovery evidence

- Neon Free production manual snapshot: 2026-10-11 18:28:26 UTC. Restored through multi-step restore into separate branch `br-quiet-bonus-b9nxm71d`; production connections were not migrated.
- All seven legacy business tables matched production by row counts and sorted full-row fingerprints. Five orders and 32 inventory rows were preserved. The additive migration ran twice on the restored copy without changing any legacy business record. Ephemeral request-limit rows were excluded from the business fingerprint comparison.
- Official PostgreSQL 18.6 Windows backup clients match the hosted server version. Windows Defender scanned the downloaded vendor archive and found no threats.
- Full custom-format pg_dump: 19,545 bytes. Its SHA-256, table fingerprints, version and UTC timestamps are recorded in a private manifest outside Git.
- The dump is encrypted with AES-256-GCM; the random key is RSA-wrapped and the private key protected by Windows DPAPI. The backup directory allows access only to the current Windows owner. Encryption was reversed and the recovered SHA-256 checked before pg_restore.
- pg_restore completed in new database `deals_backup_verify_20261011` on the isolated branch. The restored legacy records matched the production backup. The migration then ran twice, preserving those records again.
- No production orders, catalogue rows or inventory were changed during these backup checks. The production schema was subsequently extended by the separately approved migration. The full dump is retained only in encrypted form; the temporary plaintext dump was removed.

Private recovery files are under the workspace's `work/protected-upgrade-backup` directory, outside the repository. Keep its encrypted dump, manifest and wrapped key together with the protected `work/slack-key.dpapi` and recovery helper. Windows DPAPI requires the same user profile; a copied dump alone will not recover on another PC. The independent Neon snapshot provides another recovery path. Before moving computers, arrange a secure owner-controlled transfer of the recovery key; never send it through chat or email. This is a verified pre-upgrade backup, not an automated ongoing backup schedule.

## Before the additive migration

1. Owner approval is required. Record the deployed Worker version and non-secret feature flag values. Leave every new flag off.
2. Use the existing Neon Free account's manual snapshot if its single snapshot allowance is available. Verify its creation and timestamp in the dashboard. The six-hour restore window is short; a snapshot is not an unlimited backup policy. Never enable paid storage or upgrade retention.
3. Also take a full PostgreSQL custom-format dump with compatible free PostgreSQL client tools from https://www.postgresql.org/download/. Run from a private, encrypted local directory outside the repository. Set PGHOST, PGPORT, PGDATABASE, PGUSER and PGPASSWORD privately in that shell; do not place a connection URL/password in command arguments, chat or command history. Require PGSSLMODE=require. Do not print the environment.
4. Run `pg_dump --format=custom --no-owner --no-acl --file=deals-before-upgrade.dump`. A nonzero exit means the backup is incomplete. Compute SHA-256 with `Get-FileHash` and record file size, UTC time and tool version in a private manifest. Clear the password variable afterwards. Protect the file with device encryption and owner-only filesystem access. Do not assume OneDrive/public sharing is private.
5. Restore to a newly created isolated test database/branch in the existing free allowance, using its separate PG environment. Confirm the destination is **not** the live Neon branch. Run `pg_restore --list deals-before-upgrade.dump`, then `pg_restore --exit-on-error --single-transaction --no-owner --no-acl --dbname=<test-database-name> deals-before-upgrade.dump`. The destination name is not a password. Do not use `--clean` or drop/reset live data.
6. In the restored test database, compare table counts for orders, inventory, shop_catalog, support_requests, order_events, payment_events and cancellation_email_jobs. Verify representative historical totals, variants and stock against the protected source; never copy customer details into logs. Verify Studio authentication and checkout in the isolated environment with mock integrations. A dump is considered restorable only after this succeeds.
7. Apply `database/migrations/20261011-free-upgrade.sql` **to the isolated copy first**, with `psql -X -v ON_ERROR_STOP=1 --single-transaction -f database/migrations/20261011-free-upgrade.sql`. Run it twice to check repeatability. Compare original counts and inventory again. Migration adds tables/indexes and a request-limit timestamp; no business rows are deleted or reseeded. ALTER TABLE briefly locks request_limits, so use a low-traffic deployment window.

## Production activation and rollback

After protected backup restoration and owner approval, apply the same migration transaction to production. Verify health and private Studio before enabling UPGRADE_SCHEMA_ENABLED, shared tracking and individual integrations. Keep policy publication off until approved. Never run `db:setup` as an upgrade/reset procedure.

For an application rollback, restore the previous known-good Worker version in Cloudflare deployment history and turn the new flags off. Preserve the additive tables, jobs and records: dropping them would destroy audit/recovery information. A backup restore is a separate owner-approved incident operation, preferably to another branch with reconciliation of orders placed after the backup; do not overwrite live orders as an ordinary rollback.

## Verification boundary

Local PostgreSQL/WASM tests exercise schema repeatability, constraints, transactions and data restoration. Hosted snapshot and full dump restores additionally verify Neon connectivity and preservation of the historical data; the approved production migration matched the same fingerprints before and after its transaction. Concurrent multi-server production checkout, actual new customer notification delivery and live payment settlement remain untested. Before a later migration, refresh the protected backup if real records have changed; the pre-upgrade snapshot must never overwrite later orders.
