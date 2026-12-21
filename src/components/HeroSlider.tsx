"use client";

import Link from "next/link";
import Image from "next/image";
import { PillButton } from "@/components/ui/PillButton";
import { useEffect, useState, useRef } from "react";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  type CarouselApi,
} from "@/components/ui/carousel";
import { useCarouselGestures } from "@/hooks/use-carousel-gestures";
import trialSet from "@/assets/Pack-of-3.webp";
import lumora from "@/assets/lumora-4.jpg";
import SA from "@/assets/secret-affair-box.jpg";

const slides = [
  {
    image: SA,
    eyebrow: "New Extrait",
    title: ["Secret", "Affair"],
    copy: "Charred oud, black leather, 12+ hour projection.",
    cta: "Shop the drop",
    href: "/parfums/secret-affair",
  },
  {
    image: lumora,
    eyebrow: "House Collection",
    title: ["SMELL", "LOUD"],
    copy: "Three signature scents. Zero quiet ones.",
    cta: "Browse parfums",
    href: "/parfums/lumora",
  },
  {
    image: trialSet,
    eyebrow: "Starter Kit",
    title: ["TRIAL", "SET"],
    copy: "Three 8ML vials at ₹399. Credited on your first full bottle.",
    cta: "Get the set",
    href: "/parfums/trial-set",
  },
] as const;

// Time a slide must stay completely idle before auto-advancing (4 seconds)
const AUTOPLAY_MS = 4000;
// Slide speed: LOWER = faster / shorter slide (Embla default is 25)
const SLIDE_DURATION = 16;

export function HeroSlider() {
  const [api, setApi] = useState<CarouselApi>();
  const [index, setIndex] = useState(0);
  const resetTimerRef = useRef<() => void>(() => {});

  // Short swipes + two-finger trackpad swipes change slides
  useCarouselGestures(api);

  // Sync active dot + run a strict idle-only autoplay timer
  useEffect(() => {
    if (!api) return;

    let timerId: ReturnType<typeof setTimeout> | null = null;
    let isPointerDown = false;

    const clearTimer = () => {
      if (timerId !== null) {
        clearTimeout(timerId);
        timerId = null;
      }
    };

    const startTimer = () => {
      clearTimer();
      if (isPointerDown || document.hidden) return;
      timerId = setTimeout(() => {
        if (!isPointerDown && !document.hidden) {
          api.scrollNext();
        }
      }, AUTOPLAY_MS);
    };

    resetTimerRef.current = startTimer;

    const sync = () => setIndex(api.selectedScrollSnap());

    const onPointerDown = () => {
      isPointerDown = true;
      clearTimer();
    };

    const onPointerUp = () => {
      isPointerDown = false;
      startTimer();
    };

    const onSelect = () => {
      sync();
      clearTimer();
    };

    const onSettle = () => {
      startTimer();
    };

    const onReInit = () => {
      sync();
      startTimer();
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        clearTimer();
      } else {
        startTimer();
      }
    };

    // Reset timer on horizontal mouse-wheel / two-finger trackpad swipes too
    const rootNode = api.rootNode();
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY) && Math.abs(e.deltaX) > 4) {
        startTimer();
      }
    };

    sync();
    startTimer();

    api.on("select", onSelect);
    api.on("settle", onSettle);
    api.on("pointerDown", onPointerDown);
    api.on("pointerUp", onPointerUp);
    api.on("reInit", onReInit);
    rootNode.addEventListener("wheel", onWheel, { passive: true });
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      clearTimer();
      resetTimerRef.current = () => {};
      api.off("select", onSelect);
      api.off("settle", onSettle);
      api.off("pointerDown", onPointerDown);
      api.off("pointerUp", onPointerUp);
      api.off("reInit", onReInit);
      rootNode.removeEventListener("wheel", onWheel);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [api]);

  const handleDotClick = (targetIndex: number) => {
    resetTimerRef.current();
    api?.scrollTo(targetIndex);
  };

  return (
    <section className="bg-ink group relative w-full overflow-hidden">
      <Carousel
        setApi={setApi}
        opts={{
          loop: true,
          align: "start",
          duration: SLIDE_DURATION,
          skipSnaps: false,
        }}
        className="cursor-grab select-none active:cursor-grabbing [&>div]:overscroll-x-contain"
        aria-label="Featured products"
      >
        {/* ml-0 / pl-0 remove shadcn's default gutter; items-stretch keeps all slides equal height */}
        <CarouselContent className="touch-pan-y touch-pinch-zoom ml-0 items-stretch">
          {slides.map((s, i) => {
            // Only the first slide is the page's <h1>; the rest are <h2>
            const Heading = i === 0 ? "h1" : "h2";

            return (
              <CarouselItem
                key={s.href}
                className="relative flex flex-col pl-0"
                aria-label={`Slide ${i + 1} of ${slides.length}`}
              >
                {/* Background image + dark gradient */}
                <Image
                  src={s.image}
                  alt={`${s.title[0]} ${s.title[1]}`}
                  fill
                  priority={i === 0}
                  sizes="100vw"
                  draggable={false}
                  className="object-cover object-center"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/50 to-transparent" />

                {/* Invisible overlay: the whole slide stays clickable.
                    Embla cancels the click automatically after a drag. */}
                <Link
                  href={s.href}
                  draggable={false}
                  className="absolute inset-0 z-[15] cursor-pointer"
                  aria-label={`Navigate to ${s.title[0]} ${s.title[1]}`}
                />

                {/* Content: min-h grows with content so text can never clip at the top;
                    md+ is taller to absorb the space from the removed value badges bar */}
                <div className="pointer-events-none relative z-20 mx-auto flex min-h-[clamp(440px,74svh,760px)] w-full max-w-[1400px] flex-auto flex-col justify-end px-4 pt-10 pb-16 sm:px-6 sm:pt-14 sm:pb-20 md:min-h-[clamp(500px,81svh,820px)]">
                  <span className="bg-brand text-brand-foreground mb-3 w-fit px-3 py-1 text-[11px] font-bold tracking-[0.3em] uppercase sm:mb-4">
                    {s.eyebrow}
                  </span>
                  <Heading
                    className="text-background font-heading leading-[0.88] tracking-tight"
                    style={{
                      fontSize: "clamp(3.25rem, min(16vw, 16svh), 9.5rem)",
                    }}
                  >
                    {s.title[0]}
                    <br />
                    <span className="text-brand">{s.title[1]}</span>
                  </Heading>
                  <p className="text-background/80 mt-3 max-w-md text-sm tracking-wide sm:mt-4 sm:text-base">
                    {s.copy}
                  </p>

                  <div className="pointer-events-auto mt-5 flex flex-wrap items-center gap-6 sm:mt-6">
                    <PillButton
                      href={s.href}
                      draggable={false}
                      variant="brand"
                      size="lg"
                      className="group-hover:-translate-y-0.5 group-hover:bg-brand/90"
                    >
                      {s.cta}
                    </PillButton>
                  </div>
                </div>
              </CarouselItem>
            );
          })}
        </CarouselContent>
      </Carousel>

      {/* Pagination lines: fixed above the slides, always in the same spot.
          The wrapper ignores pointer events so swipes can start anywhere. */}
      <div className="pointer-events-none absolute inset-x-0 bottom-4 z-30 sm:bottom-5">
        <div className="mx-auto w-full max-w-[1400px] px-4 sm:px-6">
          <div
            className="pointer-events-auto flex w-fit items-center gap-1"
            role="tablist"
            aria-label="Hero slider pagination"
          >
            {slides.map((s, i) => (
              <button
                key={s.href}
                type="button"
                role="tab"
                aria-selected={i === index}
                aria-label={`Go to slide ${i + 1}`}
                onClick={() => handleDotClick(i)}
                className="group/btn flex h-8 cursor-pointer items-center px-1"
              >
                <span
                  className={`h-[3px] rounded-full transition-all duration-300 ${
                    i === index
                      ? "bg-brand w-10"
                      : "w-5 bg-white/40 group-hover/btn:bg-white/70"
                  }`}
                />
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
