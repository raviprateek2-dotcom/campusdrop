"use client";

import React, { useEffect, useState } from "react";
import { ShieldAlert, Download, Trash2, Activity } from "lucide-react";
import { useApp } from "@/components/AppProvider";

export default function AdminPage() {
  const { user, loginAsRole } = useApp();
  const [targetId, setTargetId] = useState("gal_5");
  const [reason, setReason] = useState("Unverified college crest usage");
  const [action, setAction] = useState<"TAKEDOWN" | "RESTORE">("TAKEDOWN");
  const [logs, setLogs] = useState<Array<{ id: string; target_id: string; action: string; reason: string; created_at: string }>>([]);
  const [health, setHealth] = useState<Record<string, unknown> | null>(null);
  const [dpdpMsg, setDpdpMsg] = useState<string | null>(null);

  const loadAdmin = async () => {
    const h = await fetch("/api/health").then((r) => r.json());
    setHealth(h as Record<string, unknown>);
    if (user?.role === "ADMIN") {
      const res = await fetch("/api/admin/takedown");
      if (res.ok) {
        const d = (await res.json()) as { logs: typeof logs };
        setLogs(d.logs);
      }
    }
  };

  useEffect(() => {
    void loadAdmin();
  }, [user]);

  const handleTakedown = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/takedown", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ targetType: "GALLERY_ITEM", targetId, action, reason }),
    });
    if (res.ok) {
      void loadAdmin();
    }
  };

  const handleExportDpdp = async () => {
    const res = await fetch("/api/dpdp");
    if (res.ok) {
      const d = await res.json();
      setDpdpMsg(`DPDP Export Ready (${JSON.stringify(d).length} bytes)`);
    } else {
      setDpdpMsg("Sign in to export your DPDP data.");
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black tracking-tight">Governance, IP Takedown &amp; DPDP Console</h1>
          <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
            RBAC-enforced Admin kill-switch, audit logs, DPDP export/anonymization, and live health telemetry.
          </p>
        </div>
        {user?.role !== "ADMIN" && (
          <button
            type="button"
            onClick={() => void loginAsRole("ADMIN")}
            className="rounded-md px-4 py-2 text-xs font-bold"
            style={{ backgroundColor: "var(--accent-primary)", color: "var(--accent-primary-fg)" }}
          >
            Sign in as Admin
          </button>
        )}
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <form onSubmit={handleTakedown} className="rounded-xl p-6 card-surface space-y-4">
          <h2 className="font-bold flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 text-red-600" />
            IP Takedown Kill-Switch (Admin Only)
          </h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              value={targetId}
              onChange={(e) => setTargetId(e.target.value)}
              placeholder="Gallery/Drop ID (e.g. gal_5)"
              className="rounded-md px-3 py-2 text-xs elevated-surface"
            />
            <select
              value={action}
              onChange={(e) => setAction(e.target.value as "TAKEDOWN" | "RESTORE")}
              className="rounded-md px-3 py-2 text-xs elevated-surface"
            >
              <option value="TAKEDOWN">TAKEDOWN</option>
              <option value="RESTORE">RESTORE</option>
            </select>
          </div>
          <input
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            className="w-full rounded-md px-3 py-2 text-xs elevated-surface"
          />
          <button
            type="submit"
            className="rounded-md px-4 py-2 text-xs font-bold"
            style={{ backgroundColor: "var(--accent-primary)", color: "var(--accent-primary-fg)" }}
          >
            Execute &amp; Log Audit Entry
          </button>

          <div className="space-y-1 pt-2 text-xs font-mono">
            {logs.map((l) => (
              <div key={l.id}>
                [{l.action}] {l.target_id} — {l.reason}
              </div>
            ))}
          </div>
        </form>

        <div className="space-y-6">
          <div className="rounded-xl p-6 card-surface space-y-3">
            <h2 className="font-bold flex items-center gap-2">
              <Activity className="h-4 w-4 text-emerald-600" />
              Live /api/health Telemetry
            </h2>
            <pre className="rounded-lg p-3 text-[11px] font-mono overflow-x-auto elevated-surface">
              {JSON.stringify(health, null, 2)}
            </pre>
          </div>

          <div className="rounded-xl p-6 card-surface space-y-3">
            <h2 className="font-bold">DPDP Privacy Controls</h2>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => void handleExportDpdp()}
                className="inline-flex items-center gap-1.5 rounded-md px-3 py-2 text-xs font-bold elevated-surface"
              >
                <Download className="h-3.5 w-3.5" />
                Export My Data
              </button>
              <button
                type="button"
                onClick={async () => {
                  const res = await fetch("/api/dpdp", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ action: "RECORD_CONSENT", purpose: "DROP_ALERTS", granted: true }),
                  });
                  setDpdpMsg(res.ok ? "Consent recorded." : "Sign in to record consent.");
                }}
                className="inline-flex items-center gap-1.5 rounded-md px-3 py-2 text-xs font-bold card-surface"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Log Drop-Alert Consent
              </button>
            </div>
            {dpdpMsg && <p className="text-xs font-medium">{dpdpMsg}</p>}
          </div>
        </div>
      </div>
    </div>
  );
}
