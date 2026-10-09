// Every owner-uploaded photograph, grouped by the artwork and finish it shows.
export const productPhotoSets: Record<string, readonly number[]> = {
  'cascade-black': [16, 29, 20, 24, 25, 28, 33],
  'cascade-gold': [3],
  'cascade-silver': [14],
  'cascade-red': [44, 5, 7, 36, 34, 41],
  'cascade-blue': [42, 47],
  'pineapple-gold': [4, 10, 37, 45],
  'pineapple-black': [12, 2, 18, 38],
  'pineapple-silver': [22, 1],
  'teardrop-gold': [11, 9, 13, 31, 43],
  'teardrop-bronze': [26, 27, 46],
  'teardrop-red': [15],
  'teardrop-blue': [35],
  'falls-red': [17, 23, 19],
  'falls-gold': [39, 32, 21],
  'falls-blue': [40],
  'falls-black': [6],
  'midnight-red': [30],
  incense: [8],
};

export const photoFilename = (group: string, number: number) =>
  `${group}-${String(number).padStart(2, '0')}.jpg`;

export const uploadedProductPhotos = Object.entries(productPhotoSets).flatMap(([group, numbers]) =>
  numbers.map((number) => ({ number, group, file: photoFilename(group, number) })),
);

export const photosForFinish = (design: string, colour: string) => {
  const group = `${design}-${colour}`;
  return productPhotoSets[group]?.map((number) => photoFilename(group, number));
};
