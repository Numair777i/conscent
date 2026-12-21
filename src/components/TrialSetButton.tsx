"use client";

import { toast } from "sonner";
import { useCart } from "@/lib/store/cart";
import type { Product } from "@/types";
import { PillButton } from "@/components/ui/PillButton";

export function TrialSetButton({ product }: { product: Product }) {
  const addItem = useCart((s) => s.addItem);
  const variant = product.variants[0];

  const handleAdd = () => {
    if (!variant) return;
    addItem(product, variant, 1, true);
    toast.success("Trial Set / 06 added to your bag");
  };

  return (
    <PillButton onClick={handleAdd} variant="brand" size="lg">
      Add to bag
    </PillButton>
  );
}
