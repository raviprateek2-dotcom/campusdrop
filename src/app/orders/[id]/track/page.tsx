"use client";

import React, { useEffect, useState, use, useCallback } from "react";
import { CheckCircle2, Clock, QrCode, AlertTriangle, MapPin } from "lucide-react";
import { useApp } from "@/components/AppProvider";

interface FulfillmentLeg {
  id: string;
  leg_type: string;
  stage: string;
  milestones_json: Array<{
    stage: string;
    label: string;
    timestamp: string | null;
    completed: boolean;
  }>;
  qc_photo_url: string | null;
  campus_drop_pin: string | null;
  pickup_otp: string | null;
  pickup_qr_token: string | null;
  unclaimed_sla_at: string | null;
  handover_verified_by: string | null;
  tracking_code: string | null;
}

interface TrackPayload {
  order: {
    id: string;
    status: string;
    currency: string;
    tax_lane: string;
    grand_total_inr: number;
    created_at: string;
  };
  fulfillments: FulfillmentLeg[];
  disputes: Array<{ id: string; reason: string; description: string; status: string }>;
}

export default function OrderTrackPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { user, loginAsRole } = useApp();
  const [data, setData] = useState<TrackPayload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [otpInput, setOtpInput] = useState("");
  const [disputeReason, setDisputeReason] = useState("Print Defect");
  const [disputeDesc, setDisputeDesc] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);

  const load = useCallback(async () => {
    const res = await fetch(`/api/orders/${encodeURIComponent(id)}/track`);
    if (!res.ok) {
      const d = (await res.json()) as { error?: string };
      setError(d.error ?? "Authentication required to track this order");
      return;
    }
    setError(null);
    setData((await res.json()) as TrackPayload);
  }, [id]);

  useEffect(() => {
    void load();
  }, [load, user]);

  const handleVerifyHandover = async (fulfillmentId: string) => {
    setFeedback(null);
    const res = await fetch(`/api/orders/${encodeURIComponent(id)}/track`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "VERIFY_HANDOVER", fulfillmentId, otpOrQr: otpInput }),
    });
    const out = (await res.json()) as { ok?: boolean; error?: string };
    if (res.ok) {
      setFeedback("Campus Rep OTP/QR Handover verified! Leg marked DELIVERED.");
      void load();
    } else {
      setFeedback(out.error ?? "Handover verification failed");
    }
  };

  const handleDispute = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    const res = await fetch(`/api/orders/${encodeURIComponent(id)}/track`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "REPORT_DISPUTE",
        reason: disputeReason,
        description: disputeDesc,
      }),
    });
    const out = (await res.json()) as { disputeId?: string; error?: string };
    if (res.ok) {
      setFeedback(`Dispute logged (${out.disputeId}) within 48h unboxing SLA.`);
      setDisputeDesc("");
      void load();
    } else {
      setFeedback(out.error ?? "Could not submit dispute");
    }
  };

  if (error) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center space-y-4">
        <h1 className="text-2xl font-black">Order Tracking Protected</h1>
        <p className="text-sm" style={{ color: "var(--text-secondary)" }}>{error}</p>
        <div className="flex justify-center gap-3">
          <button
            type="button"
            onClick={() => void loginAsRole("STUDENT")}
            className="rounded-md px-4 py-2 text-sm font-bold"
            style={{ backgroundColor: "var(--accent-primary)", color: "var(--accent-primary-fg)" }}
          >
            Sign in as Student Owner
          </button>
          <button
            type="button"
            onClick={() => void loginAsRole("CAMPUS_REP")}
            className="rounded-md px-4 py-2 text-sm font-bold card-surface"
          >
            Sign in as Campus Rep
          </button>
        </div>
      </div>
    );
  }

  if (!data) {
    return <div className="mx-auto max-w-5xl px-4 py-16 text-sm">Loading journey dashboard...</div>;
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="text-xs font-mono" style={{ color: "var(--text-secondary)" }}>
            ORDER #{data.order.id} • {data.order.tax_lane}
          </div>
          <h1 className="text-3xl font-black tracking-tight">Start-to-Campus-Delivery Tracker</h1>
        </div>
        <div className="text-right">
          <div className="text-lg font-black">₹{data.order.grand_total_inr.toLocaleString("en-IN")}</div>
          <div className="text-xs" style={{ color: "var(--text-secondary)" }}>Status: {data.order.status}</div>
        </div>
      </div>

      {feedback && <div className="rounded-lg p-3 text-sm font-semibold elevated-surface">{feedback}</div>}

      <div className="space-y-6">
        {data.fulfillments.map((leg) => (
          <div key={leg.id} className="rounded-2xl p-6 card-surface space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b pb-4" style={{ borderColor: "var(--border-subtle)" }}>
              <div>
                <span className="rounded px-2 py-0.5 text-xs font-bold elevated-surface">{leg.leg_type}</span>
                <h2 className="mt-1 text-lg font-bold">Tracking: {leg.tracking_code} • Stage: {leg.stage}</h2>
                {leg.campus_drop_pin && (
                  <p className="text-xs flex items-center gap-1 mt-1" style={{ color: "var(--text-secondary)" }}>
                    <MapPin className="h-3.5 w-3.5" />
                    {leg.campus_drop_pin}
                  </p>
                )}
              </div>

              {leg.unclaimed_sla_at && (
                <div className="rounded-lg px-3 py-2 text-xs elevated-surface flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5" />
                  <span>Unclaimed SLA Deadline: {new Date(leg.unclaimed_sla_at).toLocaleString()}</span>
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
              {leg.milestones_json.map((m) => (
                <div
                  key={m.stage}
                  className={`rounded-lg p-3 text-xs border ${m.completed ? "elevated-surface font-semibold" : "opacity-60"}`}
                  style={{ borderColor: "var(--border-subtle)" }}
                >
                  <div className="flex items-center gap-1 mb-1">
                    <CheckCircle2 className={`h-3.5 w-3.5 ${m.completed ? "text-emerald-600" : "opacity-40"}`} />
                    <span>{m.label}</span>
                  </div>
                  <div className="text-[10px] font-mono">
                    {m.timestamp ? new Date(m.timestamp).toLocaleDateString() : "Pending"}
                  </div>
                </div>
              ))}
            </div>

            <div className="grid gap-6 md:grid-cols-2">
              {leg.qc_photo_url && (
                <div className="rounded-xl p-4 elevated-surface flex items-center gap-4">
                  <img
                    src={leg.qc_photo_url}
                    alt="Batch QC Photo Proof"
                    className="h-20 w-20 rounded-lg object-cover card-surface"
                  />
                  <div className="text-xs space-y-1">
                    <div className="font-bold">Batch QC Photo Proof</div>
                    <div style={{ color: "var(--text-secondary)" }}>
                      Signed AQL 2.5 garment inspection &amp; GSM check passed.
                    </div>
                  </div>
                </div>
              )}

              {leg.leg_type === "BULK_CAMPUS_DROP" && (
                <div className="rounded-xl p-4 elevated-surface space-y-3">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="flex items-center gap-1.5">
                      <QrCode className="h-4 w-4" />
                      Campus Rep Pickup OTP / QR Handover
                    </span>
                    <span className="font-mono">OTP: {leg.pickup_otp}</span>
                  </div>
                  <div className="flex gap-2">
                    <input
                      value={otpInput}
                      onChange={(e) => setOtpInput(e.target.value)}
                      placeholder="Enter OTP (e.g. 482910) or QR token"
                      className="flex-1 rounded-md px-3 py-1.5 text-xs card-surface"
                    />
                    <button
                      type="button"
                      onClick={() => void handleVerifyHandover(leg.id)}
                      className="rounded-md px-3 py-1.5 text-xs font-bold"
                      style={{ backgroundColor: "var(--accent-primary)", color: "var(--accent-primary-fg)" }}
                    >
                      Verify Handover
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      <form onSubmit={handleDispute} className="rounded-2xl p-6 card-surface space-y-4">
        <h3 className="font-bold flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 text-amber-500" />
          48-Hour Unboxing Defect / Dispute Window
        </h3>
        <div className="grid gap-3 sm:grid-cols-3">
          <select
            value={disputeReason}
            onChange={(e) => setDisputeReason(e.target.value)}
            className="rounded-md px-3 py-2 text-xs elevated-surface"
          >
            <option value="Print Defect">Print / Embroidery Defect</option>
            <option value="Size Mismatch">Size / Fit Mismatch</option>
            <option value="Missing Units">Missing Units in Batch</option>
          </select>
          <input
            required
            minLength={10}
            value={disputeDesc}
            onChange={(e) => setDisputeDesc(e.target.value)}
            placeholder="Describe defect details (min 10 chars)..."
            className="sm:col-span-2 rounded-md px-3 py-2 text-xs elevated-surface"
          />
        </div>
        <button
          type="submit"
          className="rounded-md px-4 py-2 text-xs font-bold card-surface"
        >
          Submit 48h Defect Report
        </button>

        {data.disputes.length > 0 && (
          <div className="pt-2 space-y-1 text-xs">
            {data.disputes.map((d) => (
              <div key={d.id} className="font-mono">
                [{d.status}] {d.reason}: {d.description}
              </div>
            ))}
          </div>
        )}
      </form>
    </div>
  );
}
