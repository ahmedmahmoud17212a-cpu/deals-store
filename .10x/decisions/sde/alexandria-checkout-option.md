# Alexandria checkout option removal

Owner requested removing Alexandria from the place options. Remove only its explicit checkout dropdown option; Cairo, Giza and Other governorate remain. Keep server compatibility for already-open checkouts and historical orders. No delivery exclusion inferred, database migration, pricing or stock change.

Validation: TypeScript and 101 existing tests pass. Production build and live dropdown verification pending. Rollback: restore the option or redeploy Worker 34a95d08-91fe-474e-908c-de9d0628434f with existing secrets/data intact.
