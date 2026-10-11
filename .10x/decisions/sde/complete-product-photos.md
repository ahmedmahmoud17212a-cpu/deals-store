# Implementation plan

Implemented all 47 original uploads under public/products using deterministic design-colour-number names. lib/product-photos.ts is the audited mapping; existing SKU definitions consume matching primary photos and galleries. Collection colour swatches update their photo and retain the selected SKU when opened. Product colour/size changes reset the gallery to photo one; the gallery has a photo count, previous/next navigation, lazy thumbnails and bounded horizontal scrolling. Pineapple 20 cm retains its 28 cm disclosure. All 36 legacy assets remain available for existing order snapshots. No new dependencies, storage changes or commercial-term changes.

Original JPEG hashes match all uploaded originals, including photo 8 in the incense gallery. Verification next: catalogue coverage, TypeScript/commerce suite, desktop and mobile UI, then read-only public asset checks.
