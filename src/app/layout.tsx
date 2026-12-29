import type { Metadata } from "next";
import { Cormorant_Garamond, Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { AppProvider } from "@/components/AppProvider";
import { Navbar } from "@/components/Navbar";
import { CartDrawer } from "@/components/CartDrawer";
import { EditorialFooter } from "@/components/EditorialFooter";

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-cormorant",
  display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-jakarta",
  display: "swap",
});

const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  variable: "--font-jetbrains",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.APP_URL || "https://campusdrop-v5-ten.vercel.app"),
  title: "CampusDrop — Editorial Heavyweight Campus Atelier",
  icons: {
    icon: "/icon.svg",
  },
  description:
    "240–420 GSM campus apparel, deterministic 3D UV garment studio, Nano Banana lookbooks, server-locked bulk GST pricing, and split campus-hub tracking.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${cormorant.variable} ${jakarta.variable} ${jetbrains.variable}`}
    >
      <body className="min-h-screen flex flex-col antialiased">
        <AppProvider>
          <Navbar />
          <CartDrawer />
          <main className="flex-1">{children}</main>
          <EditorialFooter />
        </AppProvider>
      </body>
    </html>
  );
}
