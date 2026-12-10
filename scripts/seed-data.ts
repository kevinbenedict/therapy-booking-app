// Fictional demo accounts. Passwords are deliberately public (listed in docs/DEMO_SCRIPT.md).
export const DEMO_PASSWORD = 'DemoTerapi2026!';

export type SeedSlot = { weekday: number; hour: number };

export type SeedTherapist = {
  email: string;
  name: string;
  serviceName: string;
  serviceDescription: string;
  bio: string;
  priceIdr: number;
  slots: SeedSlot[];
};

const on = (weekdays: number[], hours: number[]): SeedSlot[] =>
  weekdays.flatMap((weekday) => hours.map((hour) => ({ weekday, hour })));

// Guarantees for every day (checked in seed-data.test.ts): at least 3 therapists at 10:00,
// exactly one at 17:00, nobody at 12:00.
export const therapists: SeedTherapist[] = [
  {
    email: 'terapis1@demo.test',
    name: 'Anindya Putri',
    serviceName: 'Totok Punggung',
    serviceDescription: 'Terapi untuk elancarkan aliran energi, totok punggung terbukti bisa memberikan berbagai manfaat berkat kemampuannya dalam melancarkan aliran darah, mengurangi peradangan, serta meredakan rasa nyeri.',
    bio: 'Terapis pijat totok profesional berpengalaman lebih dari 3 tahun.',
    priceIdr: 250000,
    slots: [...on([1, 2, 3, 4, 5, 6], [9, 10, 11, 14, 15]), ...on([7], [10, 11])],
  },
  {
    email: 'terapis2@demo.test',
    name: 'Bagus Wirawan',
    serviceName: 'Totok Punggung',
    serviceDescription: 'Terapi untuk elancarkan aliran energi, totok punggung terbukti bisa memberikan berbagai manfaat berkat kemampuannya dalam melancarkan aliran darah, mengurangi peradangan, serta meredakan rasa nyeri.',
    bio: 'Terapis pijat totok profesional berpengalaman lebih dari 2 tahun.',
    priceIdr: 200000,
    slots: [...on([1, 2, 3, 4, 5], [10, 11, 13, 14, 16]), ...on([6, 7], [10, 13])],
  },
  {
    email: 'terapis3@demo.test',
    name: 'Citra Maharani',
    serviceName: 'Totok Punggung',
    serviceDescription: 'Terapi untuk elancarkan aliran energi, totok punggung terbukti bisa memberikan berbagai manfaat berkat kemampuannya dalam melancarkan aliran darah, mengurangi peradangan, serta meredakan rasa nyeri.',
    bio: 'Terapis pijat totok profesional berpengalaman lebih dari 4 tahun.',
    priceIdr: 350000,
    slots: [
      ...on([1, 3, 5], [8, 9, 10, 15, 16]),
      ...on([2, 4], [10, 13, 14, 15]),
      ...on([7], [10, 15]),
    ],
  },
  {
    email: 'terapis4@demo.test',
    name: 'Dimas Pratama',
    serviceName: 'Totok Punggung',
    serviceDescription: 'Terapi untuk elancarkan aliran energi, totok punggung terbukti bisa memberikan berbagai manfaat berkat kemampuannya dalam melancarkan aliran darah, mengurangi peradangan, serta meredakan rasa nyeri.',
    bio: 'Terapis pijat totok profesional berpengalaman lebih dari 5 tahun.',
    priceIdr: 400000,
    slots: [...on([1, 2, 3, 4, 5, 6, 7], [14, 16, 17]), ...on([2, 4, 6], [10])],
  },
  {
    email: 'terapis5@demo.test',
    name: 'Ratna Kusuma',
    serviceName: 'Totok Punggung',
    serviceDescription: 'Terapi untuk elancarkan aliran energi, totok punggung terbukti bisa memberikan berbagai manfaat berkat kemampuannya dalam melancarkan aliran darah, mengurangi peradangan, serta meredakan rasa nyeri.',
    bio: 'Terapis pijat totok profesional berpengalaman lebih dari 3 tahun.',
    priceIdr: 300000,
    slots: [...on([6, 7], [8, 9, 10, 11]), ...on([1, 3], [13, 14])],
  },
];

export const clients = [
  { email: 'klien1@demo.test', name: 'Sari Wulandari' },
  { email: 'klien2@demo.test', name: 'Budi Santoso' },
  { email: 'klien3@demo.test', name: 'Rina Anggraini' },
];
