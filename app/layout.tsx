import type { Metadata } from "next";
import { Cormorant_Garamond, Inter, Inter_Tight } from "next/font/google";
import SmoothScroll from "@/components/providers/SmoothScroll";
import { Suspense } from "react";
import Analytics from "@/components/providers/Analytics";
import { CartProvider } from "@/components/providers/CartProvider";
import { AuthProvider } from "@/components/providers/AuthProvider";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import CartDrawer from "@/components/layout/CartDrawer";
import ScrollBar from "@/components/layout/ScrollBar";
import FloatingActions from "@/components/layout/FloatingActions";
import Feedback from "@/components/ui/Feedback";
import OfferMarquee from "@/components/ui/OfferMarquee";
import { SITE_URL } from "@/lib/config";
import { getPageContent, getSettings } from "@/lib/api";
import { EditProvider } from "@/components/edit/EditProvider";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const interTight = Inter_Tight({ variable: "--font-display", subsets: ["latin"], weight: ["500", "600", "700"] });
const cormorant = Cormorant_Garamond({ variable: "--font-serif", subsets: ["latin"], weight: ["500"], style: ["italic"] });

const DESCRIPTION =
  "Mirasha is a premium Ayurvedic and modern wellness range: Shilajit resin and gummies, multivitamin and magnesium gummies, collagen, vitamin B12, apple cider vinegar tablets, rosemary oil and combos. Delivered across India.";

/** The code from Search Console or Bing, or the whole <meta> tag it comes in. */
const code = (v?: string) => (/content=["']([^"']+)/.exec(v ?? "")?.[1] ?? v ?? "").trim();

const BASE: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "Mirasha - The Art of Inner Harmony", template: "%s - Mirasha" },
  description: DESCRIPTION,
  // No site-wide canonical here: each page sets its own (lib/seo.ts), otherwise every page
  // would tell search engines it is a copy of the home page.
  openGraph: {
    type: "website",
    siteName: "Mirasha",
    title: "Mirasha - The Art of Inner Harmony",
    description: DESCRIPTION,
    images: ["/products/white/shilajit-resin.jpg"],
    locale: "en_IN",
  },
  twitter: { card: "summary_large_image" },
};

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSettings();
  const google = code(s.googleVerification);
  const bing = code(s.bingVerification);
  return { ...BASE, ...((google || bing) && { verification: { ...(google && { google }), ...(bing && { other: { "msvalidate.01": bing } }) } }) };
}

// Development only: antivirus extensions (Bitdefender's "bis_" marks) write attributes into the page before React
// starts, and React then reports each one as a hydration error. Take them off again while the page loads.
const DROP_EXTENSION_MARKS = `(function(){
  var marks=["bis_skin_checked","bis_size","bis_id"], any=marks.map(function(m){return "["+m+"]"}).join();
  function clean(el){marks.forEach(function(m){el.removeAttribute(m)})}
  function sweep(el){if(el.matches&&el.matches(any))clean(el);if(el.querySelectorAll)el.querySelectorAll(any).forEach(clean)}
  sweep(document.documentElement);
  var o=new MutationObserver(function(list){list.forEach(function(m){m.type==="attributes"?clean(m.target):m.addedNodes.forEach(sweep)})});
  o.observe(document.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:marks});
  setTimeout(function(){o.disconnect()},15000);
})()`;

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const [settings, pageContent] = await Promise.all([getSettings(), getPageContent()]);
  return (
    <html lang="en-IN" suppressHydrationWarning className={`${inter.variable} ${interTight.variable} ${cormorant.variable} antialiased`}>
      {/* suppressHydrationWarning: browser extensions inject attributes before React loads */}
      <body className="min-h-screen" suppressHydrationWarning>
        {process.env.NODE_ENV === "development" && <script dangerouslySetInnerHTML={{ __html: DROP_EXTENSION_MARKS }} />}
        <AuthProvider>
          <EditProvider initialContent={pageContent}>
          <CartProvider>
            <SmoothScroll>
              <Header marquee={<OfferMarquee />} />
              <main>{children}</main>
              <Footer />
              <CartDrawer freeAbove={settings.freeShippingAbove} />
              <FloatingActions whatsappNumber={settings.whatsappNumber} whatsappMessage={settings.whatsappMessage} />
              <Feedback />
              <ScrollBar />
              <Suspense>
                <Analytics googleId={settings.googleAnalyticsId} />
              </Suspense>
            </SmoothScroll>
          </CartProvider>
          </EditProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
