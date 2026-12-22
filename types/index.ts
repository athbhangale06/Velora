export type UserRole = "customer" | "seller" | "admin";

export interface Category {
  id: string;
  slug: string;
  name: string;
  shortName: string;
  description: string;
  image: string;
  imageAlt: string;
  isActive: boolean;
  isFeatured: boolean;
  productCount?: number;
}

export interface Seller {
  id: string;
  slug: string;
  name: string;
  city: string;
  state: string;
  rating: number;
  reviewCount: number;
  joinedYear: number;
  verified: boolean;
  status: "approved" | "pending" | "rejected";
  description: string;
  responseTime: string;
  categories: string[];
}

export interface Offer {
  id: string;
  productId: string;
  variantId?: string | null;
  variantTitle?: string | null;
  sellerId: string;
  sellerName: string;
  sellerRating: number;
  sellerCity: string;
  price: number; // INR
  originalPrice: number; // INR
  stock: number;
  deliveryDaysMin: number;
  deliveryDaysMax: number;
  freeShipping: boolean;
  warranty: string;
  status?: "DRAFT" | "ACTIVE" | "PAUSED" | "REJECTED";
}

export interface ProductVariantInfo {
  id: string;
  sku: string;
  title: string;
  attributes: Record<string, string>;
}

export interface ProductSpecification {
  label: string;
  value: string;
}

export interface Review {
  id: string;
  productId: string;
  authorName: string;
  city: string;
  rating: number;
  title: string;
  comment: string;
  date: string;
  verifiedPurchase: boolean;
  sellerName: string;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  brand: string;
  categoryId: string;
  categorySlug: string;
  categoryName: string;
  shortDescription: string;
  description: string;
  images: {
    url: string;
    alt: string;
  }[];
  rating: number;
  reviewCount: number;
  popularityScore: number;
  createdAt: string;
  isCurated: boolean;
  moderationStatus: "approved" | "pending" | "flagged";
  specifications: ProductSpecification[];
  highlights: string[];
  variants?: ProductVariantInfo[];
  offers: Offer[];
  isDemoData?: boolean;
}

export interface CompareProduct {
  id: string;
  slug: string;
  name: string;
  brand: string;
  categorySlug: string;
  categoryName: string;
  images: Array<{ url: string; alt: string }>;
  rating: number;
  reviewCount: number;
  specifications: ProductSpecification[];
  isDemoData: boolean;
  offers: Array<{
    id: string;
    sellerId: string;
    sellerName: string;
    price: number;
    originalPrice: number;
    stock: number;
    deliveryDaysMin: number;
    deliveryDaysMax: number;
  }>;
}

export interface ProductFilters {
  q?: string;
  category?: string;
  brand?: string;
  minPrice?: number;
  maxPrice?: number;
  minRating?: number;
  sort?: "popularity" | "price-asc" | "price-desc" | "newest";
  page?: number;
  limit?: number;
}

export interface CartItem {
  productId: string;
  productSlug: string;
  productName: string;
  brand: string;
  image: string;
  imageAlt: string;
  offerId: string;
  variantId?: string | null;
  variantTitle?: string | null;
  sellerId: string;
  sellerName: string;
  price: number;
  originalPrice: number;
  quantity: number;
  maxStock: number;
}

export interface Address {
  fullName: string;
  phone: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  pincode: string;
}

export type OrderStatus =
  | "pending"
  | "confirmed"
  | "shipped"
  | "delivered"
  | "cancelled";

export interface OrderItem {
  productId: string;
  productName: string;
  sellerId: string;
  sellerName: string;
  quantity: number;
  price: number;
}

export interface Order {
  id: string;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  createdAt: string;
  status: OrderStatus;
  paymentMethod: "UPI" | "Card" | "COD";
  total: number;
  items: OrderItem[];
  address: Address;
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  city: string;
  joinedAt: string;
  ordersCount: number;
}
