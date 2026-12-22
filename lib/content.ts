export const SITE_CONTENT = {
  brandName: "VELORA",
  tagline: "Shop smarter. Choose better.",
  announcement: "Discover better products. Shop with confidence.",
  hero: {
    headline: "A better way to discover what you love.",
    supportText:
      "Explore thoughtfully selected products from multiple sellers. Compare, discover, and shop with confidence.",
    primaryCta: { label: "Explore Collection", href: "/products" },
    secondaryCta: { label: "Discover More", href: "/explore" },
    image: {
      url: "https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=1400&q=80",
      alt: "Sunlit minimal living space with curated everyday objects and warm natural textures",
    },
  },
  promo: {
    headline: "Good choices begin with better discovery.",
    subtext: "Compare verified sellers side by side before you decide.",
    cta: { label: "Explore Now", href: "/explore" },
  },
  whyVelora: [
    {
      id: "multiple-sellers",
      title: "Multiple Sellers",
      description:
        "Compare offers, delivery windows, and ratings from verified Indian sellers on every product.",
      icon: "store" as const,
    },
    {
      id: "compare-confidence",
      title: "Compare with Confidence",
      description:
        "Side-by-side specifications and transparent pricing in INR with no hidden fees.",
      icon: "scale" as const,
    },
    {
      id: "shopping-simple",
      title: "Shopping Made Simple",
      description:
        "Thoughtful curation, clear stock visibility, and calm checkout from start to finish.",
      icon: "shield-check" as const,
    },
  ],
};
