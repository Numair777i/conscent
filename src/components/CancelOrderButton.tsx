"use client";

import { useState } from "react";
import { toast } from "sonner";
import { XCircle, Loader2 } from "lucide-react";

interface CancelOrderButtonProps {
  orderId: string;
  shippingStatus: string;
  trackingNumber?: string;
  verifier?: string;
  onCancelled?: () => void;
}

export function CancelOrderButton({
  orderId,
  shippingStatus,
  trackingNumber,
  verifier,
  onCancelled,
}: CancelOrderButtonProps) {
  const [confirming, setConfirming] = useState(false);
  const [loading, setLoading] = useState(false);

  const canCancel =
    (shippingStatus === "ORDER_PLACED" || shippingStatus === "PACKED") &&
    !trackingNumber?.trim();

  if (!canCancel) return null;

  const handleCancel = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/orders/cancel", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId, verifier }),
      });
      const data = await res.json();

      if (!res.ok) {
        toast.error(data.error || "Could not cancel order.");
        return;
      }

      toast.success(`Order ${orderId} has been cancelled.`);
      setConfirming(false);
      onCancelled?.();
    } catch {
      toast.error("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  if (confirming) {
    return (
      <div className="flex flex-wrap items-center gap-2 border border-destructive/30 bg-destructive/5 px-3 py-2 text-xs">
        <span className="text-destructive font-semibold">
          Cancel this order?
        </span>
        <button
          type="button"
          onClick={handleCancel}
          disabled={loading}
          className="bg-destructive text-white px-3 py-1 text-[10px] font-bold uppercase tracking-widest hover:bg-destructive/90 disabled:opacity-50 inline-flex items-center gap-1 cursor-pointer"
        >
          {loading && <Loader2 className="size-3 animate-spin" />}
          {loading ? "Cancelling..." : "Yes, Cancel"}
        </button>
        <button
          type="button"
          onClick={() => setConfirming(false)}
          disabled={loading}
          className="border border-border px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-muted-foreground hover:text-foreground cursor-pointer"
        >
          Keep Order
        </button>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={() => setConfirming(true)}
      className="inline-flex items-center gap-1.5 border border-destructive/40 text-destructive hover:bg-destructive hover:text-white px-3.5 py-1.5 text-[10px] font-bold uppercase tracking-widest transition-colors cursor-pointer"
    >
      <XCircle className="size-3.5" />
      Cancel Order
    </button>
  );
}
