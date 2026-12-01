"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Plus, Trash2, Tag } from "lucide-react";
import { formatINR } from "@/lib/utils";

interface AdminCoupon {
  _id: string;
  code: string;
  type: "PERCENTAGE" | "FIXED";
  value: number;
  maxDiscount?: number | null;
  minOrderAmount: number;
  maxUses?: number | null;
  usedCount: number;
  onePerUser: boolean;
  expiresAt?: string | null;
  isActive: boolean;
}

export default function AdminCouponsTab() {
  const [coupons, setCoupons] = useState<AdminCoupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);

  const [form, setForm] = useState({
    code: "",
    type: "PERCENTAGE" as "PERCENTAGE" | "FIXED",
    value: "10",
    maxDiscount: "",
    minOrderAmount: "0",
    maxUses: "",
    expiresAt: "",
    onePerUser: false,
  });

  useEffect(() => {
    let ignore = false;

    (async () => {
      try {
        const res = await fetch("/api/admin/coupons");
        const data = await res.json();
        if (!ignore && res.ok) {
          setCoupons(data.coupons || []);
        }
      } catch (err) {
        console.error("Failed to load coupons:", err);
      } finally {
        if (!ignore) setLoading(false);
      }
    })();

    return () => {
      ignore = true;
    };
  }, []);

  const handleCreate = async (e: React.SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    setCreating(true);
    try {
      const res = await fetch("/api/admin/coupons", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: form.code,
          type: form.type,
          value: Number(form.value),
          maxDiscount: form.maxDiscount ? Number(form.maxDiscount) : null,
          minOrderAmount: Number(form.minOrderAmount || 0),
          maxUses: form.maxUses ? Number(form.maxUses) : null,
          expiresAt: form.expiresAt || null,
          onePerUser: form.onePerUser,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to create coupon");

      setCoupons((prev) => [data.coupon, ...prev]);
      setForm({
        code: "",
        type: "PERCENTAGE",
        value: "10",
        maxDiscount: "",
        minOrderAmount: "0",
        maxUses: "",
        expiresAt: "",
        onePerUser: false,
      });
      toast.success(`Coupon ${data.coupon.code} created`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Create failed");
    } finally {
      setCreating(false);
    }
  };

  const toggleActive = async (c: AdminCoupon) => {
    const res = await fetch("/api/admin/coupons", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: c._id, isActive: !c.isActive }),
    });
    if (res.ok) {
      setCoupons((prev) =>
        prev.map((item) =>
          item._id === c._id ? { ...item, isActive: !item.isActive } : item,
        ),
      );
      toast.success(`${c.code} ${!c.isActive ? "enabled" : "paused"}`);
    }
  };

  const deleteCoupon = async (c: AdminCoupon) => {
    if (!confirm(`Delete coupon ${c.code}?`)) return;
    const res = await fetch(`/api/admin/coupons?id=${c._id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setCoupons((prev) => prev.filter((item) => item._id !== c._id));
      toast.success(`Deleted ${c.code}`);
    }
  };

  return (
    <div className="space-y-8">
      {/* Create Form */}
      <form
        onSubmit={handleCreate}
        className="border border-border bg-card p-6 space-y-4"
      >
        <h2 className="font-heading text-2xl uppercase tracking-wide flex items-center gap-2">
          <Tag className="size-5 text-brand" /> Create Coupon
        </h2>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground block mb-1">
              Code *
            </label>
            <input
              required
              value={form.code}
              onChange={(e) =>
                setForm({ ...form, code: e.target.value.toUpperCase() })
              }
              placeholder="CONSCENT10"
              className="w-full border border-border bg-background px-3 py-2 text-xs font-mono uppercase outline-none focus:border-brand"
            />
          </div>

          <div>
            <label className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground block mb-1">
              Type *
            </label>
            <select
              value={form.type}
              onChange={(e) =>
                setForm({
                  ...form,
                  type: e.target.value as "PERCENTAGE" | "FIXED",
                })
              }
              className="w-full border border-border bg-background px-3 py-2 text-xs outline-none focus:border-brand"
            >
              <option value="PERCENTAGE">Percentage (%)</option>
              <option value="FIXED">Flat Amount (₹)</option>
            </select>
          </div>

          <div>
            <label className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground block mb-1">
              Value ({form.type === "PERCENTAGE" ? "%" : "₹"}) *
            </label>
            <input
              required
              type="number"
              min={1}
              max={form.type === "PERCENTAGE" ? 95 : undefined}
              value={form.value}
              onChange={(e) => setForm({ ...form, value: e.target.value })}
              className="w-full border border-border bg-background px-3 py-2 text-xs font-mono outline-none focus:border-brand"
            />
          </div>

          <div>
            <label className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground block mb-1">
              Min Order (₹)
            </label>
            <input
              type="number"
              min={0}
              value={form.minOrderAmount}
              onChange={(e) =>
                setForm({ ...form, minOrderAmount: e.target.value })
              }
              className="w-full border border-border bg-background px-3 py-2 text-xs font-mono outline-none focus:border-brand"
            />
          </div>

          {form.type === "PERCENTAGE" && (
            <div>
              <label className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground block mb-1">
                Max Discount Cap (₹)
              </label>
              <input
                type="number"
                min={1}
                placeholder="Optional"
                value={form.maxDiscount}
                onChange={(e) =>
                  setForm({ ...form, maxDiscount: e.target.value })
                }
                className="w-full border border-border bg-background px-3 py-2 text-xs font-mono outline-none focus:border-brand"
              />
            </div>
          )}

          <div>
            <label className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground block mb-1">
              Max Total Uses
            </label>
            <input
              type="number"
              min={1}
              placeholder="Unlimited"
              value={form.maxUses}
              onChange={(e) => setForm({ ...form, maxUses: e.target.value })}
              className="w-full border border-border bg-background px-3 py-2 text-xs font-mono outline-none focus:border-brand"
            />
          </div>

          <div>
            <label className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground block mb-1">
              Expiry Date
            </label>
            <input
              type="date"
              value={form.expiresAt}
              onChange={(e) => setForm({ ...form, expiresAt: e.target.value })}
              className="w-full border border-border bg-background px-3 py-2 text-xs font-mono outline-none focus:border-brand"
            />
          </div>

          <label className="flex items-center gap-2 text-xs cursor-pointer pt-5">
            <input
              type="checkbox"
              checked={form.onePerUser}
              onChange={(e) =>
                setForm({ ...form, onePerUser: e.target.checked })
              }
              className="size-4 accent-brand"
            />
            <span className="uppercase tracking-wider text-muted-foreground">
              1 use per customer
            </span>
          </label>
        </div>

        <button
          type="submit"
          disabled={creating}
          className="bg-brand text-brand-foreground hover:bg-brand/90 px-5 py-2.5 text-xs font-bold uppercase tracking-widest inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
        >
          <Plus className="size-3.5" />
          {creating ? "Creating..." : "Create Coupon"}
        </button>
      </form>

      {/* Existing Coupons List */}
      <div className="border border-border bg-card divide-y divide-border">
        {loading ? (
          <div className="p-8 text-center text-xs uppercase tracking-widest text-muted-foreground">
            Loading coupons...
          </div>
        ) : coupons.length === 0 ? (
          <div className="p-8 text-center text-xs uppercase tracking-widest text-muted-foreground">
            No coupons created yet.
          </div>
        ) : (
          coupons.map((c) => (
            <div
              key={c._id}
              className="p-5 flex flex-wrap items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2.5">
                  <span className="font-mono font-bold text-base tracking-wider">
                    {c.code}
                  </span>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 uppercase border ${
                      c.isActive
                        ? "bg-emerald-500/10 text-emerald-500 border-emerald-500/20"
                        : "bg-muted text-muted-foreground border-border"
                    }`}
                  >
                    {c.isActive ? "ACTIVE" : "PAUSED"}
                  </span>
                  {c.onePerUser && (
                    <span className="text-[10px] uppercase tracking-wider px-2 py-0.5 border border-border text-muted-foreground">
                      1/User
                    </span>
                  )}
                </div>
                <p className="text-xs text-muted-foreground">
                  {c.type === "PERCENTAGE"
                    ? `${c.value}% OFF${c.maxDiscount ? ` (cap ${formatINR(c.maxDiscount)})` : ""}`
                    : `${formatINR(c.value)} OFF`}
                  {c.minOrderAmount > 0 &&
                    ` · Min ${formatINR(c.minOrderAmount)}`}
                  {" · "}Used {c.usedCount}
                  {c.maxUses ? ` / ${c.maxUses}` : ""}
                  {c.expiresAt &&
                    ` · Expires ${new Date(c.expiresAt).toLocaleDateString("en-IN")}`}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => toggleActive(c)}
                  className="border border-border hover:border-brand px-3 py-1.5 text-[10px] font-bold uppercase tracking-widest cursor-pointer"
                >
                  {c.isActive ? "Pause" : "Enable"}
                </button>
                <button
                  onClick={() => deleteCoupon(c)}
                  className="border border-border hover:border-red-500 hover:text-red-500 p-1.5 cursor-pointer"
                  aria-label="Delete coupon"
                >
                  <Trash2 className="size-3.5" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
