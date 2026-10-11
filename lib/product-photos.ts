// Every owner-uploaded photograph, grouped by the artwork and finish it shows.
export const productPhotoSets: Record<string, readonly number[]> = {
  'cascade-black': [16, 29, 20, 24, 25, 28, 33, 50, 59, 61, 67],
  'cascade-gold': [3, 65],
  'cascade-silver': [14, 73],
  'cascade-red': [44, 5, 7, 36, 34, 41, 60, 70],
  'cascade-blue': [42, 47],
  'pineapple-gold': [4, 10, 37, 45, 68],
  'pineapple-black': [12, 2, 18, 38, 55, 71, 72],
  'pineapple-silver': [22, 1, 62, 63],
  'teardrop-gold': [11, 9, 13, 31, 43, 54],
  'teardrop-bronze': [26, 27, 46, 64],
  'teardrop-red': [15],
  'teardrop-blue': [35],
  'falls-red': [17, 23, 19, 53, 57, 58, 69],
  'falls-gold': [39, 32, 21, 56],
  'falls-blue': [40],
  'falls-black': [66, 6],
  'midnight-red': [30],
  'midnight-black-23': [74],
  'midnight-black-18': [48],
  'ember-red': [49, 52],
  'mountain-black': [51],
  incense: [8],
};

export const photoFilename = (group: string, number: number) =>
  `${group}-${String(number).padStart(2, '0')}.jpg`;

export const uploadedProductPhotos = Object.entries(productPhotoSets).flatMap(([group, numbers]) =>
  numbers.map((number) => ({ number, group, file: photoFilename(group, number) })),
);

export const photosForFinish = (design: string, colour: string, height?: number) => {
  const finish = `${design}-${colour}`;
  const group = productPhotoSets[`${finish}-${height}`] ? `${finish}-${height}` : finish;
  return productPhotoSets[group]?.map((number) => photoFilename(group, number));
};
