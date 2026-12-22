import Link from "next/link";
import { Camera, Globe, Mail } from "lucide-react";
import { SITE_CONTENT } from "@/lib/content";
import { getCategories } from "@/services/catalog";

export async function Footer() {
  const categories = await getCategories(false);

  return (
    <footer className="border-t border-border bg-surface text-charcoal">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-5">
          {/* Brand column */}
          <div className="lg:col-span-2">
            <Link
              href="/"
              className="text-lg font-semibold tracking-[0.22em] text-charcoal uppercase"
            >
              {SITE_CONTENT.brandName}
            </Link>
            <p className="mt-3 max-w-xs text-sm text-muted leading-relaxed">
              {SITE_CONTENT.tagline} A calm, transparent multi-vendor marketplace built for India.
            </p>
            <div className="mt-5 flex items-center gap-2">
              <a
                href="https://instagram.com"
                target="_blank"
                rel="noreferrer"
                aria-label="VELORA on Instagram"
                className="inline-flex h-11 w-11 items-center justify-center rounded-[8px] border border-border text-muted hover:border-emerald hover:text-emerald transition-colors"
              >
                <Camera className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
              </a>
              <a
                href="https://velora.example.in"
                target="_blank"
                rel="noreferrer"
                aria-label="VELORA Journal"
                className="inline-flex h-11 w-11 items-center justify-center rounded-[8px] border border-border text-muted hover:border-emerald hover:text-emerald transition-colors"
              >
                <Globe className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
              </a>
              <Link
                href="/support"
                aria-label="Contact VELORA Support"
                className="inline-flex h-11 w-11 items-center justify-center rounded-[8px] border border-border text-muted hover:border-emerald hover:text-emerald transition-colors"
              >
                <Mail className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
              </Link>
            </div>
          </div>

          {/* Shop */}
          <div>
            <h2 className="text-xs font-semibold uppercase tracking-wider text-muted">
              Shop
            </h2>
            <ul className="mt-3 space-y-2 text-sm">
              {categories.map((cat) => (
                <li key={cat.id}>
                  <Link
                    href={`/${cat.slug}`}
                    className="inline-block py-1 text-charcoal hover:text-emerald transition-colors"
                  >
                    {cat.name}
                  </Link>
                </li>
              ))}
              <li>
                <Link
                  href="/explore"
                  className="inline-block py-1 text-charcoal hover:text-emerald transition-colors"
                >
                  Explore
                </Link>
              </li>
              <li>
                <Link
                  href="/compare"
                  className="inline-block py-1 text-charcoal hover:text-emerald transition-colors"
                >
                  Compare Products
                </Link>
              </li>
            </ul>
          </div>

          {/* Customer Support */}
          <div>
            <h2 className="text-xs font-semibold uppercase tracking-wider text-muted">
              Customer Support
            </h2>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link
                  href="/support"
                  className="inline-block py-1 text-charcoal hover:text-emerald transition-colors"
                >
                  Help &amp; Support
                </Link>
              </li>
              <li>
                <Link
                  href="/account"
                  className="inline-block py-1 text-charcoal hover:text-emerald transition-colors"
                >
                  Your Account
                </Link>
              </li>
              <li>
                <Link
                  href="/cart"
                  className="inline-block py-1 text-charcoal hover:text-emerald transition-colors"
                >
                  Shopping Cart
                </Link>
              </li>
              <li>
                <Link
                  href="/wishlist"
                  className="inline-block py-1 text-charcoal hover:text-emerald transition-colors"
                >
                  Wishlist
                </Link>
              </li>
            </ul>
          </div>

          {/* Sellers & Company */}
          <div>
            <h2 className="text-xs font-semibold uppercase tracking-wider text-muted">
              Sellers &amp; Company
            </h2>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link
                  href="/become-a-seller"
                  className="inline-block py-1 text-charcoal hover:text-emerald transition-colors"
                >
                  Become a Seller
                </Link>
              </li>
              <li>
                <Link
                  href="/seller"
                  className="inline-block py-1 text-charcoal hover:text-emerald transition-colors"
                >
                  Seller Dashboard
                </Link>
              </li>
              <li>
                <Link
                  href="/admin"
                  className="inline-block py-1 text-charcoal hover:text-emerald transition-colors"
                >
                  Admin Console
                </Link>
              </li>
              <li>
                <Link
                  href="/about"
                  className="inline-block py-1 text-charcoal hover:text-emerald transition-colors"
                >
                  About VELORA
                </Link>
              </li>
              <li>
                <Link
                  href="/privacy"
                  className="inline-block py-1 text-charcoal hover:text-emerald transition-colors"
                >
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link
                  href="/terms"
                  className="inline-block py-1 text-charcoal hover:text-emerald transition-colors"
                >
                  Terms of Use
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-2 border-t border-border pt-6 text-xs text-muted sm:flex-row sm:items-center sm:justify-between">
          <p>&copy; 2026 VELORA Marketplace India. All prices inclusive of applicable GST.</p>
          <p>Demo storefront with sample seller and catalog data.</p>
        </div>
      </div>
    </footer>
  );
}
