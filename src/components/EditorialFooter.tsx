"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import { ArrowUp, Search, Bell } from "lucide-react";

export function EditorialFooter() {
  const [jumpQuery, setJumpQuery] = useState("");
  const [alertEmail, setAlertEmail] = useState("");
  const [alertStatus, setAlertStatus] = useState<string | null>(null);
  const router = useRouter();

  const handleJump = (e: React.FormEvent) => {
    e.preventDefault();
    if (jumpQuery.trim()) {
      router.push(`/colleges?q=${encodeURIComponent(jumpQuery.trim())}`);
    }
  };

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!alertEmail.trim()) return;
    setAlertStatus("Consented drop alerts queued for your campus.");
    setAlertEmail("");
  };

  return (
    <footer
      className="mt-20 border-t py-14"
      style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 space-y-12">
        <div className="grid gap-10 md:grid-cols-3">
          <div className="space-y-3">
            <div className="text-2xl font-black tracking-tight">CAMPUSDROP</div>
            <p className="text-sm leading-relaxed" style={{ color: "var(--text-secondary)" }}>
              Heavyweight 240–420 GSM combed cotton & fleece, engineered for IITs, NITs, IIMs, DU, and global partner campuses with transparent GST & IP governance.
            </p>
          </div>

          <form onSubmit={handleJump} className="space-y-2">
            <label htmlFor="footer-college-jump" className="text-xs font-bold uppercase tracking-wider">
              Jump to Your Campus
            </label>
            <div className="flex gap-2">
              <input
                id="footer-college-jump"
                value={jumpQuery}
                onChange={(e) => setJumpQuery(e.target.value)}
                placeholder="Search IITB, SRCC, IIMK, UWA..."
                className="w-full rounded-md px-3 py-2 text-sm card-surface"
              />
              <button
                type="submit"
                aria-label="Search campus directory"
                className="rounded-md px-3 py-2 text-sm font-bold"
                style={{ backgroundColor: "var(--accent-primary)", color: "var(--accent-primary-fg)" }}
              >
                <Search className="h-4 w-4" />
              </button>
            </div>
          </form>

          <form onSubmit={handleSubscribe} className="space-y-2">
            <label htmlFor="footer-drop-alert" className="text-xs font-bold uppercase tracking-wider">
              Consented Drop Alerts (DPDP)
            </label>
            <div className="flex gap-2">
              <input
                id="footer-drop-alert"
                type="email"
                value={alertEmail}
                onChange={(e) => setAlertEmail(e.target.value)}
                placeholder="you@campus.ac.in"
                className="w-full rounded-md px-3 py-2 text-sm card-surface"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1 rounded-md px-3 py-2 text-xs font-bold card-surface"
              >
                <Bell className="h-3.5 w-3.5" />
                Notify
              </button>
            </div>
            {alertStatus && <p className="text-xs text-emerald-600 font-medium">{alertStatus}</p>}
          </form>
        </div>

        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-t pt-6 text-xs" style={{ borderColor: "var(--border-subtle)", color: "var(--text-secondary)" }}>
          <div className="flex flex-wrap gap-4">
            <Link href="/colleges" className="hover:underline">College Directory</Link>
            <Link href="/gallery" className="hover:underline">Campus Gallery</Link>
            <Link href="/admin" className="hover:underline">IP Takedown & DPDP</Link>
            <span>HSN 6109 / 6110 Compliant</span>
          </div>

          <motion.button
            type="button"
            whileHover={{ y: -3 }}
            whileTap={{ scale: 0.96 }}
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 font-bold card-surface"
          >
            <ArrowUp className="h-3.5 w-3.5" />
            Back to Top
          </motion.button>
        </div>
      </div>
    </footer>
  );
}
