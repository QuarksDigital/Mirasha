export type Dosha = "Vata" | "Pitta" | "Kapha";

export interface Variant {
  sku: string;
  label: string;
  price: number;
  mrp: number;
  stock: number;
}

export interface Ingredient {
  name: string;
  latin: string;
  amount: string;
  role: string;
}

export interface Product {
  _id?: string;
  slug: string;
  name: string;
  sanskritName?: string;
  tagline: string;
  brand: string;
  category: string;
  form: string;
  description: string;
  benefits: string[];
  keyIngredients: Ingredient[];
  doshas: Dosha[];
  dosage: string;
  howToUse: string;
  precautions: string[];
  variants: Variant[];
  images: string[];
  rating: number;
  reviewCount: number;
  tags: string[];
  certifications: string[];
  shelfLife: string;
  storage: string;
  manufacturer: string;
  countryOfOrigin: string;
  ayushLicense: string;
  gstRate: number;
  currency: string;
  isFeatured: boolean;
  isBestseller: boolean;
  faq: { q: string; a: string }[];
  isCombo?: boolean;
  /** categories besides `category` */
  collections?: string[];
  onHome?: boolean;
  /** replace the automatic title and description for search engines (lib/product-seo.ts) */
  seoTitle?: string;
  seoDescription?: string;
  updatedAt?: string;
  /** items included in a combo */
  components?: { slug: string; name: string; sku: string; label: string; quantity: number }[];
}

export interface Category {
  slug: string;
  name: string;
  description: string;
  count: number;
}

export interface CartItem {
  slug: string;
  sku: string;
  name: string;
  label: string;
  price: number;
  mrp: number;
  image: string;
  quantity: number;
}

export interface Quote {
  items: { slug: string; sku: string; name: string; label: string; unitPrice: number; quantity: number; lineTotal: number }[];
  subtotal: number;
  discount: number;
  coupon: { code: string; description?: string } | null;
  shipping: number;
  total: number;
  currency: string;
}

export interface Offer {
  _id?: string;
  title: string;
  detail?: string;
  code?: string;
  link?: string;
  active?: boolean;
  order?: number;
}

export interface PostSection {
  heading: string;
  body?: string[];
  points?: string[];
}

export interface Post {
  _id?: string;
  slug: string;
  title: string;
  excerpt: string;
  category: string;
  cover: string;
  readMinutes: number;
  relatedProducts?: string[];
  publishedAt: string;
  updatedAt?: string;
  sections?: PostSection[];
}

export interface Testimonial {
  _id?: string;
  name: string;
  city?: string;
  product?: string;
  rating?: number;
  quote: string;
}

export interface Video {
  _id?: string;
  kind: "instagram" | "youtube" | "mp4";
  url: string;
  title?: string;
  poster?: string;
}

export interface SiteSettings {
  siteName?: string;
  domain?: string;
  whatsappNumber?: string;
  whatsappMessage?: string;
  instagramUrl?: string;
  supportEmail?: string;
  supportPhone?: string;
  freeShippingAbove?: number;
  shippingFee?: number;
  businessName?: string;
  businessAddress?: string;
  gstin?: string;
  fssai?: string;
  grievanceOfficer?: string;
  foundedYear?: string;
  /** one or more names: "Asha Rao and Ravi Mehta" */
  founderName?: string;
  supportHours?: string;
  dispatchNote?: string;
  deliveryNote?: string;
  returnNote?: string;
  damageWindow?: string;
  /** the shop's place on Google Maps */
  googleBusinessUrl?: string;
  /** "G-...", see lib/track.ts */
  googleAnalyticsId?: string;
  googleVerification?: string;
  bingVerification?: string;
  popup?: Popup | null;
}

/** The home page popup, set up in the admin panel */
export interface Popup {
  eyebrow?: string;
  title: string;
  text?: string;
  image?: string;
  button?: string;
  link?: string;
  code?: string;
  delay: number;
  repeat: "daily" | "always" | "once";
}

export interface Review {
  _id: string;
  name: string;
  rating: number;
  title?: string;
  text: string;
  images: string[];
  at: string;
}
