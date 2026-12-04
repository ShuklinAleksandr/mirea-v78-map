// Typical bays repeat between the surveyed corners. Their spacing, glazing tint,
// and paint colours are visual estimates from the university photographs.
export const campusExteriorProfiles = {
  "v-86": {
    colors: {
      wall: "#e6e5df",
      trim: "#f3f1e8",
      base: "#928f88",
      glass: "#61787f",
      frame: "#c4c9c5",
      roof: "#868b85",
    },
    window: {
      pitch: 4.2,
      widthRatio: 0.88,
      heightRatio: 0.55,
      mullions: 2,
      transom: false,
    },
    facade: { bands: true, pilasters: false, cornice: false },
    roof: { type: "flat" },
    // On floor 1 the entrance stops at z=68.2. The blind upper hall,
    // visible in both photographs, extends to the outer edge on floor 2.
    entrance: {
      point: [1.7425, 68.2085],
      normal: [0, 1],
      outerDepth: 12,
      front: [
        [-8.4, 75.2],
        [11.9, 75.3],
      ],
    },
    sourceUrls: [
      "https://www.mirea.ru/upload/medialibrary/499/wjmnebvp6y3g20n0ayixiffm0oqljtlg/01_1.jpg",
      "https://www.mirea.ru/upload/medialibrary/584/8mdno70doa3xbiptm7jmeuxwnc7k7c85/02.jpg",
      "https://www.openstreetmap.org/relation/7331729",
    ],
  },
  "s-20": {
    colors: {
      wall: "#e8d7b4",
      trim: "#f5eedc",
      base: "#775252",
      glass: "#74838a",
      frame: "#eceae2",
      roof: "#929da7",
    },
    window: {
      pitch: 3.45,
      widthRatio: 0.44,
      heightRatio: 0.62,
      mullions: 1,
      transom: true,
    },
    facade: { bands: true, pilasters: false, cornice: false },
    roof: { type: "pitched" },
    sourceUrls: [
      "https://www.mirea.ru/upload/medialibrary/43d/ie0gtj32yzvx11ckzjl55v5g4pfrxrzo/02.jpg",
      "https://www.mirea.ru/upload/medialibrary/bb6/skuzbtoaivv736rbw7tv14wswuczbgcj/03.jpg",
      "https://www.openstreetmap.org/relation/15743979",
    ],
  },
  "mp-1": {
    colors: {
      wall: "#e8e5d9",
      trim: "#f5f0e6",
      base: "#97544f",
      glass: "#6c8085",
      frame: "#c2bdb0",
      roof: "#817973",
    },
    // The arched bay faces Malaya Pirogovskaya, beside the recessed centre.
    // Its position along this street-facing wing is estimated from the photos.
    frontPoint: [-30, -57.02],
    // This campus plan uses display units with no certified metre scale.
    window: {
      pitch: 4.15,
      widthRatio: 0.5,
      heightRatio: 0.64,
      mullions: 1,
      transom: true,
    },
    facade: { bands: true, pilasters: false, cornice: true },
    roof: { type: "pitched" },
    sourceUrls: [
      "https://www.mirea.ru/upload/medialibrary/bae/0rqncsh8g1vrko41v476dm6n1votrdw9/01.jpg",
      "https://www.mirea.ru/upload/medialibrary/e27/akxi9ms7tmewwiz3wmal2m0960gtqda7/02.jpeg",
      "https://www.openstreetmap.org/way/51546923",
    ],
  },
};
