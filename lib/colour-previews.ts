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
    ? 'تصوّر مولّد بالذكاء الاصطناعي للون؛ قد يختلف التشطيب الفعلي.'
    : 'AI-generated colour preview; the actual finish may vary.';
