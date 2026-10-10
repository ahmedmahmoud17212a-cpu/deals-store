# Catalogue editor verification — 2026-10-10

Reproduced Add item form below all catalogue rows without viewport change. After publication, Add item immediately shows the editor and focus moves to its section. Close editor restores all 32 rows; Edit name & price loads the original English name and other saved fields. Screenshot: ../deals-add-item-fixed.png relative to the project root.

Local API integration saves a new design with matching photo and stock=4, then confirms it in the public catalogue. This uses isolated test data, not production. No fake live item was created or saved. All 71 tests, TypeScript and production build passed. The UI-only display/focus change uses existing responsive styles; a new narrow-viewport check was not performed.
