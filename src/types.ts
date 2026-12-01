export interface SiteSettings {
  id: string;
  businessName: string;
  logoUrl: string | null;
  heroImageUrl: string | null;
  heroTitle: string;
  heroSubtitle: string;
  promoActive: boolean;
  promoKicker: string;
  promoTitle: string;
  promoSubtitle: string;
  promoHighlight: string | null;
  promoImageUrl: string | null;
  storyTitle: string;
  storyBody: string;
  storyImageUrl: string | null;
  storyImages: string[];
  ingredientsTitle: string;
  ingredientsBody: string;
  customDesignTitle: string;
  customDesignBody: string;
  otherLinesImageUrl: string | null;
  whatsappNumber: string | null;
  instagramUrl: string | null;
  facebookUrl: string | null;
  contactEmail: string | null;
  address: string | null;
  businessHours: string | null;
  mapPlaceTitle: string;
  mapAddress: string | null;
  mapLat: number | null;
  mapLng: number | null;
  authorizedAdminEmail?: string | null;
}

export interface ProductImageItem {
  id: number;
  url: string;
  sortOrder?: number;
}

export interface PublicProduct {
  id: number;
  name: string;
  description: string;
  isFeatured: boolean;
  images: ProductImageItem[];
}

export interface FeaturedProduct {
  id: number;
  name: string;
  description: string;
  categoryName: string;
  images: ProductImageItem[];
}

export interface PublicCategory {
  id: number;
  slug: string;
  name: string;
  description: string | null;
  coverImageUrl: string | null;
  sortOrder: number;
  products: PublicProduct[];
}

export interface PublicHomePayload {
  settings: SiteSettings | null;
  categories: PublicCategory[];
  featuredProducts: FeaturedProduct[];
  mapsApiKey?: string;
}

export type QuoteStatus =
  | 'PENDIENTE'
  | 'EN_REVISION'
  | 'COTIZADA'
  | 'CONFIRMADA'
  | 'FINALIZADA'
  | 'CANCELADA';

export interface QuoteHistoryItem {
  id: number;
  quoteId: number;
  fromStatus: QuoteStatus | null;
  toStatus: QuoteStatus;
  note: string | null;
  createdAt: string;
}

export interface AdminQuoteItem {
  id: number;
  referenceCode: string;
  clientName: string;
  whatsapp: string;
  email: string | null;
  celebrationType: string;
  eventDate: string;
  estimatedPortions: number;
  cakeDescription: string;
  desiredTheme: string;
  referenceImageUrl: string | null;
  status: QuoteStatus;
  privateNotes: string | null;
  internalAmount: string | null;
  createdAt: string;
  updatedAt: string;
  history: QuoteHistoryItem[];
}

export interface AdminCategoryItem {
  id: number;
  slug: string;
  name: string;
  description: string | null;
  coverImageUrl: string | null;
  sortOrder: number;
  isActive: boolean;
  productCount: number;
}

export interface AdminProductItem {
  id: number;
  name: string;
  description: string;
  isPublished: boolean;
  isFeatured: boolean;
  categoryId: number;
  category: { id: number; name: string } | null;
  images: ProductImageItem[];
  createdAt: string;
}

export interface AdminDashboardPayload {
  totalProducts: number;
  totalCategories: number;
  totalQuotes: number;
  pendingQuotes: number;
  confirmedQuotes: number;
  latestQuotes: Array<{
    id: number;
    referenceCode: string;
    clientName: string;
    celebrationType: string;
    eventDate: string;
    estimatedPortions: number;
    status: QuoteStatus;
    createdAt: string;
  }>;
}
