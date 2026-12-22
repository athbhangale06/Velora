import type { Category } from "@/types";

export const CATEGORIES: Category[] = [
  {
    id: "cat-electronics",
    slug: "electronics",
    name: "Electronics & Technology",
    shortName: "Electronics",
    description:
      "Precision audio, everyday computing, and considered personal tech built to last.",
    image:
      "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=1200&q=80",
    imageAlt: "Minimal matte headphones photographed in soft natural light",
    isActive: true,
    isFeatured: true,
  },
  {
    id: "cat-fashion",
    slug: "fashion",
    name: "Fashion & Lifestyle",
    shortName: "Fashion & Lifestyle",
    description:
      "Breathable natural fabrics, structured carry goods, and timeless daily essentials.",
    image:
      "https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=1200&q=80",
    imageAlt: "Tailored linen and cotton garments hanging in a bright studio",
    isActive: true,
    isFeatured: true,
  },
  {
    id: "cat-home",
    slug: "home-living",
    name: "Home & Living",
    shortName: "Home & Living",
    description: "Ceramics, lighting, and tactile objects for quiet living spaces.",
    image:
      "https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=1200&q=80",
    imageAlt: "Calm sunlit room with natural wood and linen textures",
    isActive: true,
    isFeatured: true,
  },
];
