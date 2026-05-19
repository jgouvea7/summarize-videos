import { ButtonHTMLAttributes, forwardRef } from "react";
import { cn } from "@/lib/utils";

type ButtonVariant = "primary" | "secondary" | "outline" | "danger";
type ButtonSize = "sm" | "md" | "lg";

const variantClasses: Record<ButtonVariant, string> = {
    primary: "bg-brand-gradient text-[#f3f1ff] shadow-lg shadow-[#1c1a48]/20 hover:brightness-105 hover:scale-[1.02] active:brightness-95 active:scale-[0.98] transition-all duration-200",
    secondary: "bg-slate-50 text-slate-900 border border-slate-200 hover:bg-slate-100",
    outline: "bg-white text-slate-700 border border-slate-200 hover:bg-slate-50 hover:border-slate-300",
    danger: "bg-red-500 text-white hover:bg-red-600 shadow-sm",
};

const sizeClasses: Record<ButtonSize, string> = {
    sm: "h-9 px-3.5 rounded-lg text-[13px]",
    md: "h-10.5 px-4.5 rounded-xl text-[14px]",
    lg: "h-12 px-6 rounded-xl text-[15px]",
};

export const Button = forwardRef<HTMLButtonElement, ButtonHTMLAttributes<HTMLButtonElement> & {
    variant?: ButtonVariant;
    size?: ButtonSize;
}>(
    ({ className, variant = "primary", size = "md", ...props }, ref) => (
        <button
            ref={ref}
            className={cn(
                "inline-flex items-center justify-center gap-2 font-semibold tracking-tight",
                "transition-all duration-200 ease-in-out active:scale-[0.98]",
                "disabled:opacity-60 disabled:cursor-not-allowed",
                variantClasses[variant],
                sizeClasses[size],
                className
            )}
            {...props}
        />
    )
);

Button.displayName = "Button";
