// Gift quantities count packs; each pack contains ten cones. Never describe ten packs as the gift.
export const INCENSE_CONES_PER_PACK = 10;
export const incenseGiftCaption = (ar = false) =>
  ar ? 'عبوة بخور هدية تحتوي على عشر قطع' : 'Free incense pack · 10 cones';
export const incenseGiftDetail = (ar = false) =>
  ar ? 'عبوة واحدة تحتوي على عشر مخاريط بخور مع كل قطعة فنية' : 'Free incense pack · 10 pieces with every artwork';
