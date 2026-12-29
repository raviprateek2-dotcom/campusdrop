import type { Metadata } from "next";
import "./globals.css";
import { AppProvider } from "@/components/AppProvider";
import { Navbar } from "@/components/Navbar";
import { CartDrawer } from "@/components/CartDrawer";
import { EditorialFooter } from "@/components/EditorialFooter";

export const metadata: Metadata = {
  title: "CampusDrop — Heavyweight Campus Merch & Bulk Drop Platform",
  description:
    "Custom 240–420 GSM campus apparel, deterministic bulk GST pricing, split campus-hub & courier fulfillment, and live QC tracking.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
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
