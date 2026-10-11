// Generated illustrations must remain distinguishable from the owner's real photos.
export const colourPreviewPhotos = new Set([
  '/products/ember-black-preview.png',
  '/products/ember-gold-preview.png',
  '/products/ember-silver-preview.png',
  '/products/ember-blue-preview.png',
  '/products/midnight-gold-preview.png',
  '/products/midnight-silver-preview.png',
  '/products/midnight-blue-preview.png',
]);
export const isColourPreview = (photo: string) => colourPreviewPhotos.has(photo);
export const colourPreviewLabel = (ar: boolean) => (ar ? 'تصوّر للون' : 'Colour preview');
export const colourPreviewNote = (ar: boolean) =>
  ar
    ? 'رسم توضيحي للون، وليس صورة للتشطيب الفعلي؛ قد يختلف المنتج.'
    : 'Illustrative colour preview, not a photograph of the actual finish; the product may vary.';
