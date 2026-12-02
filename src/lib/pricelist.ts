export interface PriceListRollerRow {
  category: 'Комбо (День-Ночь)' | 'Ролло' | 'Double' | 'Римские';
  collection: string;
  standardUzs: number | null;
  cassetteUzs: number | null;
  miniUzs: number | null;
}

export interface PriceListTulleRow {
  section: 'Основной раздел' | 'CHINA';
  name: string;
  priceUzs: number;
}

export interface PriceListPlisseRow {
  collection: string;
  upTo05SqmUzs: number;
  upTo10SqmUzs: number;
}

export const PRICELIST_DATE = '01.10.2025';

export const PRICELIST_ROLLER: PriceListRollerRow[] = [
  { category: 'Комбо (День-Ночь)', collection: 'КОМБО КИТАЙ', standardUzs: 100000, cassetteUzs: 220000, miniUzs: 130000 },
  { category: 'Комбо (День-Ночь)', collection: 'NEW, PERFECT, Z LYUKS, BAMBOO SOFT 616', standardUzs: 105000, cassetteUzs: 220000, miniUzs: 130000 },
  { category: 'Комбо (День-Ночь)', collection: 'КОМБО ТУРЦИЯ', standardUzs: 120000, cassetteUzs: 220000, miniUzs: 220000 },
  { category: 'Комбо (День-Ночь)', collection: 'BMB, NS, SOFT S-15, HSD', standardUzs: 125000, cassetteUzs: 220000, miniUzs: 130000 },
  { category: 'Комбо (День-Ночь)', collection: 'Z BAMBOO 20/600, Z SOFT03-15', standardUzs: 135000, cassetteUzs: 220000, miniUzs: 130000 },
  { category: 'Комбо (День-Ночь)', collection: 'PUMA S15, MARAKESH', standardUzs: 150000, cassetteUzs: 220000, miniUzs: 130000 },
  { category: 'Комбо (День-Ночь)', collection: 'Z ISTANBUL, Z PLISSE3, Z PLISSE-110-115, ITALY, PURE', standardUzs: 165000, cassetteUzs: 220000, miniUzs: 130000 },
  { category: 'Комбо (День-Ночь)', collection: 'Z EURO, Z JAQUARD 501–521, J DREAM 522, BARCELONA', standardUzs: 180000, cassetteUzs: 220000, miniUzs: 130000 },
  { category: 'Комбо (День-Ночь)', collection: 'Z BLK01, IZMIR, MILANO, NEW BLK, PUMA BLK, BLK101', standardUzs: 200000, cassetteUzs: 220000, miniUzs: 130000 },
  { category: 'Комбо (День-Ночь)', collection: 'КОМБО SND 5365-5366', standardUzs: 200000, cassetteUzs: 250000, miniUzs: 150000 },
  { category: 'Комбо (День-Ночь)', collection: 'КОМБО SNJ 5805-5614-5664-5677', standardUzs: 215000, cassetteUzs: 250000, miniUzs: 150000 },
  { category: 'Комбо (День-Ночь)', collection: 'Z BLK-08', standardUzs: 220000, cassetteUzs: 220000, miniUzs: 130000 },
  { category: 'Комбо (День-Ночь)', collection: 'КОМБО SNJ 5800-01-02-06-07-08-5769', standardUzs: 230000, cassetteUzs: 250000, miniUzs: 150000 },
  { category: 'Ролло', collection: 'RAIN S-50/52', standardUzs: 130000, cassetteUzs: 230000, miniUzs: 160000 },
  { category: 'Ролло', collection: 'MATSUN S-269/270/272', standardUzs: 150000, cassetteUzs: 230000, miniUzs: 160000 },
  { category: 'Ролло', collection: 'BLACKOUT T-73/74/79', standardUzs: 170000, cassetteUzs: 230000, miniUzs: 160000 },
  { category: 'Ролло', collection: 'ALFA', standardUzs: 180000, cassetteUzs: 230000, miniUzs: 160000 },
  { category: 'Ролло', collection: 'NUANS', standardUzs: 200000, cassetteUzs: 230000, miniUzs: 160000 },
  { category: 'Ролло', collection: 'STAR', standardUzs: 215000, cassetteUzs: 230000, miniUzs: 160000 },
  { category: 'Ролло', collection: 'BLACKOUT 3301', standardUzs: 220000, cassetteUzs: 230000, miniUzs: 160000 },
  { category: 'Ролло', collection: 'BELLA, STEEL, TIYANA, ADRINA, LOFT, CUBA, SCREEN-4001', standardUzs: 230000, cassetteUzs: 230000, miniUzs: 160000 },
  { category: 'Ролло', collection: 'BLACKOUT', standardUzs: 250000, cassetteUzs: 230000, miniUzs: 160000 },
  { category: 'Ролло', collection: 'BETTA, SCREEN 2073-1', standardUzs: 280000, cassetteUzs: 230000, miniUzs: 160000 },
  { category: 'Double', collection: 'ШТОРЫ DOUBLE', standardUzs: 250000, cassetteUzs: null, miniUzs: null },
  { category: 'Римские', collection: 'РИМСКИЕ ШТОРЫ SNJ 5784-5803-5804', standardUzs: 270000, cassetteUzs: null, miniUzs: null },
];

export const PRICELIST_TULLE: PriceListTulleRow[] = [
  { section: 'Основной раздел', name: 'TREND / ALIS', priceUzs: 230000 },
  { section: 'Основной раздел', name: 'MILLA + TREND / ALIS', priceUzs: 280000 },
  { section: 'Основной раздел', name: 'PRINT + ALIS / TREND', priceUzs: 340000 },
  { section: 'Основной раздел', name: 'MILLA', priceUzs: 350000 },
  { section: 'Основной раздел', name: 'MILLA VR + ALIS / TREND', priceUzs: 370000 },
  { section: 'Основной раздел', name: 'PRINT', priceUzs: 390000 },
  { section: 'Основной раздел', name: 'MILLA + TASLI', priceUzs: 450000 },
  { section: 'Основной раздел', name: 'PRINT + TASLI', priceUzs: 470000 },
  { section: 'Основной раздел', name: 'MILLA + BRODE / MILLA VR / ALIS TASLI', priceUzs: 530000 },
  { section: 'Основной раздел', name: 'MILLA VR + BRODE', priceUzs: 620000 },
  { section: 'Основной раздел', name: 'MILLA + KORD', priceUzs: 650000 },
  { section: 'Основной раздел', name: 'PRINT + KORD / BRODE + KORD', priceUzs: 670000 },
  { section: 'Основной раздел', name: 'MILLA VR + KORD', priceUzs: 700000 },
  { section: 'CHINA', name: 'ALIS / TREND (TURK) + SH-01..011', priceUzs: 240000 },
  { section: 'CHINA', name: 'SH-01-02-03-04-05-07-011', priceUzs: 250000 },
  { section: 'CHINA', name: 'MILLA + SH-01..011', priceUzs: 280000 },
  { section: 'CHINA', name: 'MILLA (CHINA)', priceUzs: 300000 },
  { section: 'CHINA', name: 'PRINT / MILLA VR + SH-01..011', priceUzs: 340000 },
  { section: 'CHINA', name: 'PRINT (CHINA)', priceUzs: 370000 },
  { section: 'CHINA', name: 'SH 08 (BLACKOUT)', priceUzs: 390000 },
  { section: 'CHINA', name: 'MILLA VR (CHINA)', priceUzs: 420000 },
];

export const PRICELIST_PLISSE: PriceListPlisseRow[] = [
  { collection: 'LORES', upTo05SqmUzs: 100000, upTo10SqmUzs: 125000 },
  { collection: 'PLAIN / CANARY', upTo05SqmUzs: 108000, upTo10SqmUzs: 140000 },
  { collection: 'MESH', upTo05SqmUzs: 125000, upTo10SqmUzs: 180000 },
  { collection: 'OTOCHENTO', upTo05SqmUzs: 125000, upTo10SqmUzs: 200000 },
  { collection: 'TULIP / ELEGANCE / LINO / ZANZIBAR / DAFFODIL', upTo05SqmUzs: 135000, upTo10SqmUzs: 215000 },
  { collection: 'DIMOUT / PELICAN', upTo05SqmUzs: 160000, upTo10SqmUzs: 260000 },
  { collection: 'REFLECTION', upTo05SqmUzs: 170000, upTo10SqmUzs: 300000 },
  { collection: 'HONEYCOMB', upTo05SqmUzs: 230000, upTo10SqmUzs: 320000 },
  { collection: 'BAT', upTo05SqmUzs: 250000, upTo10SqmUzs: 350000 },
  { collection: 'MIKANOS', upTo05SqmUzs: 330000, upTo10SqmUzs: 430000 },
];
