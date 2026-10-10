# Catalogue editor visibility — 2026-10-10

The live Add item button created a draft below the entire 32-row list, leaving the viewport on the list and making the button appear ineffective. Render the list only when there is no draft. Attach a focusable section ref to the editor and scroll/focus it whenever the draft identity changes. The Add item button is explicitly type=button and disabled during a save.

The validated save API, schema, photos, stock and historical order snapshots are unchanged. Local API integration proves a new design with a matching photo and initial stock appears in the public catalogue. Live unsaved browser verification proves Add item immediately reveals/focuses the editor, Close editor restores 32 rows and existing item editing loads saved fields. No fake production item was saved. All 71 tests, TypeScript and production build passed.
