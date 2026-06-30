"use client";

import { ButtonHTMLAttributes, forwardRef } from "react";
import { cn } from "@/lib/utils";
import { LucideIcon } from "lucide-react";

type ButtonVariant = "primary" | "secondary" | "outline" | "ghost" | "danger" | "gradient";
type ButtonSize = "xs" | "sm" | "md" | "lg" | "xl";

const variantClasses: Record<ButtonVariant, string> = {
    primary: "pixel-btn pixel-btn-primary",
    secondary: "pixel-btn pixel-btn-secondary",
    outline: "pixel-btn pixel-btn-outline",
    ghost: "bg-transparent text-[#1a1a2e] border-2 border-transparent hover:border-[#1a1a2e] hover:bg-[#e8f4f8]",
    danger: "pixel-btn !bg-[#ff0044] !text-white pixel-btn-primary",
    gradient: "pixel-btn pixel-btn-primary",
};

const sizeClasses: Record<ButtonSize, string> = {
    xs: "px-3 py-2 text-[8px] gap-1",
    sm: "px-4 py-2.5 text-[9px] gap-1.5",
    md: "px-5 py-3 text-[10px] gap-2",
    lg: "px-7 py-4 text-[11px] gap-2.5",
    xl: "px-10 py-5 text-[12px] gap-3",
};

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
    variant?: ButtonVariant;
    size?: ButtonSize;
    icon?: LucideIcon;
    iconPosition?: "left" | "right";
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
    ({ className, variant = "primary", size = "md", icon: Icon, iconPosition = "left", children, ...props }, ref) => {
        return (
            <button
                ref={ref}
                className={cn(
                    variantClasses[variant],
                    sizeClasses[size],
                    "disabled:opacity-50 disabled:cursor-not-allowed disabled:active:translate-x-0 disabled:active:translate-y-0 disabled:active:shadow-[3px_3px_0_#1a1a2e]",
                    className
                )}
                {...props}
            >
                {Icon && iconPosition === "left" && <Icon size={size === "xs" ? 12 : size === "sm" ? 13 : size === "md" ? 14 : size === "lg" ? 16 : 18} strokeWidth={2.5} />}
                {children}
                {Icon && iconPosition === "right" && <Icon size={size === "xs" ? 12 : size === "sm" ? 13 : size === "md" ? 14 : size === "lg" ? 16 : 18} strokeWidth={2.5} />}
            </button>
        );
    }
);

Button.displayName = "Button";