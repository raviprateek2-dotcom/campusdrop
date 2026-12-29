"use client";

import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { MotionConfig } from "motion/react";
import type { SessionUser, UserRole } from "@/lib/auth";
import type { PricingQuote } from "@/lib/pricing";

export interface CartLineClient {
  lineId: string;
  collegeId: string;
  collegeName: string;
  garment: "HOODIE" | "TEE" | "POLO" | "SWEATSHIRT";
  gsm: number;
  fit: "OVERSIZED_BOXY" | "REGULAR_UNISEX" | "FITTED_WOMENS";
  colorName: string;
  colorHex: string;
  size: "XS" | "S" | "M" | "L" | "XL" | "XXL";
  quantity: number;
  zoneArtwork?: { frontChest?: string; backPrint?: string; leftSleeve?: string };
  nickname?: string;
  rollNumber?: string;
  fulfillmentLeg: "BULK_CAMPUS_DROP" | "INDIVIDUAL_COURIER";
}

interface CartState {
  id: string;
  promoCode: string | null;
  buyerState: string;
  buyerCountry: string;
  lines: CartLineClient[];
  splitLegs: number;
}

interface AppContextValue {
  theme: "light" | "dark";
  toggleTheme: () => void;
  user: SessionUser | null;
  loginAsRole: (role: UserRole) => Promise<void>;
  logout: () => Promise<void>;
  cart: CartState | null;
  quote: PricingQuote | null;
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  refreshCart: () => Promise<void>;
  utmSource: string | null;
  refCode: string | null;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [user, setUser] = useState<SessionUser | null>(null);
  const [cart, setCart] = useState<CartState | null>(null);
  const [quote, setQuote] = useState<PricingQuote | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [utmSource, setUtmSource] = useState<string | null>(null);
  const [refCode, setRefCode] = useState<string | null>(null);

  useEffect(() => {
    const saved = localStorage.getItem("cd_theme") as "light" | "dark" | null;
    const initial = saved === "dark" ? "dark" : "light";
    setTheme(initial);
    document.documentElement.setAttribute("data-theme", initial);

    const params = new URLSearchParams(window.location.search);
    const u = params.get("utm_source");
    const r = params.get("ref");
    if (u) {
      sessionStorage.setItem("cd_utm_source", u);
      setUtmSource(u);
    } else {
      setUtmSource(sessionStorage.getItem("cd_utm_source"));
    }
    if (r) {
      sessionStorage.setItem("cd_ref_code", r);
      setRefCode(r);
    } else {
      setRefCode(sessionStorage.getItem("cd_ref_code"));
    }
  }, []);

  const refreshSession = useCallback(async () => {
    const res = await fetch("/api/auth/session");
    if (res.ok) {
      const data = (await res.json()) as { user: SessionUser | null };
      setUser(data.user);
    }
  }, []);

  const refreshCart = useCallback(async () => {
    const res = await fetch("/api/cart");
    if (res.ok) {
      const data = (await res.json()) as { cart: CartState; quote: PricingQuote };
      setCart(data.cart);
      setQuote(data.quote);
    }
  }, []);

  useEffect(() => {
    void refreshSession();
    void refreshCart();
  }, [refreshSession, refreshCart]);

  const toggleTheme = () => {
    const next = theme === "light" ? "dark" : "light";
    setTheme(next);
    localStorage.setItem("cd_theme", next);
    document.documentElement.setAttribute("data-theme", next);
  };

  const loginAsRole = async (role: UserRole) => {
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role }),
    });
    if (res.ok) {
      const data = (await res.json()) as { user: SessionUser };
      setUser(data.user);
      await refreshCart();
    }
  };

  const logout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    await refreshCart();
  };

  return (
    <MotionConfig reducedMotion="user">
      <AppContext.Provider
        value={{
          theme,
          toggleTheme,
          user,
          loginAsRole,
          logout,
          cart,
          quote,
          cartOpen,
          setCartOpen,
          refreshCart,
          utmSource,
          refCode,
        }}
      >
        {children}
      </AppContext.Provider>
    </MotionConfig>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
}
