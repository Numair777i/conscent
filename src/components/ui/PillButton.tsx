import React from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";

const VARIANTS = {
  brand:
    "bg-brand text-brand-foreground border border-white/15 shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_8px_24px_-6px_rgba(0,0,0,0.45)] hover:bg-brand/90 hover:border-white/25 hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.3),0_12px_28px_-6px_rgba(181,18,27,0.42)]",
  glass:
    "bg-white/10 text-white border border-white/20 backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.25),0_8px_24px_-8px_rgba(0,0,0,0.4)] hover:bg-white/20 hover:border-white/30",
  white:
    "bg-white text-ink border border-black/5 shadow-[0_6px_20px_-6px_rgba(0,0,0,0.22)] hover:bg-white/90",
  ink: "bg-ink text-background border border-white/10 shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_6px_20px_-6px_rgba(0,0,0,0.35)] hover:bg-ink/90",
  outline:
    "bg-transparent text-foreground border border-foreground/20 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.1)] hover:bg-foreground hover:text-background hover:border-foreground hover:shadow-[0_8px_20px_-6px_rgba(0,0,0,0.28)]",
} as const;

const SIZES = {
  sm: "h-9 px-5 text-[11px] tracking-[0.18em]",
  md: "h-11 px-6 text-xs tracking-[0.18em]",
  lg: "h-12 px-7 sm:h-[52px] sm:px-8 text-xs tracking-[0.2em]",
  icon: "size-10 sm:size-11 p-0",
} as const;

const BASE_STYLES =
  "inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full font-semibold uppercase select-none touch-manipulation [-webkit-tap-highlight-color:transparent] cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-transparent transition-[transform,background-color,border-color,box-shadow,color,opacity] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.96] motion-reduce:transition-none motion-reduce:hover:translate-y-0 motion-reduce:active:scale-100 disabled:pointer-events-none disabled:opacity-45 disabled:cursor-not-allowed";

type CommonProps = {
  children: React.ReactNode;
  variant?: keyof typeof VARIANTS;
  size?: keyof typeof SIZES;
  fullWidth?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  className?: string;
};

type PillLinkProps = CommonProps &
  Omit<
    React.ComponentPropsWithoutRef<typeof Link>,
    "className" | "children"
  > & {
    href: NonNullable<React.ComponentPropsWithoutRef<typeof Link>["href"]>;
    external?: boolean;
  };

type PillNativeButtonProps = CommonProps &
  Omit<
    React.ButtonHTMLAttributes<HTMLButtonElement>,
    "className" | "children"
  > & {
    href?: undefined;
    external?: never;
  };

export type PillButtonProps = PillLinkProps | PillNativeButtonProps;

export function PillButton(props: PillButtonProps) {
  if (props.href !== undefined) {
    const {
      href,
      external,
      variant = "brand",
      size = "md",
      fullWidth = false,
      leftIcon,
      rightIcon,
      className,
      children,
      ...linkProps
    } = props;

    const classes = cn(
      BASE_STYLES,
      VARIANTS[variant],
      SIZES[size],
      fullWidth && "w-full",
      className,
    );

    const content = (
      <>
        {leftIcon && <span className="shrink-0">{leftIcon}</span>}
        <span className="inline-flex items-center justify-center">
          {children}
        </span>
        {rightIcon && <span className="shrink-0">{rightIcon}</span>}
      </>
    );

    if (external) {
      return (
        <a
          href={String(href)}
          target="_blank"
          rel="noopener noreferrer"
          className={classes}
          {...(linkProps as React.AnchorHTMLAttributes<HTMLAnchorElement>)}
        >
          {content}
        </a>
      );
    }

    return (
      <Link href={href} className={classes} {...linkProps}>
        {content}
      </Link>
    );
  }

  const {
    variant = "brand",
    size = "md",
    fullWidth = false,
    leftIcon,
    rightIcon,
    className,
    children,
    type = "button",
    ...buttonProps
  } = props;

  return (
    <button
      type={type}
      className={cn(
        BASE_STYLES,
        VARIANTS[variant],
        SIZES[size],
        fullWidth && "w-full",
        className,
      )}
      {...buttonProps}
    >
      {leftIcon && <span className="shrink-0">{leftIcon}</span>}
      <span className="inline-flex items-center justify-center">
        {children}
      </span>
      {rightIcon && <span className="shrink-0">{rightIcon}</span>}
    </button>
  );
}
