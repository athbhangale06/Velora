import type { Metadata } from "next";
import type { ReactNode } from "react";
import { DM_Serif_Display, Inter } from "next/font/google";
import { ThemeProvider } from "@/components/theme/ThemeProvider";
import { ToastProvider } from "@/components/ui/Toast";
import { StoreProvider } from "@/lib/store";
import { THEME_INIT_SCRIPT } from "@/lib/theme";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const dmSerif = DM_Serif_Display({
  variable: "--font-dm-serif",
  weight: "400",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "VELORA | Shop smarter. Choose better.",
    template: "%s | VELORA",
  },
  description:
    "Explore thoughtfully selected electronics, fashion, and lifestyle essentials. Compare specifications, prices, and shop with confidence.",
  openGraph: {
    title: "VELORA | Shop smarter. Choose better.",
    description:
      "Premium Indian ecommerce store. Compare specifications, pricing, and delivery details.",
    type: "website",
    locale: "en_IN",
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en-IN"
      suppressHydrationWarning
      data-scroll-behavior="smooth"
      className={`${inter.variable} ${dmSerif.variable} h-full antialiased`}
    >
      <head>
        <script
          dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }}
        />
      </head>
      <body className="min-h-full bg-ivory text-charcoal font-sans">
        <ThemeProvider>
          <ToastProvider>
            <StoreProvider>{children}</StoreProvider>
          </ToastProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
