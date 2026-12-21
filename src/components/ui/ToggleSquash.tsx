"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "framer-motion";
import { cn } from "@/lib/utils";

const SIZES = {
  sm: { trackW: 44, trackH: 24, pad: 3, knob: 18, pressStretch: 5 },
  md: { trackW: 54, trackH: 30, pad: 3, knob: 24, pressStretch: 6.5 },
  lg: { trackW: 66, trackH: 36, pad: 4, knob: 28, pressStretch: 8 },
} as const;

const VARIANTS = {
  brand: {
    on: "bg-brand",
    off: "bg-foreground/15",
    ring: "focus-visible:ring-brand",
  },
  ink: {
    on: "bg-ink",
    off: "bg-foreground/15",
    ring: "focus-visible:ring-ink",
  },
} as const;

// Dual-edge spring tuning:
// Leading edge moves ahead, trailing edge glides smoothly behind (no setTimeout kink)
const LEAD_SPRING = {
  type: "spring",
  stiffness: 380,
  damping: 26,
  mass: 0.68,
} as const;

const TRAIL_SPRING = {
  type: "spring",
  stiffness: 85,
  damping: 16,
  mass: 1.0,
} as const;

const PRESS_SPRING = {
  type: "spring",
  stiffness: 320,
  damping: 24,
  mass: 0.72,
} as const;

const KNOB_SHADOW =
  "drop-shadow(0 1.5px 2.5px rgba(0,0,0,0.2)) drop-shadow(0 0.5px 1px rgba(0,0,0,0.08))";

export interface ToggleSquashProps {
  /** Controlled state */
  checked?: boolean;
  /** Initial state when uncontrolled */
  defaultChecked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  disabled?: boolean;
  size?: keyof typeof SIZES;
  variant?: keyof typeof VARIANTS;
  id?: string;
  name?: string;
  value?: string;
  "aria-label"?: string;
  "aria-labelledby"?: string;
  className?: string;
}

export function ToggleSquash({
  checked,
  defaultChecked = false,
  onCheckedChange,
  disabled = false,
  size = "md",
  variant = "brand",
  id,
  name,
  value = "on",
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
  className,
}: ToggleSquashProps) {
  const prefersReducedMotion = useReducedMotion();
  const isControlled = checked !== undefined;
  const [internalChecked, setInternalChecked] = useState(defaultChecked);
  const isChecked = isControlled ? checked : internalChecked;

  const s = SIZES[size];
  const v = VARIANTS[variant];
  const radius = s.knob / 2;
  const travel = s.trackW - s.pad * 2 - s.knob;

  // Each edge moves independently in [0, travel] on the GPU
  const leftMv = useMotionValue(isChecked ? travel : 0);
  const rightMv = useMotionValue(isChecked ? travel : 0);

  const leftAnimRef = useRef<ReturnType<typeof animate> | null>(null);
  const rightAnimRef = useRef<ReturnType<typeof animate> | null>(null);
  const releaseTimerRef = useRef<number | null>(null);
  const didToggleRef = useRef(false);
  const prevCheckedRef = useRef(isChecked);
  const prevSizeRef = useRef(size);

  // Derived GPU-only capsule geometry (perfect semicircular caps at every stretch width)
  const leftCapX = useTransform([leftMv, rightMv], ([l, r]: number[]) =>
    Math.min(l, r),
  );
  const rightCapX = useTransform([leftMv, rightMv], ([l, r]: number[]) =>
    Math.max(l, r),
  );
  // 0.5px overlap into both circle centers prevents seams on fractional-DPI screens
  const bridgeX = useTransform(
    [leftMv, rightMv],
    ([l, r]: number[]) => Math.min(l, r) + radius - 0.5,
  );
  const bridgeScaleX = useTransform([leftMv, rightMv], ([l, r]: number[]) =>
    Math.max(0, Math.abs(r - l) + 1),
  );
  // Gentle height squash proportional to live stretch distance
  const knobScaleY = useTransform([leftMv, rightMv], ([l, r]: number[]) => {
    const ratio = Math.min(1, Math.abs(r - l) / travel);
    return 1 - ratio * 0.22;
  });

  const clearReleaseTimer = useCallback(() => {
    if (releaseTimerRef.current !== null) {
      window.clearTimeout(releaseTimerRef.current);
      releaseTimerRef.current = null;
    }
  }, []);

  // Stop running animations and timers on unmount
  useEffect(() => {
    return () => {
      clearReleaseTimer();
      leftAnimRef.current?.stop();
      rightAnimRef.current?.stop();
    };
  }, [clearReleaseTimer]);

  // Snap immediately if size prop changes while mounted
  useEffect(() => {
    if (prevSizeRef.current !== size) {
      prevSizeRef.current = size;
      const target = isChecked ? travel : 0;
      leftMv.jump(target);
      rightMv.jump(target);
    }
  }, [size, isChecked, travel, leftMv, rightMv]);

  // Run the liquid dual-edge glide whenever checked state changes
  useEffect(() => {
    if (prevCheckedRef.current === isChecked) return;
    prevCheckedRef.current = isChecked;
    clearReleaseTimer();

    const target = isChecked ? travel : 0;
    if (prefersReducedMotion) {
      leftMv.jump(target);
      rightMv.jump(target);
      return;
    }

    // Moving ON: right edge leads, left edge trails
    // Moving OFF: left edge leads, right edge trails
    leftAnimRef.current = animate(
      leftMv,
      target,
      isChecked ? TRAIL_SPRING : LEAD_SPRING,
    );
    rightAnimRef.current = animate(
      rightMv,
      target,
      isChecked ? LEAD_SPRING : TRAIL_SPRING,
    );
  }, [
    isChecked,
    travel,
    prefersReducedMotion,
    leftMv,
    rightMv,
    clearReleaseTimer,
  ]);

  const startPress = () => {
    if (disabled || prefersReducedMotion) return;
    didToggleRef.current = false;
    clearReleaseTimer();

    if (isChecked) {
      leftAnimRef.current = animate(
        leftMv,
        travel - s.pressStretch,
        PRESS_SPRING,
      );
      rightAnimRef.current = animate(rightMv, travel, PRESS_SPRING);
    } else {
      leftAnimRef.current = animate(leftMv, 0, PRESS_SPRING);
      rightAnimRef.current = animate(rightMv, s.pressStretch, PRESS_SPRING);
    }
  };

  const settleToCurrent = () => {
    clearReleaseTimer();
    const target = isChecked ? travel : 0;
    leftAnimRef.current = animate(leftMv, target, PRESS_SPRING);
    rightAnimRef.current = animate(rightMv, target, PRESS_SPRING);
  };

  const scheduleRelease = () => {
    clearReleaseTimer();
    releaseTimerRef.current = window.setTimeout(() => {
      releaseTimerRef.current = null;
      if (!didToggleRef.current) {
        settleToCurrent();
      }
    }, 0);
  };

  const handleToggle = () => {
    if (disabled) return;
    didToggleRef.current = true;
    clearReleaseTimer();
    const next = !isChecked;
    if (!isControlled) setInternalChecked(next);
    onCheckedChange?.(next);
  };

  return (
    <>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={isChecked}
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledBy}
        disabled={disabled}
        onClick={handleToggle}
        onPointerDown={(e) => {
          if (e.button === 0) startPress();
        }}
        onPointerUp={scheduleRelease}
        onPointerLeave={() => {
          if (!didToggleRef.current) settleToCurrent();
        }}
        onPointerCancel={() => {
          if (!didToggleRef.current) settleToCurrent();
        }}
        onBlur={() => {
          if (!didToggleRef.current) settleToCurrent();
        }}
        onKeyDown={(e) => {
          if (e.key === " " && !e.repeat) startPress();
        }}
        onKeyUp={(e) => {
          if (e.key === " ") scheduleRelease();
        }}
        style={{ width: s.trackW, height: s.trackH, padding: s.pad }}
        className={cn(
          "relative inline-flex shrink-0 items-center rounded-full select-none touch-manipulation [-webkit-tap-highlight-color:transparent]",
          "transition-colors duration-300 ease-out outline-none focus-visible:ring-2 focus-visible:ring-offset-2",
          "disabled:cursor-not-allowed disabled:opacity-45",
          v.ring,
          isChecked ? v.on : v.off,
          className,
        )}
      >
        <motion.span
          aria-hidden="true"
          style={{
            height: s.knob,
            scaleY: knobScaleY,
            filter: KNOB_SHADOW,
          }}
          className="pointer-events-none relative block w-full origin-center will-change-transform"
        >
          {/* Left semicircle */}
          <motion.span
            style={{ width: s.knob, height: s.knob, x: leftCapX }}
            className="absolute top-0 left-0 rounded-full bg-white"
          />
          {/* Center bridge scaled purely via GPU scaleX */}
          <motion.span
            style={{
              width: 1,
              height: s.knob,
              x: bridgeX,
              scaleX: bridgeScaleX,
              transformOrigin: "0% 50%",
            }}
            className="absolute top-0 left-0 bg-white"
          />
          {/* Right semicircle */}
          <motion.span
            style={{ width: s.knob, height: s.knob, x: rightCapX }}
            className="absolute top-0 left-0 rounded-full bg-white"
          />
        </motion.span>
      </button>

      {name && (
        <input
          type="checkbox"
          name={name}
          value={value}
          checked={isChecked}
          disabled={disabled}
          readOnly
          aria-hidden="true"
          tabIndex={-1}
          className="sr-only"
        />
      )}
    </>
  );
}
