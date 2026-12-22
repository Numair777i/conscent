"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import type { StaticImageData } from "next/image";
import { PriceBlock } from "@/components/PriceBlock";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  type CarouselApi,
} from "@/components/ui/carousel";
import { useCarouselGestures } from "@/hooks/use-carousel-gestures";
import { FREE_SHIPPING_THRESHOLD } from "@/lib/shipping";
import { trackMetaEvent } from "@/lib/meta-pixel";
import {
  Minus,
  Plus,
  ShoppingBag,
  ShieldCheck,
  Truck,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import { formatINR } from "@/lib/utils";
import { useCart } from "@/lib/store/cart";
import type { Product } from "@/types";
import { ProductBadge } from "@/components/ProductBadge";
import { PillButton } from "@/components/ui/PillButton";

type ProductVariant = Product["variants"][number];

// Slide speed: LOWER = faster / shorter slide (Embla default is 25)
const SLIDE_DURATION = 16;

interface ProductDetailClientProps {
  product: Product;
}

export function ProductDetailClient({ product }: ProductDetailClientProps) {
  // Default to 50 ML to match ProductCard; fall back to first variant (e.g. Trial Set)
  const defaultVariant =
    product.variants.find((v) => /\b50\s*ml\b/i.test(v.size)) ??
    product.variants[0];

  const [selectedVariant, setSelectedVariant] =
    useState<ProductVariant>(defaultVariant);

  // Gallery follows the selected size: that size's photos first,
  // then the product's photos, then the single cover image
  const galleryImages: (string | StaticImageData)[] =
    selectedVariant.images && selectedVariant.images.length > 0
      ? selectedVariant.images
      : product.images && product.images.length > 0
        ? product.images
        : [product.image];

  const hasMultiple = galleryImages.length > 1;

  // Gallery carousel: its API lets dots + thumbnails control the slider
  const [galleryApi, setGalleryApi] = useState<CarouselApi>();
  const [activeIndex, setActiveIndex] = useState(0);

  // Short swipes + two-finger trackpad swipes change photos
  useCarouselGestures(galleryApi);

  // Keep dots + thumbnails in sync with whichever photo is showing
  useEffect(() => {
    if (!galleryApi) return;

    const sync = () => setActiveIndex(galleryApi.selectedScrollSnap());
    sync();
    galleryApi.on("select", sync);
    galleryApi.on("reInit", sync);

    return () => {
      galleryApi.off("select", sync);
      galleryApi.off("reInit", sync);
    };
  }, [galleryApi]);

  const [quantity, setQuantity] = useState(1);
  const addItem = useCart((s) => s.addItem);
  const openCart = useCart((s) => s.open);

  // Fire Meta Pixel ViewContent when the product page loads or variant changes
  useEffect(() => {
    trackMetaEvent("ViewContent", {
      content_name: product.name,
      content_ids: [product.id],
      content_type: "product",
      value: selectedVariant.price,
      currency: "INR",
    });
  }, [product.id, product.name, selectedVariant.price]);

  const handleAddToCart = () => {
    addItem(product, selectedVariant, quantity, true);
    trackMetaEvent("AddToCart", {
      content_name: product.name,
      content_ids: [product.id],
      content_type: "product",
      value: selectedVariant.price * quantity,
      currency: "INR",
    });
    toast.success(`${product.name} (${selectedVariant.size}) added to bag`, {
      action: {
        label: "View Bag",
        onClick: () => openCart(),
      },
    });
  };

  return (
    <div className="mx-auto w-full max-w-[1400px] px-4 py-8 sm:px-6 sm:py-12">
      {/* Breadcrumbs */}
      <nav
        aria-label="Breadcrumb"
        className="mb-6 flex items-center gap-2 text-xs font-semibold tracking-[0.2em] uppercase text-muted-foreground"
      >
        <Link
          href="/parfums"
          className="hover:text-foreground transition-colors"
        >
          Parfums
        </Link>
        <span>/</span>
        <span className="text-foreground">{product.name}</span>
      </nav>

      <div className="grid gap-12 lg:grid-cols-2 lg:gap-16">
        {/* Gallery Section */}
        <div className="flex flex-col gap-4">
          {/* Main stage: rounded card container */}
          <div className="border border-border bg-card relative aspect-4/5 w-full overflow-hidden rounded-[24px]">
            {hasMultiple ? (
              <Carousel
                key={selectedVariant.id} // fresh slider (back at photo 1) for each size
                setApi={setGalleryApi}
                opts={{
                  loop: false,
                  align: "start",
                  duration: SLIDE_DURATION,
                  skipSnaps: false, // one swipe = one photo
                }}
                className="h-full cursor-grab select-none active:cursor-grabbing [&>div]:h-full [&>div]:overscroll-x-contain"
                aria-label={`${product.name} photos`}
              >
                {/* ml-0 / pl-0 remove shadcn's default gutter between slides */}
                <CarouselContent className="touch-pan-y touch-pinch-zoom ml-0 h-full">
                  {galleryImages.map((imgSrc, idx) => (
                    <CarouselItem
                      key={idx}
                      className="relative h-full pl-0"
                      aria-label={`Photo ${idx + 1} of ${galleryImages.length}`}
                    >
                      <Image
                        src={imgSrc}
                        alt={`${product.name} ${selectedVariant.size} photo ${idx + 1}`}
                        fill
                        priority={idx === 0}
                        sizes="(max-width: 1024px) 100vw, 50vw"
                        draggable={false}
                        className="object-cover"
                      />
                    </CarouselItem>
                  ))}
                </CarouselContent>
              </Carousel>
            ) : (
              <Image
                src={galleryImages[0]}
                alt={`${product.name} ${selectedVariant.size}`}
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover"
              />
            )}
          </div>

          {/* Pagination dots (only when there is more than one photo) */}
          {hasMultiple && (
            <div
              className="flex items-center justify-center gap-1"
              role="tablist"
              aria-label="Product photo pagination"
            >
              {galleryImages.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  role="tab"
                  aria-selected={idx === activeIndex}
                  aria-label={`Go to photo ${idx + 1}`}
                  onClick={() => galleryApi?.scrollTo(idx)}
                  className="group flex h-6 cursor-pointer items-center px-1"
                >
                  <span
                    className={`h-1.5 rounded-full transition-all duration-300 ${
                      idx === activeIndex
                        ? "bg-foreground w-5"
                        : "bg-foreground/25 group-hover:bg-foreground/50 w-1.5"
                    }`}
                  />
                </button>
              ))}
            </div>
          )}

          {/* Thumbnails: desktop only (phones use swipe + dots) */}
          {hasMultiple && (
            <div className="scrollbar-none hidden items-center gap-3 overflow-x-auto pb-1 sm:flex">
              {galleryImages.map((imgSrc, idx) => {
                const isSelected = idx === activeIndex;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => galleryApi?.scrollTo(idx)}
                    aria-label={`View photo ${idx + 1}`}
                    className={`relative aspect-square w-20 shrink-0 cursor-pointer overflow-hidden rounded-[14px] border bg-card transition-all ${
                      isSelected
                        ? "border-brand ring-1 ring-brand"
                        : "border-border opacity-60 hover:border-foreground/50 hover:opacity-100"
                    }`}
                  >
                    <Image
                      src={imgSrc}
                      alt={`${product.name} thumbnail ${idx + 1}`}
                      fill
                      sizes="80px"
                      className="object-cover"
                    />
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Product Details Section */}
        <div className="flex flex-col justify-center">
          {/* Status Badge Pill (Above Title) */}
          {product.badge && (
            <div className="mb-3">
              <ProductBadge badge={product.badge} />
            </div>
          )}

          <span className="text-xs font-bold tracking-[0.25em] uppercase text-brand">
            {product.family} · {product.intensity} INTENSITY
          </span>
          <h1 className="font-heading mt-2 text-5xl sm:text-6xl lg:text-7xl tracking-tight uppercase">
            {product.name}
          </h1>
          <p className="mt-2 text-lg sm:text-xl font-medium text-muted-foreground">
            {product.tagline}
          </p>

          <p className="mt-6 leading-relaxed text-foreground/80 text-sm sm:text-base">
            {product.description}
          </p>

          {/* Value Propositions Grid */}
          <div className="border-border bg-muted/40 mt-8 grid grid-cols-3 divide-x divide-border rounded-[20px] border p-4 text-center">
            <div className="flex flex-col items-center">
              <Zap className="size-4 text-brand mb-1" />
              <p className="text-muted-foreground text-[10px] font-bold tracking-widest uppercase">
                Concentration
              </p>
              <p className="text-foreground mt-0.5 text-xs font-bold uppercase sm:text-sm">
                25–30% Extrait
              </p>
            </div>
            <div className="flex flex-col items-center">
              <ShieldCheck className="size-4 text-brand mb-1" />
              <p className="text-muted-foreground text-[10px] font-bold tracking-widest uppercase">
                Longevity
              </p>
              <p className="text-foreground mt-0.5 text-xs font-bold uppercase sm:text-sm">
                10–12+ Hours
              </p>
            </div>
            <div className="flex flex-col items-center">
              <Truck className="size-4 text-brand mb-1" />
              <p className="text-muted-foreground text-[10px] font-bold tracking-widest uppercase">
                Shipping
              </p>
              <p className="text-foreground mt-0.5 text-xs font-bold uppercase sm:text-sm">
                Surface Express
              </p>
            </div>
          </div>

          {/* Size / Variant Picker */}
          <div className="mt-8">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold tracking-[0.2em] uppercase">
                Select Size
              </span>
              <span className="text-xs text-muted-foreground uppercase tracking-wider">
                Current: <strong>{selectedVariant.size}</strong>
              </span>
            </div>
            <div className="mt-3 flex flex-wrap gap-3">
              {product.variants.map((v) => {
                const isSelected = selectedVariant.id === v.id;
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setSelectedVariant(v)}
                    className={`rounded-full border px-5 py-2.5 text-xs font-bold tracking-[0.18em] uppercase transition-all duration-200 cursor-pointer active:scale-[0.96] ${
                      isSelected
                        ? "border-white/15 bg-brand text-brand-foreground shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_6px_18px_-6px_rgba(181,18,27,0.45)]"
                        : "border-border bg-card hover:border-foreground/50 text-foreground"
                    }`}
                  >
                    {v.size} — {formatINR(v.price)}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Price & Quantity Controls */}
          <div className="mt-8 flex flex-col gap-4 border-t border-border pt-6">
            <div>
              <PriceBlock
                price={selectedVariant.price * quantity}
                compareAtPrice={
                  selectedVariant.compareAt
                    ? selectedVariant.compareAt * quantity
                    : undefined
                }
                size="detail"
              />
              <p className="text-muted-foreground mt-1 text-[11px] uppercase tracking-wider">
                {selectedVariant.price * quantity >= FREE_SHIPPING_THRESHOLD
                  ? "✓ Free Express Shipping Qualified"
                  : "Taxes included. Standard shipping at checkout."}
              </p>
            </div>

            {/* Qty Selector Pill (own row so mobile price changes never shift it) */}
            <div className="flex items-center gap-3">
              <span className="text-[11px] font-bold tracking-[0.2em] uppercase text-muted-foreground">
                Qty
              </span>
              <div className="border border-border flex w-fit items-center rounded-full bg-card p-1 shadow-xs">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="flex size-8 items-center justify-center rounded-full hover:bg-muted cursor-pointer transition-colors active:scale-90"
                >
                  <Minus className="size-3.5" />
                </button>
                <span className="w-9 text-center text-sm font-bold font-mono tabular-nums">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => q + 1)}
                  aria-label="Increase quantity"
                  className="flex size-8 items-center justify-center rounded-full hover:bg-muted cursor-pointer transition-colors active:scale-90"
                >
                  <Plus className="size-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* Add to Bag Pill CTA */}
          <PillButton
            onClick={handleAddToCart}
            variant="brand"
            size="lg"
            fullWidth
            leftIcon={<ShoppingBag className="size-4" />}
            className="mt-6"
          >
            Add to Bag
          </PillButton>

          {/* Olfactory Notes Breakdown */}
          {product.notes && product.notes.length > 0 && (
            <div className="border-border mt-10 border-t pt-8">
              <h3 className="font-heading text-2xl tracking-wide uppercase">
                Olfactory Composition
              </h3>
              <div className="mt-5 grid grid-cols-3 gap-4">
                <div>
                  <h4 className="text-[11px] font-bold tracking-[0.2em] uppercase text-muted-foreground">
                    Top
                  </h4>
                  <ul className="mt-2 text-xs sm:text-sm space-y-1 font-medium">
                    {product.notes
                      .filter((n) => n.layer === "top")
                      .map((n, idx) => (
                        <li key={`top-${n.name}-${idx}`}>{n.name}</li>
                      ))}
                  </ul>
                </div>
                <div>
                  <h4 className="text-[11px] font-bold tracking-[0.2em] uppercase text-muted-foreground">
                    Heart
                  </h4>
                  <ul className="mt-2 text-xs sm:text-sm space-y-1 font-medium">
                    {product.notes
                      .filter((n) => n.layer === "heart")
                      .map((n, idx) => (
                        <li key={`heart-${n.name}-${idx}`}>{n.name}</li>
                      ))}
                  </ul>
                </div>
                <div>
                  <h4 className="text-[11px] font-bold tracking-[0.2em] uppercase text-muted-foreground">
                    Base
                  </h4>
                  <ul className="mt-2 text-xs sm:text-sm space-y-1 font-medium">
                    {product.notes
                      .filter((n) => n.layer === "base")
                      .map((n, idx) => (
                        <li key={`base-${n.name}-${idx}`}>{n.name}</li>
                      ))}
                  </ul>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}