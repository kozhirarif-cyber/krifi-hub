/**
 * Seed data from the November 2026 price list (04 - Krifi Price List, Investor Brief)
 * and product profiles from doc01. Retail = Retail (B2C) column; trade tiers are private.
 * Kurdish (ckb) text is a draft for native review.
 */
export type SeedProduct = {
  slug: string
  brand: 'krifi' | 'foggy-mug'
  category: 'bar' | 'capsules' | 'drinks'
  uses: ('cafe' | 'home' | 'office' | 'vending')[]
  code?: string
  netWeightGrams: number
  retailPrice: number
  trade: { horecaC: number; horecaB: number; horecaA: number; wholesale: number }
  imagePath?: string
  accent?: string
  featured?: boolean
  sortOrder: number
  sensory?: { aroma: number; body: number; acidity: number; sweetness: number }
  en: { name: string; pack: string; tagline: string; description: string; bestFor?: string; composition?: string; story?: string }
  ckb: { name: string; pack: string; tagline: string; description: string; bestFor?: string; composition?: string; story?: string }
}

export const products: SeedProduct[] = [
  {
    slug: 'super-bar-selected',
    brand: 'krifi',
    category: 'bar',
    uses: ['cafe'],
    code: '0102',
    netWeightGrams: 1000,
    retailPrice: 42000,
    trade: { horecaC: 41000, horecaB: 39000, horecaA: 37500, wholesale: 35500 },
    imagePath: '/products/super-bar.png',
    accent: '#FDE531',
    featured: true,
    sortOrder: 10,
    sensory: { aroma: 4, body: 5, acidity: 2.5, sweetness: 4 },
    en: {
      name: 'Super Bar Selected',
      pack: '1 kg bag',
      tagline: 'The original 1961 blend.',
      description:
        'Born in 1961, Super Bar Selected brings the knowledge of our master roasters to your cup. A perfect balance of body, aroma and sweetness for a harmonious cup with a full mouthfeel.',
      bestFor: 'Espresso and cappuccino in busy cafés',
    },
    ckb: {
      name: 'Super Bar Selected',
      pack: 'کیسەی ١ کیلۆیی',
      tagline: 'تێکەڵە ڕەسەنەکەی ١٩٦١.',
      description:
        'لە ساڵی ١٩٦١ لەدایک بووە، Super Bar Selected شارەزایی وەستا برژێنەرەکانمان دەهێنێتە کوپەکەت. هاوسەنگییەکی تەواو لە نێوان چڕی، بۆن و شیرینی.',
      bestFor: 'ئێسپرێسۆ و کاپوچینۆ لە کافێ قەرەباڵغەکان',
    },
  },
  {
    slug: 'da-super-crema',
    brand: 'krifi',
    category: 'bar',
    uses: ['cafe', 'vending'],
    netWeightGrams: 1000,
    retailPrice: 37500,
    trade: { horecaC: 36000, horecaB: 34500, horecaA: 33000, wholesale: 31000 },
    // Stand-in image: the brochure uses the Eccellente bag until Krifi confirms the D.A. pack.
    imagePath: '/products/eccellente.png',
    // Pistachio green taken from the D.A. bag (temporary, owner to confirm).
    accent: '#BFD06A',
    featured: true,
    sortOrder: 20,
    en: {
      name: 'D.A. Super Crema',
      pack: '1 kg bag',
      tagline: 'Strong and full-bodied, made for busy everyday service.',
      description: 'A strong, full-bodied blend with a thick crema, built for high-volume service and automatic machines.',
      bestFor: 'High-volume cafés, offices and vending',
    },
    ckb: {
      name: 'D.A. Super Crema',
      pack: 'کیسەی ١ کیلۆیی',
      tagline: 'بەهێز و چڕ، بۆ خزمەتگوزاری ڕۆژانەی قەرەباڵغ.',
      description: 'تێکەڵەیەکی بەهێز و چڕ لەگەڵ کرێمایەکی ئەستوور، بۆ خزمەتگوزاری زۆر و ئامێری ئۆتۆماتیکی.',
      bestFor: 'کافێی قەرەباڵغ، ئۆفیس و ئامێری فرۆشتن',
    },
  },
  {
    slug: 'extra-bar',
    brand: 'krifi',
    category: 'bar',
    uses: ['cafe'],
    code: '0302',
    netWeightGrams: 1000,
    retailPrice: 40000,
    trade: { horecaC: 39000, horecaB: 37000, horecaA: 35500, wholesale: 33500 },
    imagePath: '/products/extra-bar.png',
    accent: '#7A1F2B',
    featured: true,
    sortOrder: 30,
    en: {
      name: 'Extra Bar',
      pack: '1 kg bag',
      tagline: 'A darker roast for espresso lovers.',
      description: 'Full and enveloping, with caramel and dark chocolate notes from Indian coffees.',
      bestFor: 'Short, intense espresso',
    },
    ckb: {
      name: 'Extra Bar',
      pack: 'کیسەی ١ کیلۆیی',
      tagline: 'برژاندنێکی تۆختر بۆ خۆشەویستانی ئێسپرێسۆ.',
      description: 'پڕ و دەورگیر، لەگەڵ تامی کارامێل و چوکلێتی تاریک لە قاوەی هیندی.',
      bestFor: 'ئێسپرێسۆی کورت و چڕ',
    },
  },
  {
    slug: 'the-bike',
    brand: 'foggy-mug',
    category: 'bar',
    uses: ['cafe'],
    netWeightGrams: 1000,
    retailPrice: 45000,
    trade: { horecaC: 44000, horecaB: 42000, horecaA: 40500, wholesale: 38000 },
    imagePath: '/products/the-bike.png',
    accent: '#1A1617',
    featured: true,
    sortOrder: 40,
    en: {
      name: 'The Bike',
      pack: '1 kg bag',
      tagline: 'Full-bodied yet balanced. A Foggy Mug blend.',
      description: 'Full-bodied yet balanced, with a long-lasting aftertaste. A strong boost through the day.',
      bestFor: 'Design-led cafés and milk drinks',
      composition: '60% Arabica, 40% Robusta',
      story: 'Named after Ferrara’s favourite way to travel.',
    },
    ckb: {
      name: 'The Bike',
      pack: 'کیسەی ١ کیلۆیی',
      tagline: 'چڕ بەڵام هاوسەنگ. تێکەڵەیەکی فۆگی مەگ.',
      description: 'چڕ بەڵام هاوسەنگ، لەگەڵ تامێکی درێژخایەن. وزەیەکی بەهێز بۆ ڕۆژەکەت.',
      bestFor: 'کافێ دیزاینکراوەکان و خواردنەوەی شیردار',
      composition: '٦٠٪ ئەرابیکا، ٤٠٪ ڕۆبوستا',
      story: 'ناونراوە بە ناوی ڕێگای دڵخوازی گەشتکردن لە فێرارا.',
    },
  },
  ...(
    [
      ['capsules-solo-arabica', 'Solo Arabica', 'caps-arabica', 'Premium Arabica with fine acidity. Caffeine under 1.5%.', 'ئەرابیکای پریمیۆم لەگەڵ ترشییەکی ناسک. کافایین کەمتر لە ١.٥٪.', 50],
      ['capsules-espresso', 'Espresso', 'caps-espresso', 'Krifi’s classic espresso, by the capsule.', 'ئێسپرێسۆی کلاسیکی کریفی، لە کەپسوولدا.', 60],
      ['capsules-deca', 'Deca', 'caps-deca', 'Full taste, no more than 0.10% caffeine.', 'تامی تەواو، کافایین زیاتر نییە لە ٠.١٠٪.', 70],
    ] as const
  ).map(
    ([slug, short, img, enDesc, ckbDesc, sortOrder]): SeedProduct => ({
      slug,
      brand: 'krifi',
      category: 'capsules',
      uses: ['office'],
      netWeightGrams: 700,
      retailPrice: 68500,
      trade: { horecaC: 67000, horecaB: 67000, horecaA: 67000, wholesale: 65000 },
      imagePath: `/products/${img}.png`,
      sortOrder,
      en: {
        name: `Capsules ${short}`,
        pack: 'Box of 100 capsules (700 g)',
        tagline: enDesc,
        description: `${enDesc} For Lavazza Espresso Point-compatible machines.`,
        bestFor: 'Offices and small coffee corners',
      },
      ckb: {
        name: `Capsules ${short}`,
        pack: 'قوتووی ١٠٠ کەپسوول (٧٠٠ گرام)',
        tagline: ckbDesc,
        description: `${ckbDesc} بۆ ئامێرە گونجاوەکانی Lavazza Espresso Point.`,
        bestFor: 'ئۆفیس و گۆشەی قاوەی بچووک',
      },
    }),
  ),
  {
    slug: 'ciokodrink',
    brand: 'krifi',
    category: 'drinks',
    uses: ['cafe', 'office', 'vending'],
    code: '3077',
    netWeightGrams: 1000,
    retailPrice: 32000,
    trade: { horecaC: 31000, horecaB: 29500, horecaA: 28500, wholesale: 26500 },
    imagePath: '/products/ciokodrink.png',
    sortOrder: 80,
    en: {
      name: 'Ciokodrink',
      pack: '1 kg bag',
      tagline: 'A rich chocolate drink for café and office service.',
      description: 'Chocolate drink powder for vending machines, cafés and offices.',
      bestFor: 'Hot chocolate on the menu',
    },
    ckb: {
      name: 'Ciokodrink',
      pack: 'کیسەی ١ کیلۆیی',
      tagline: 'خواردنەوەیەکی چوکلێتی دەوڵەمەند بۆ کافێ و ئۆفیس.',
      description: 'پاودەری خواردنەوەی چوکلێت بۆ ئامێری فرۆشتن، کافێ و ئۆفیس.',
      bestFor: 'چوکلێتی گەرم لە لیستی خواردنەوەکان',
    },
  },
  {
    slug: 'ginseng-coffee',
    brand: 'krifi',
    category: 'drinks',
    uses: ['cafe', 'office'],
    netWeightGrams: 500,
    retailPrice: 25500,
    trade: { horecaC: 25000, horecaB: 24000, horecaA: 23000, wholesale: 21500 },
    sortOrder: 90,
    en: {
      name: 'Soluble Ginseng Coffee',
      pack: '0.5 kg pack',
      tagline: 'A sweet, soothing instant ginseng coffee.',
      description: 'An instant ginseng coffee drink, sweet and smooth, for cafés and offices.',
      bestFor: 'A gentle alternative to espresso',
    },
    ckb: {
      name: 'قاوەی جینسینگی تواوە',
      pack: 'پاکێجی ٠.٥ کیلۆیی',
      tagline: 'قاوەیەکی جینسینگی خێرا، شیرین و ئارامکەرەوە.',
      description: 'خواردنەوەی قاوەی جینسینگی خێرا، شیرین و نەرم، بۆ کافێ و ئۆفیس.',
      bestFor: 'جێگرەوەیەکی نەرم بۆ ئێسپرێسۆ',
    },
  },
]

export const zones = [
  { city: 'sulaymaniyah' as const, fee: 5000, en: { label: 'Sulaymaniyah', days: 'Daily, Sunday to Thursday' }, ckb: { label: 'سلێمانی', days: 'ڕۆژانە، یەکشەممە تا پێنجشەممە' } },
  { city: 'erbil' as const, fee: 5000, en: { label: 'Erbil', days: 'Sunday and Wednesday' }, ckb: { label: 'هەولێر', days: 'یەکشەممە و چوارشەممە' } },
]
