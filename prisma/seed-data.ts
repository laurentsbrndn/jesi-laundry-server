import type { PriceUnit } from '../src/generated/prisma/enums.js'

/** Sample content in Indonesian. Every price and contact value is a placeholder for the owner. */

export const BUSINESS_PROFILE = {
  name: 'Jesi Laundry',
  // TODO(owner): real WhatsApp number, phone, email, and social links.
  whatsappNumber: '+6281200000000',
} as const

/** Texts per language: Indonesian is the default and required, English is optional. */
export const BUSINESS_PROFILE_TEXTS = {
  id: {
    tagline: 'Laundry bersih, wangi, dan tepat waktu',
    about:
      'Jesi Laundry melayani cuci kiloan dan satuan dengan antar-jemput. Pakaian Anda ditangani dengan teliti, mulai dari pencucian, pengeringan, hingga penyetrikaan.',
    whatsappGreeting: 'Halo Jesi Laundry, saya ingin bertanya tentang layanan laundry.',
    metaTitle: 'Jesi Laundry - Laundry Kiloan dan Satuan',
    metaDescription:
      'Laundry kiloan dan satuan dengan layanan antar-jemput. Bersih, wangi, tepat waktu.',
  },
  en: {
    tagline: 'Clean, fresh, and on-time laundry',
    about:
      'Jesi Laundry offers wash-by-the-kilo and per-item laundry with pickup and delivery. Your clothes are handled with care, from washing and drying to ironing.',
    whatsappGreeting: 'Hello Jesi Laundry, I would like to ask about your laundry services.',
    metaTitle: 'Jesi Laundry - Laundry by the Kilo and per Item',
    metaDescription:
      'Laundry by the kilo and per item with pickup and delivery. Clean, fresh, on time.',
  },
} as const

export const PRIMARY_OUTLET = {
  name: 'Jesi Laundry Pusat',
  slug: 'jesi-laundry-pusat',
  // TODO(owner): real address, coordinates, and Google Place ID (placeholder: central Jakarta).
  addressLine: 'Jl. Contoh No. 1',
  district: 'Kecamatan Contoh',
  city: 'Jakarta',
  province: 'DKI Jakarta',
  latitude: -6.2,
  longitude: 106.816666,
  isPrimary: true,
} as const

const WEEKDAY = { opensAtMinute: 7 * 60, closesAtMinute: 21 * 60 } as const
const SUNDAY = { opensAtMinute: 8 * 60, closesAtMinute: 17 * 60 } as const

/** ISO weekdays: 1 = Monday ... 7 = Sunday. */
export const OPERATING_HOURS = [
  { dayOfWeek: 1, ...WEEKDAY },
  { dayOfWeek: 2, ...WEEKDAY },
  { dayOfWeek: 3, ...WEEKDAY },
  { dayOfWeek: 4, ...WEEKDAY },
  { dayOfWeek: 5, ...WEEKDAY },
  { dayOfWeek: 6, ...WEEKDAY },
  { dayOfWeek: 7, ...SUNDAY },
] as const

export const SERVICE_AREAS = [
  { name: 'Kelurahan Contoh 1', deliveryFee: 0, sortOrder: 1 },
  { name: 'Kelurahan Contoh 2', deliveryFee: 5000, freeDeliveryMinOrder: 50000, sortOrder: 2 },
  { name: 'Kelurahan Contoh 3', deliveryFee: 8000, freeDeliveryMinOrder: 80000, sortOrder: 3 },
] as const

interface SeedCategory {
  slug: string
  sortOrder: number
  texts: { id: { name: string }; en: { name: string } }
}

export const CATEGORIES: readonly SeedCategory[] = [
  { slug: 'kiloan', sortOrder: 1, texts: { id: { name: 'Kiloan' }, en: { name: 'By the Kilo' } } },
  { slug: 'satuan', sortOrder: 2, texts: { id: { name: 'Satuan' }, en: { name: 'Per Item' } } },
  {
    slug: 'sepatu-tas',
    sortOrder: 3,
    texts: { id: { name: 'Sepatu & Tas' }, en: { name: 'Shoes & Bags' } },
  },
  {
    slug: 'perlengkapan-rumah',
    sortOrder: 4,
    texts: { id: { name: 'Perlengkapan Rumah' }, en: { name: 'Household Items' } },
  },
]

interface SeedPrice {
  unit: PriceUnit
  price: number
  isStartingPrice?: boolean
  minQuantity?: number
  turnaroundHours?: number
  texts: { id: { label: string }; en: { label: string } }
}

export interface SeedService {
  category: string
  slug: string
  isFeatured: boolean
  texts: {
    id: { name: string; summary: string }
    en: { name: string; summary: string }
  }
  prices: readonly SeedPrice[]
}

export const SERVICES: readonly SeedService[] = [
  {
    category: 'kiloan',
    slug: 'cuci-kering-lipat',
    isFeatured: true,
    texts: {
      id: {
        name: 'Cuci Kering Lipat',
        summary: 'Dicuci, dikeringkan, dan dilipat rapi. Minimal 3 kg.',
      },
      en: {
        name: 'Wash, Dry, and Fold',
        summary: 'Washed, dried, and neatly folded. Minimum 3 kg.',
      },
    },
    prices: [
      {
        unit: 'KG',
        price: 6000,
        minQuantity: 3,
        turnaroundHours: 48,
        texts: { id: { label: 'Reguler 48 jam' }, en: { label: 'Regular 48 hours' } },
      },
    ],
  },
  {
    category: 'kiloan',
    slug: 'cuci-setrika',
    isFeatured: true,
    texts: {
      id: { name: 'Cuci Setrika', summary: 'Dicuci bersih lalu disetrika licin dan wangi.' },
      en: { name: 'Wash and Iron', summary: 'Washed clean, then ironed smooth and fresh.' },
    },
    prices: [
      {
        unit: 'KG',
        price: 8000,
        turnaroundHours: 48,
        texts: { id: { label: 'Reguler 48 jam' }, en: { label: 'Regular 48 hours' } },
      },
      {
        unit: 'KG',
        price: 12000,
        turnaroundHours: 24,
        texts: { id: { label: 'Express 24 jam' }, en: { label: 'Express 24 hours' } },
      },
    ],
  },
  {
    category: 'kiloan',
    slug: 'setrika-saja',
    isFeatured: false,
    texts: {
      id: { name: 'Setrika Saja', summary: 'Pakaian bersih Anda kami setrika hingga rapi.' },
      en: { name: 'Ironing Only', summary: 'We iron your clean clothes until they are neat.' },
    },
    prices: [
      {
        unit: 'KG',
        price: 5000,
        texts: { id: { label: 'Per kilogram' }, en: { label: 'Per kilogram' } },
      },
    ],
  },
  {
    category: 'perlengkapan-rumah',
    slug: 'bed-cover',
    isFeatured: true,
    texts: {
      id: { name: 'Bed Cover', summary: 'Cuci bed cover besar hingga bersih dan segar.' },
      en: { name: 'Bed Cover', summary: 'Large bed covers washed until clean and fresh.' },
    },
    prices: [
      {
        unit: 'ITEM',
        price: 35000,
        isStartingPrice: true,
        texts: { id: { label: 'Per buah' }, en: { label: 'Per piece' } },
      },
    ],
  },
  {
    category: 'perlengkapan-rumah',
    slug: 'selimut',
    isFeatured: false,
    texts: {
      id: { name: 'Selimut', summary: 'Selimut bersih, lembut, dan bebas bau apek.' },
      en: { name: 'Blanket', summary: 'Clean, soft blankets without any musty smell.' },
    },
    prices: [
      {
        unit: 'ITEM',
        price: 25000,
        texts: { id: { label: 'Per buah' }, en: { label: 'Per piece' } },
      },
    ],
  },
  {
    category: 'satuan',
    slug: 'jas-blazer',
    isFeatured: false,
    texts: {
      id: { name: 'Jas / Blazer', summary: 'Perawatan jas dan blazer agar tetap rapi dan awet.' },
      en: {
        name: 'Suit / Blazer',
        summary: 'Care for suits and blazers to keep them sharp and lasting.',
      },
    },
    prices: [
      {
        unit: 'ITEM',
        price: 30000,
        texts: { id: { label: 'Per potong' }, en: { label: 'Per garment' } },
      },
    ],
  },
  {
    category: 'sepatu-tas',
    slug: 'cuci-sepatu',
    isFeatured: true,
    texts: {
      id: { name: 'Cuci Sepatu', summary: 'Sepatu kembali bersih tanpa merusak bahan.' },
      en: {
        name: 'Shoe Cleaning',
        summary: 'Shoes made clean again without damaging the material.',
      },
    },
    prices: [
      {
        unit: 'PAIR',
        price: 45000,
        texts: { id: { label: 'Per pasang' }, en: { label: 'Per pair' } },
      },
    ],
  },
  {
    category: 'perlengkapan-rumah',
    slug: 'cuci-karpet',
    isFeatured: false,
    texts: {
      id: {
        name: 'Cuci Karpet',
        summary: 'Karpet dicuci dan dikeringkan, dihitung per meter persegi.',
      },
      en: {
        name: 'Carpet Cleaning',
        summary: 'Carpets washed and dried, priced per square meter.',
      },
    },
    prices: [
      {
        unit: 'SQUARE_METER',
        price: 15000,
        texts: { id: { label: 'Per meter persegi' }, en: { label: 'Per square meter' } },
      },
    ],
  },
]

interface SeedFaq {
  id: { question: string; answer: string }
  en: { question: string; answer: string }
}

export const FAQS: readonly SeedFaq[] = [
  {
    id: {
      question: 'Apakah ada layanan antar-jemput?',
      answer:
        'Ada. Kami menjemput dan mengantar cucian di area layanan kami. Biaya dan syarat gratis ongkir berbeda di setiap area, silakan cek halaman area layanan atau hubungi kami lewat WhatsApp.',
    },
    en: {
      question: 'Do you offer pickup and delivery?',
      answer:
        'Yes. We pick up and deliver laundry within our service areas. Fees and free-delivery conditions differ by area, so please check the service area page or contact us on WhatsApp.',
    },
  },
  {
    id: {
      question: 'Berapa lama pengerjaan cucian?',
      answer:
        'Layanan reguler selesai dalam 48 jam. Untuk kebutuhan mendesak tersedia layanan express 24 jam pada layanan tertentu.',
    },
    en: {
      question: 'How long does the laundry take?',
      answer:
        'Regular service takes 48 hours. For urgent needs, a 24-hour express option is available on selected services.',
    },
  },
  {
    id: {
      question: 'Apakah ada minimal order untuk cuci kiloan?',
      answer: 'Untuk layanan cuci kering lipat, minimal order adalah 3 kg.',
    },
    en: {
      question: 'Is there a minimum order for wash-by-the-kilo?',
      answer: 'For the wash, dry, and fold service, the minimum order is 3 kg.',
    },
  },
  {
    id: {
      question: 'Metode pembayaran apa saja yang diterima?',
      answer:
        'Kami menerima pembayaran tunai dan transfer. Pembayaran dilakukan saat cucian diantar atau diambil.',
    },
    en: {
      question: 'Which payment methods do you accept?',
      answer:
        'We accept cash and bank transfer. Payment is made when the laundry is delivered or picked up.',
    },
  },
  {
    id: {
      question: 'Bagaimana jika ada noda membandel atau pakaian luntur?',
      answer:
        'Kami memeriksa setiap pakaian sebelum dicuci dan memisahkan pakaian berwarna yang berisiko luntur. Noda membandel kami tangani semaksimal mungkin, namun hasilnya tidak bisa dijamin untuk semua jenis noda.',
    },
    en: {
      question: 'What if there are stubborn stains or colors that bleed?',
      answer:
        'We check every garment before washing and separate colored items that may bleed. We do our best on stubborn stains, but results cannot be guaranteed for every type of stain.',
    },
  },
]
