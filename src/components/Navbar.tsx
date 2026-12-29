"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Menu, Moon, ShoppingBag, Sun, X, ShieldCheck } from "lucide-react";
import { useApp } from "./AppProvider";
import type { UserRole } from "@/lib/auth";

export function Navbar() {
  const { theme, toggleTheme, user, loginAsRole, logout, quote, setCartOpen } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);

  const totalUnits = quote?.totalUnits ?? 0;

  return (
    <header
      className="sticky top-0 z-40 border-b backdrop-blur-md"
      style={{
        backgroundColor: "color-mix(in srgb, var(--bg-canvas) 88%, transparent)",
        borderColor: "var(--border-subtle)",
      }}
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
        <div className="flex items-center gap-6">
          <Link href="/" className="flex items-center gap-2 font-black tracking-tight text-lg">
            <span
              className="inline-flex h-7 w-7 items-center justify-center rounded-md text-xs font-black"
              style={{ backgroundColor: "var(--accent-primary)", color: "var(--accent-primary-fg)" }}
            >
              CD
            </span>
            <span>CAMPUSDROP</span>
          </Link>

          <nav className="hidden md:flex items-center gap-5 text-xs font-semibold uppercase tracking-wider">
            <Link href="/colleges" className="hover:underline">Colleges</Link>
            <Link href="/gallery" className="hover:underline">Gallery</Link>
            <Link href="/customize" className="hover:underline">Studio 3D</Link>
            <Link href="/drop/iitb-powai-420-hoodie" className="hover:underline">Drops</Link>
            <Link href="/orders/ord_demo_101/track" className="hover:underline">Track</Link>
            <Link href="/portal/vendor" className="hover:underline">Vendor</Link>
            <Link href="/admin" className="inline-flex items-center gap-1 hover:underline">
              <ShieldCheck className="h-3.5 w-3.5" />
              Admin
            </Link>
          </nav>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <div className="hidden sm:flex items-center gap-1.5">
            {user ? (
              <div className="flex items-center gap-2">
                <span className="rounded-full px-2.5 py-1 text-xs font-semibold elevated-surface">
                  {user.role}
                </span>
                <button
                  type="button"
                  onClick={() => void logout()}
                  className="text-xs underline opacity-80 hover:opacity-100"
                >
                  Sign out
                </button>
              </div>
            ) : (
              <select
                aria-label="Demo Sign In Role"
                defaultValue=""
                onChange={(e) => {
                  const val = e.target.value as UserRole;
                  if (val) void loginAsRole(val);
                }}
                className="rounded-md px-2.5 py-1.5 text-xs font-medium card-surface"
              >
                <option value="" disabled>
                  Sign in as...
                </option>
                <option value="STUDENT">Student (Aarav)</option>
                <option value="CAMPUS_REP">Campus Rep (Diya)</option>
                <option value="DESIGNER">Designer (Kabir)</option>
                <option value="VENDOR">Vendor (Tirupur)</option>
                <option value="ADMIN">Admin</option>
              </select>
            )}
          </div>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle color theme"
            className="rounded-md p-2 card-surface hover:opacity-80"
          >
            {theme === "light" ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={() => setCartOpen(true)}
            aria-label="Open bulk cart"
            className="relative inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-bold"
            style={{ backgroundColor: "var(--accent-primary)", color: "var(--accent-primary-fg)" }}
          >
            <ShoppingBag className="h-4 w-4" />
            <span>Cart</span>
            <span className="rounded-full bg-black/20 px-1.5 py-0.5 text-[11px]">{totalUnits}</span>
          </button>

          <button
            type="button"
            className="md:hidden rounded-md p-2 card-surface"
            aria-label="Toggle mobile menu"
            onClick={() => setMobileOpen(!mobileOpen)}
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t px-4 py-3 space-y-2 text-sm font-medium" style={{ borderColor: "var(--border-subtle)" }}>
          <div className="grid grid-cols-2 gap-2">
            <Link href="/colleges" onClick={() => setMobileOpen(false)} className="rounded p-2 elevated-surface">Colleges</Link>
            <Link href="/gallery" onClick={() => setMobileOpen(false)} className="rounded p-2 elevated-surface">Gallery</Link>
            <Link href="/customize" onClick={() => setMobileOpen(false)} className="rounded p-2 elevated-surface">Customizer</Link>
            <Link href="/cart" onClick={() => setMobileOpen(false)} className="rounded p-2 elevated-surface">Bulk Cart</Link>
            <Link href="/orders/ord_demo_101/track" onClick={() => setMobileOpen(false)} className="rounded p-2 elevated-surface">Track Order</Link>
            <Link href="/admin" onClick={() => setMobileOpen(false)} className="rounded p-2 elevated-surface">Admin</Link>
          </div>
          {!user && (
            <button
              type="button"
              onClick={() => {
                void loginAsRole("STUDENT");
                setMobileOpen(false);
              }}
              className="w-full rounded-md py-2 text-xs font-bold"
              style={{ backgroundColor: "var(--accent-primary)", color: "var(--accent-primary-fg)" }}
            >
              Demo Sign In (Student)
            </button>
          )}
        </div>
      )}
    </header>
  );
}
