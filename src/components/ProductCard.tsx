"use client";

import Link from "next/link";
import Image from "next/image";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { useCart } from "@/lib/store/cart";
import { trackMetaEvent } from "@/lib/meta-pixel";
import type { Product } from "@/types";
import { PriceBlock } from "@/components/PriceBlock";
import { PillButton } from "@/components/ui/PillButton";

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const addItem = useCart((s) => s.addItem);

  const displayVariant =
    product.variants.find((v) => /\b50\s*ml\b/i.test(v.size)) ??
    product.variants.reduce((prev, curr) =>
      curr.price < prev.price ? curr : prev,
    ) ??
    product.variants[0];

  return (
    <div className="group border-border bg-card relative flex flex-col overflow-hidden rounded-[24px] border transition-colors hover:border-foreground/30">
      {/* Badge */}
      {product.badge && (
        <span className="bg-brand text-brand-foreground absolute top-3 left-3 z-10 rounded-full px-3 py-1 text-[10px] font-bold tracking-[0.2em] uppercase shadow-xs">
          {product.badge}
        </span>
      )}

      {/* Image Container with Next.js Optimization */}
      <Link
        href={`/parfums/${product.slug}`}
        className="bg-muted relative block aspect-5/6 w-full overflow-hidden rounded-b-[18px]"
      >
        <Image
          src={product.image}
          alt={product.name}
          fill
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
          className="object-cover transition-transform duration-500 ease-out group-hover:scale-105"
        />
      </Link>

      {/* Details */}
      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <p className="text-muted-foreground text-[10px] font-semibold tracking-[0.25em] uppercase">
          {product.family}
        </p>

        <Link
          href={`/parfums/${product.slug}`}
          className="group-hover:text-brand transition-colors"
        >
          <h3 className="font-heading mt-1 text-xl sm:text-2xl font-bold tracking-tight">
            {product.name}
          </h3>
        </Link>

        <p className="text-muted-foreground mt-1 line-clamp-1 text-xs sm:text-sm">
          {product.tagline}
        </p>

        {/* Pricing & Quick Add */}
        <div className="mt-5 flex items-end justify-between gap-3">
          <div className="min-w-0">
            <p className="text-muted-foreground text-[10px] font-semibold tracking-[0.2em] uppercase">
              {displayVariant.size}
            </p>
            <PriceBlock
              price={displayVariant.price}
              compareAtPrice={displayVariant.compareAt}
              size="card"
            />
          </div>

          <PillButton
            variant="ink"
            size="icon"
            onClick={() => {
              addItem(product, displayVariant, 1, true);
              trackMetaEvent("AddToCart", {
                content_name: product.name,
                content_ids: [product.id],
                content_type: "product",
                value: displayVariant.price,
                currency: "INR",
              });
              toast.success(
                `${product.name} (${displayVariant.size}) added to bag`,
              );
            }}
            aria-label={`Add ${product.name} (${displayVariant.size}) to bag`}
            className="hover:bg-brand hover:border-white/25 hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.3),0_12px_28px_-6px_rgba(181,18,27,0.42)]"
          >
            <Plus className="size-5" />
          </PillButton>
        </div>
      </div>
    </div>
  );
}
