"use client";

import { useEffect, useState, useCallback } from "react";
import { formatINR } from "@/lib/utils";
import { toast } from "sonner";
import type { ShippingStatus } from "@/models/Order";
import {
  Truck,
  ExternalLink,
  RefreshCw,
  Search,
  Check,
  X,
  Tag,
  Package,
  Mail,
} from "lucide-react";
import AdminCouponsTab from "@/components/AdminCouponsTab";
import { ToggleSquash } from "@/components/ui/ToggleSquash";

interface OrderItem {
  productId: string;
  name: string;
  size: string;
  qty: number;
  price: number;
}

interface CustomerDetails {
  fullName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
}

interface AdminOrder {
  orderId: string;
  customer: CustomerDetails;
  items: OrderItem[];
  subtotal: number;
  discount?: number;
  couponCode?: string;
  shipping: number;
  total: number;
  paymentStatus: "PENDING" | "PAID" | "FAILED";
  shippingStatus: ShippingStatus;
  trackingNumber?: string;
  deliveredAt?: string;
  feedbackEmailSentAt?: string;
  feedbackEmailCount?: number;
  createdAt: string;
}

const FULFILLMENT_STAGES: readonly ShippingStatus[] = [
  "ORDER_PLACED",
  "PACKED",
  "IN_TRANSIT",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
];

const EXCEPTION_STAGES: readonly ShippingStatus[] = [
  "CANCELLED",
  "RTO",
  "RETURN_REQUESTED",
  "RETURNED",
];

function getActiveStageStyles(status: ShippingStatus): string {
  if (status === "CANCELLED") {
    return "bg-destructive text-white border-destructive";
  }
  if (status === "RTO" || status === "RETURN_REQUESTED") {
    return "bg-amber-600 text-white border-amber-600";
  }
  if (status === "RETURNED") {
    return "bg-blue-600 text-white border-blue-600";
  }
  return "bg-brand text-brand-foreground border-brand";
}

export default function AdminDashboardClient({
  adminEmail,
}: {
  adminEmail: string;
  adminSecret?: string;
}) {
  const [activeTab, setActiveTab] = useState<"orders" | "coupons">("orders");
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [awbInputs, setAwbInputs] = useState<Record<string, string>>({});
  const [searchQuery, setSearchQuery] = useState("");

  // Tracks staged unconfirmed status changes: { [orderId]: selectedStatus }
  const [stagedStatus, setStagedStatus] = useState<
    Record<string, ShippingStatus>
  >({});
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);

  // Tracks staged feedback email confirmation & in-flight request
  const [stagedFeedbackOrderId, setStagedFeedbackOrderId] = useState<
    string | null
  >(null);
  const [sendingFeedbackOrderId, setSendingFeedbackOrderId] = useState<
    string | null
  >(null);

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/orders");
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}: Failed to load orders`);
      }

      const data = await res.json();
      const fetchedOrders: AdminOrder[] = data.orders || [];
      setOrders(fetchedOrders);

      const initialAwbs: Record<string, string> = {};
      fetchedOrders.forEach((o) => {
        initialAwbs[o.orderId] = o.trackingNumber || "";
      });
      setAwbInputs(initialAwbs);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to load orders";
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let ignore = false;

    (async () => {
      try {
        const res = await fetch("/api/admin/orders");
        if (!res.ok) return;

        const data = await res.json();
        if (!ignore && data.orders) {
          setOrders(data.orders);
          const initialAwbs: Record<string, string> = {};
          data.orders.forEach((o: AdminOrder) => {
            initialAwbs[o.orderId] = o.trackingNumber || "";
          });
          setAwbInputs(initialAwbs);
        }
      } catch (err) {
        console.error("Failed to load initial orders:", err);
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    })();

    return () => {
      ignore = true;
    };
  }, []);

  const handleStageStatus = (
    orderId: string,
    targetStatus: ShippingStatus,
    currentStatus: ShippingStatus,
  ) => {
    if (targetStatus === currentStatus) {
      setStagedStatus((prev) => {
        const next = { ...prev };
        delete next[orderId];
        return next;
      });
      return;
    }

    setStagedStatus((prev) => ({
      ...prev,
      [orderId]: targetStatus,
    }));
  };

  const cancelStagedStatus = (orderId: string) => {
    setStagedStatus((prev) => {
      const next = { ...prev };
      delete next[orderId];
      return next;
    });
  };

  const commitStatusUpdate = async (
    orderId: string,
    status: ShippingStatus,
    customAwb?: string,
  ) => {
    setUpdatingOrderId(orderId);
    try {
      const trackingNumber =
        customAwb !== undefined
          ? customAwb.trim()
          : (awbInputs[orderId] || "").trim();

      const res = await fetch("/api/admin/orders", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId,
          shippingStatus: status,
          trackingNumber: trackingNumber || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update order");

      setOrders((prev) =>
        prev.map((o) =>
          o.orderId === orderId
            ? {
                ...o,
                shippingStatus: status,
                trackingNumber: trackingNumber || o.trackingNumber,
                deliveredAt: data.order?.deliveredAt ?? o.deliveredAt,
              }
            : o,
        ),
      );

      cancelStagedStatus(orderId);
      toast.success(
        `Order #${orderId} updated to ${status.replace(/_/g, " ")}`,
      );
    } catch (err) {
      const message = err instanceof Error ? err.message : "Update failed";
      toast.error(message);
    } finally {
      setUpdatingOrderId(null);
    }
  };

  const saveAwbOnly = async (
    orderId: string,
    currentStatus: ShippingStatus,
  ) => {
    const rawAwb = (awbInputs[orderId] || "").trim();
    if (!rawAwb) {
      toast.error("Please enter a valid tracking number / AWB first.");
      return;
    }
    await commitStatusUpdate(orderId, currentStatus, rawAwb);
  };

  const sendFeedbackEmail = async (orderId: string) => {
    setSendingFeedbackOrderId(orderId);
    try {
      const res = await fetch("/api/admin/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to send feedback email");
      }

      setOrders((prev) =>
        prev.map((o) =>
          o.orderId === orderId
            ? {
                ...o,
                feedbackEmailSentAt: data.feedbackEmailSentAt,
                feedbackEmailCount: data.feedbackEmailCount,
              }
            : o,
        ),
      );
      setStagedFeedbackOrderId((curr) => (curr === orderId ? null : curr));
      toast.success(`Feedback email sent for #${orderId}`);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to send feedback email";
      toast.error(message);
    } finally {
      setSendingFeedbackOrderId(null);
    }
  };

  const filteredOrders = orders.filter((o) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      o.orderId.toLowerCase().includes(q) ||
      o.customer?.fullName?.toLowerCase().includes(q) ||
      o.customer?.phone?.includes(q) ||
      o.trackingNumber?.toLowerCase().includes(q) ||
      o.couponCode?.toLowerCase().includes(q) ||
      o.shippingStatus.replace(/_/g, " ").toLowerCase().includes(q)
    );
  });

  const renderStageButton = (
    order: AdminOrder,
    status: ShippingStatus,
    isUpdating: boolean,
  ) => {
    const isCurrent = order.shippingStatus === status;
    const isStaged = stagedStatus[order.orderId] === status;

    let buttonStyles =
      "border-border hover:border-foreground bg-background text-muted-foreground";

    if (isCurrent) {
      buttonStyles = getActiveStageStyles(status);
    } else if (isStaged) {
      buttonStyles =
        "bg-amber-500/20 text-amber-400 border-amber-500/40 ring-1 ring-amber-500/50";
    }

    return (
      <button
        key={status}
        type="button"
        disabled={isUpdating}
        onClick={() =>
          handleStageStatus(order.orderId, status, order.shippingStatus)
        }
        className={`px-3 py-2 text-[10px] font-bold tracking-widest uppercase border transition-all cursor-pointer disabled:opacity-50 ${buttonStyles}`}
      >
        {status.replace(/_/g, " ")}
      </button>
    );
  };

  return (
    <div className="mx-auto max-w-[1400px] px-4 py-12 sm:px-6">
      <div className="flex flex-wrap justify-between items-center mb-6 border-b border-border pb-6 gap-4">
        <div>
          <h1 className="font-heading text-4xl sm:text-5xl uppercase tracking-tight">
            {activeTab === "orders" ? "Orders Fulfillment" : "Coupon Manager"}
          </h1>
          <p className="text-muted-foreground text-xs uppercase tracking-widest mt-1">
            Authenticated Administrator:{" "}
            <span className="text-foreground font-mono">{adminEmail}</span>
          </p>
        </div>

        {activeTab === "orders" && (
          <div className="flex items-center gap-3">
            <button
              onClick={fetchOrders}
              className="border border-border hover:border-brand px-4 py-2 text-xs font-bold uppercase tracking-widest flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <RefreshCw
                className={`size-3.5 ${loading ? "animate-spin" : ""}`}
              />
              Refresh
            </button>
            <span className="text-xs font-bold tracking-widest uppercase bg-muted px-4 py-2 border border-border">
              {orders.length} Orders
            </span>
          </div>
        )}
      </div>

      {/* Tab Switcher */}
      <div className="flex items-center gap-2 mb-6 border-b border-border">
        <button
          type="button"
          onClick={() => setActiveTab("orders")}
          className={`px-5 py-3 text-xs font-bold uppercase tracking-widest flex items-center gap-2 border-b-2 -mb-px transition-colors cursor-pointer ${
            activeTab === "orders"
              ? "border-brand text-foreground"
              : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
        >
          <Package className="size-3.5" />
          Orders ({orders.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("coupons")}
          className={`px-5 py-3 text-xs font-bold uppercase tracking-widest flex items-center gap-2 border-b-2 -mb-px transition-colors cursor-pointer ${
            activeTab === "coupons"
              ? "border-brand text-foreground"
              : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
        >
          <Tag className="size-3.5" />
          Coupons
        </button>
      </div>

      {activeTab === "coupons" ? (
        <AdminCouponsTab />
      ) : (
        <>
          {/* Filter / Search Bar */}
          <div className="mb-6 relative">
            <Search className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              placeholder="Filter by Order ID, Customer, Phone, AWB, Coupon, or Status (e.g. Return, RTO)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-3 border border-border bg-card text-sm outline-none focus:border-brand"
            />
          </div>

          <div className="divide-y divide-border border border-border bg-card">
            {loading ? (
              <div className="p-12 text-center text-muted-foreground text-xs uppercase tracking-widest animate-pulse">
                Loading order fulfillment data...
              </div>
            ) : filteredOrders.length === 0 ? (
              <div className="p-12 text-center text-muted-foreground text-xs uppercase tracking-widest">
                No matching orders found.
              </div>
            ) : (
              filteredOrders.map((o) => {
                const staged = stagedStatus[o.orderId];
                const isUpdating = updatingOrderId === o.orderId;
                const hasCustomerEmail = Boolean(o.customer?.email?.trim());
                const feedbackSent = Boolean(o.feedbackEmailSentAt);
                const isFeedbackStaged = stagedFeedbackOrderId === o.orderId;
                const isSendingFeedback = sendingFeedbackOrderId === o.orderId;
                const feedbackCount = o.feedbackEmailCount ?? 0;

                return (
                  <div
                    key={o.orderId}
                    className="p-6 flex flex-col xl:flex-row justify-between gap-6 hover:bg-muted/30 transition-colors"
                  >
                    <div className="space-y-2.5 max-w-xl">
                      <div className="flex flex-wrap items-center gap-3">
                        <span className="font-mono font-bold text-lg">
                          {o.orderId}
                        </span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 uppercase ${
                            o.paymentStatus === "PAID"
                              ? "bg-emerald-500/10 text-emerald-500 border border-emerald-500/20"
                              : "bg-brand/10 text-brand border border-brand/20"
                          }`}
                        >
                          {o.paymentStatus}
                        </span>
                        <span className="text-xs text-muted-foreground uppercase font-mono">
                          {new Date(o.createdAt).toLocaleString("en-IN", {
                            month: "short",
                            day: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      </div>

                      <p className="text-sm font-semibold">
                        {o.customer.fullName} · +91 {o.customer.phone} ·{" "}
                        <span className="text-muted-foreground font-normal">
                          {o.customer.email}
                        </span>
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {o.customer.address}, {o.customer.city},{" "}
                        {o.customer.state} — {o.customer.pincode}
                      </p>

                      <div className="pt-2 text-xs space-y-1">
                        {o.items.map((it, i) => (
                          <div key={i} className="text-muted-foreground">
                            <span className="font-bold text-foreground uppercase">
                              {it.name}
                            </span>{" "}
                            ({it.size}) × {it.qty}
                          </div>
                        ))}
                      </div>

                      <div className="pt-1 flex flex-wrap items-center gap-2">
                        <p className="text-sm font-bold text-brand font-mono">
                          Total: {formatINR(o.total)}
                        </p>
                        {o.couponCode && (
                          <span className="text-[10px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
                            {o.couponCode}
                            {o.discount ? ` (−${formatINR(o.discount)})` : ""}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* AWB Tracking, Feedback Email & Status Flow */}
                    <div className="flex flex-col justify-between gap-4 xl:w-[520px]">
                      <div className="border border-border p-3.5 bg-background">
                        <label className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground block mb-2">
                          Carrier Waybill (AWB / Tracking Number)
                        </label>
                        <div className="flex gap-2">
                          <input
                            type="text"
                            placeholder="Paste actual courier AWB..."
                            value={awbInputs[o.orderId] || ""}
                            onChange={(e) =>
                              setAwbInputs({
                                ...awbInputs,
                                [o.orderId]: e.target.value,
                              })
                            }
                            className="border border-border bg-card px-3 py-2 text-xs font-mono flex-1 outline-none focus:border-brand"
                          />
                          <button
                            onClick={() =>
                              saveAwbOnly(o.orderId, o.shippingStatus)
                            }
                            disabled={isUpdating}
                            className="bg-brand text-brand-foreground hover:bg-brand/90 px-3.5 py-2 text-[10px] font-bold uppercase tracking-widest transition-colors cursor-pointer disabled:opacity-50"
                          >
                            {isUpdating ? "Saving..." : "Save AWB"}
                          </button>
                        </div>

                        {o.trackingNumber ? (
                          <div className="mt-2.5 flex items-center gap-1.5 text-[11px] text-muted-foreground">
                            <Truck className="size-3.5 text-brand" />
                            <span>Tracking:</span>
                            <a
                              href={`https://www.delhivery.com/track/package/${o.trackingNumber}`}
                              target="_blank"
                              rel="noreferrer"
                              className="text-brand font-mono font-bold hover:underline inline-flex items-center gap-1"
                            >
                              {o.trackingNumber}
                              <ExternalLink className="size-3" />
                            </a>
                          </div>
                        ) : (
                          <p className="mt-2 text-[10px] uppercase tracking-wider text-muted-foreground font-mono">
                            No carrier AWB assigned yet.
                          </p>
                        )}
                      </div>

                      {/* Feedback Email Control (Manual per customer, anytime) */}
                      <div className="border border-border p-3.5 bg-background space-y-2.5">
                        <div className="flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <label
                              htmlFor={`feedback-switch-${o.orderId}`}
                              className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-foreground cursor-pointer select-none"
                            >
                              <Mail className="size-3.5 text-brand shrink-0" />
                              Feedback Email
                            </label>
                            <p className="text-[11px] text-muted-foreground mt-0.5 truncate">
                              {!hasCustomerEmail ? (
                                "No customer email on this order"
                              ) : o.feedbackEmailSentAt ? (
                                <>
                                  Sent{" "}
                                  {new Date(
                                    o.feedbackEmailSentAt,
                                  ).toLocaleString("en-IN", {
                                    day: "numeric",
                                    month: "short",
                                    hour: "2-digit",
                                    minute: "2-digit",
                                  })}
                                  {feedbackCount > 1
                                    ? ` (×${feedbackCount})`
                                    : ""}
                                </>
                              ) : o.deliveredAt ? (
                                <>
                                  Delivered{" "}
                                  {new Date(o.deliveredAt).toLocaleDateString(
                                    "en-IN",
                                    { day: "numeric", month: "short" },
                                  )}{" "}
                                  · Not sent yet
                                </>
                              ) : (
                                "Not sent yet"
                              )}
                            </p>
                          </div>

                          <div className="flex items-center gap-2.5 shrink-0">
                            {feedbackSent && hasCustomerEmail && (
                              <button
                                type="button"
                                disabled={isSendingFeedback}
                                onClick={() =>
                                  setStagedFeedbackOrderId(o.orderId)
                                }
                                className="border border-border hover:border-brand px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest cursor-pointer transition-colors disabled:opacity-50"
                              >
                                Resend
                              </button>
                            )}
                            <ToggleSquash
                              id={`feedback-switch-${o.orderId}`}
                              size="sm"
                              variant="brand"
                              checked={feedbackSent || isFeedbackStaged}
                              disabled={
                                feedbackSent ||
                                isSendingFeedback ||
                                !hasCustomerEmail
                              }
                              onCheckedChange={(checked) => {
                                if (feedbackSent || !hasCustomerEmail) return;
                                setStagedFeedbackOrderId(
                                  checked ? o.orderId : null,
                                );
                              }}
                            />
                          </div>
                        </div>

                        {isFeedbackStaged && (
                          <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 border border-amber-500/30 bg-amber-500/10 rounded-xs animate-in fade-in duration-150">
                            <span className="text-xs text-foreground">
                              {feedbackSent ? "Resend" : "Send"} feedback email
                              to{" "}
                              <strong className="font-mono">
                                {o.customer.email}
                              </strong>
                              ?
                              {o.shippingStatus !== "DELIVERED" && (
                                <span className="block text-[10px] uppercase tracking-wider text-amber-700 mt-0.5">
                                  Status is{" "}
                                  {o.shippingStatus.replace(/_/g, " ")} — not
                                  marked delivered yet
                                </span>
                              )}
                            </span>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => sendFeedbackEmail(o.orderId)}
                                disabled={isSendingFeedback}
                                className="bg-emerald-600 hover:bg-emerald-500 text-white px-3 py-1.5 text-xs font-bold uppercase tracking-wider flex items-center gap-1 cursor-pointer transition-colors disabled:opacity-50"
                              >
                                <Check className="size-3.5" />
                                {isSendingFeedback ? "Sending..." : "Send"}
                              </button>
                              <button
                                type="button"
                                onClick={() => setStagedFeedbackOrderId(null)}
                                disabled={isSendingFeedback}
                                className="border border-border hover:bg-muted text-muted-foreground hover:text-foreground px-2 py-1.5 text-xs font-bold cursor-pointer transition-colors disabled:opacity-50"
                              >
                                <X className="size-3.5" />
                              </button>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Status Selection & Confirmation Bar */}
                      <div className="space-y-2.5">
                        <div>
                          <span className="text-[9px] font-bold uppercase tracking-widest text-muted-foreground block mb-1.5">
                            Fulfillment Flow
                          </span>
                          <div className="flex flex-wrap items-center gap-1.5">
                            {FULFILLMENT_STAGES.map((status) =>
                              renderStageButton(o, status, isUpdating),
                            )}
                          </div>
                        </div>

                        <div>
                          <span className="text-[9px] font-bold uppercase tracking-widest text-muted-foreground block mb-1.5">
                            Cancellation & Returns
                          </span>
                          <div className="flex flex-wrap items-center gap-1.5">
                            {EXCEPTION_STAGES.map((status) =>
                              renderStageButton(o, status, isUpdating),
                            )}
                          </div>
                        </div>

                        {/* Appears ONLY when an unconfirmed status is selected */}
                        {staged && staged !== o.shippingStatus && (
                          <div className="flex items-center justify-between gap-2 p-2.5 border border-amber-500/30 bg-amber-500/10 rounded-xs animate-in fade-in duration-150">
                            <span className="text-xs text-amber-200">
                              Change to:{" "}
                              <strong>{staged.replace(/_/g, " ")}</strong>?
                            </span>
                            <div className="flex items-center gap-2">
                              <button
                                onClick={() =>
                                  commitStatusUpdate(o.orderId, staged)
                                }
                                disabled={isUpdating}
                                className="bg-emerald-600 hover:bg-emerald-500 text-white px-3 py-1.5 text-xs font-bold uppercase tracking-wider flex items-center gap-1 cursor-pointer transition-colors"
                              >
                                <Check className="size-3.5" />
                                {isUpdating ? "Saving..." : "Confirm"}
                              </button>
                              <button
                                onClick={() => cancelStagedStatus(o.orderId)}
                                disabled={isUpdating}
                                className="border border-border hover:bg-muted text-muted-foreground hover:text-foreground px-2 py-1.5 text-xs font-bold cursor-pointer transition-colors"
                              >
                                <X className="size-3.5" />
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </>
      )}
    </div>
  );
}
