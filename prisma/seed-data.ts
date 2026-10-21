import type { PriceUnit } from '../src/generated/prisma/enums.js'

/** Sample content in Indonesian. Every price and contact value is a placeholder for the owner. */

export const BUSINESS_PROFILE = {
  name: 'Jesi Laundry',
  tagline: 'Laundry bersih, wangi, dan tepat waktu',
  about:
    'Jesi Laundry melayani cuci kiloan dan satuan dengan antar-jemput. Pakaian Anda ditangani dengan teliti, mulai dari pencucian, pengeringan, hingga penyetrikaan.',
  // TODO(owner): real WhatsApp number, phone, email, and social links.
  whatsappNumber: '+6281200000000',
  whatsappGreeting: 'Halo Jesi Laundry, saya ingin bertanya tentang layanan laundry.',
  metaTitle: 'Jesi Laundry - Laundry Kiloan dan Satuan',
  metaDescription:
    'Laundry kiloan dan satuan dengan layanan antar-jemput. Bersih, wangi, tepat waktu.',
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

export const CATEGORIES = [
  { name: 'Kiloan', slug: 'kiloan', sortOrder: 1 },
  { name: 'Satuan', slug: 'satuan', sortOrder: 2 },
  { name: 'Sepatu & Tas', slug: 'sepatu-tas', sortOrder: 3 },
  { name: 'Perlengkapan Rumah', slug: 'perlengkapan-rumah', sortOrder: 4 },
] as const

interface SeedPrice {
  label: string
  unit: PriceUnit
  price: number
  isStartingPrice?: boolean
  minQuantity?: number
  turnaroundHours?: number
}

export interface SeedService {
  category: (typeof CATEGORIES)[number]['slug']
  name: string
  slug: string
  summary: string
  isFeatured: boolean
  prices: readonly SeedPrice[]
}

export const SERVICES: readonly SeedService[] = [
  {
    category: 'kiloan',
    name: 'Cuci Kering Lipat',
    slug: 'cuci-kering-lipat',
    summary: 'Dicuci, dikeringkan, dan dilipat rapi. Minimal 3 kg.',
    isFeatured: true,
    prices: [
      { label: 'Reguler 48 jam', unit: 'KG', price: 6000, minQuantity: 3, turnaroundHours: 48 },
    ],
  },
  {
    category: 'kiloan',
    name: 'Cuci Setrika',
    slug: 'cuci-setrika',
    summary: 'Dicuci bersih lalu disetrika licin dan wangi.',
    isFeatured: true,
    prices: [
      { label: 'Reguler 48 jam', unit: 'KG', price: 8000, turnaroundHours: 48 },
      { label: 'Express 24 jam', unit: 'KG', price: 12000, turnaroundHours: 24 },
    ],
  },
  {
    category: 'kiloan',
    name: 'Setrika Saja',
    slug: 'setrika-saja',
    summary: 'Pakaian bersih Anda kami setrika hingga rapi.',
    isFeatured: false,
    prices: [{ label: 'Per kilogram', unit: 'KG', price: 5000 }],
  },
  {
    category: 'perlengkapan-rumah',
    name: 'Bed Cover',
    slug: 'bed-cover',
    summary: 'Cuci bed cover besar hingga bersih dan segar.',
    isFeatured: true,
    prices: [{ label: 'Per buah', unit: 'ITEM', price: 35000, isStartingPrice: true }],
  },
  {
    category: 'perlengkapan-rumah',
    name: 'Selimut',
    slug: 'selimut',
    summary: 'Selimut bersih, lembut, dan bebas bau apek.',
    isFeatured: false,
    prices: [{ label: 'Per buah', unit: 'ITEM', price: 25000 }],
  },
  {
    category: 'satuan',
    name: 'Jas / Blazer',
    slug: 'jas-blazer',
    summary: 'Perawatan jas dan blazer agar tetap rapi dan awet.',
    isFeatured: false,
    prices: [{ label: 'Per potong', unit: 'ITEM', price: 30000 }],
  },
  {
    category: 'sepatu-tas',
    name: 'Cuci Sepatu',
    slug: 'cuci-sepatu',
    summary: 'Sepatu kembali bersih tanpa merusak bahan.',
    isFeatured: true,
    prices: [{ label: 'Per pasang', unit: 'PAIR', price: 45000 }],
  },
  {
    category: 'perlengkapan-rumah',
    name: 'Cuci Karpet',
    slug: 'cuci-karpet',
    summary: 'Karpet dicuci dan dikeringkan, dihitung per meter persegi.',
    isFeatured: false,
    prices: [{ label: 'Per meter persegi', unit: 'SQUARE_METER', price: 15000 }],
  },
]

export const FAQS = [
  {
    question: 'Apakah ada layanan antar-jemput?',
    answer:
      'Ada. Kami menjemput dan mengantar cucian di area layanan kami. Biaya dan syarat gratis ongkir berbeda di setiap area, silakan cek halaman area layanan atau hubungi kami lewat WhatsApp.',
  },
  {
    question: 'Berapa lama pengerjaan cucian?',
    answer:
      'Layanan reguler selesai dalam 48 jam. Untuk kebutuhan mendesak tersedia layanan express 24 jam pada layanan tertentu.',
  },
  {
    question: 'Apakah ada minimal order untuk cuci kiloan?',
    answer: 'Untuk layanan cuci kering lipat, minimal order adalah 3 kg.',
  },
  {
    question: 'Metode pembayaran apa saja yang diterima?',
    answer:
      'Kami menerima pembayaran tunai dan transfer. Pembayaran dilakukan saat cucian diantar atau diambil.',
  },
  {
    question: 'Bagaimana jika ada noda membandel atau pakaian luntur?',
    answer:
      'Kami memeriksa setiap pakaian sebelum dicuci dan memisahkan pakaian berwarna yang berisiko luntur. Noda membandel kami tangani semaksimal mungkin, namun hasilnya tidak bisa dijamin untuk semua jenis noda.',
  },
] as const
