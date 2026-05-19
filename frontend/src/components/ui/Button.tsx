import { ButtonHTMLAttributes, forwardRef } from "react";
import { cn } from "@/lib/utils";

type ButtonVariant = "primary" | "secondary" | "outline" | "danger";
type ButtonSize = "sm" | "md" | "lg";

const variantClasses: Record<ButtonVariant, string> = {
    primary: "bg-accent text-white hover:bg-indigo-600 shadow-sm",
    secondary: "bg-gray-100 text-gray-800 hover:bg-gray-200",
    outline: "bg-white text-gray-700 border border-gray-200 hover:bg-gray-50 hover:border-gray-300",
    danger: "bg-red-600 text-white hover:bg-red-700 shadow-sm",
};

const sizeClasses: Record<ButtonSize, string> = {
    sm: "h-9 px-3 rounded-lg text-[11px]",
    md: "h-10 px-4 rounded-xl text-xs",
    lg: "h-12 px-5 rounded-xl text-xs",
};

export const Button = forwardRef<HTMLButtonElement, ButtonHTMLAttributes<HTMLButtonElement> & {
    variant?: ButtonVariant;
    size?: ButtonSize;
}>(
    ({ className, variant = "primary", size = "md", ...props }, ref) => (
        <button
            ref={ref}
            className={cn(
                "inline-flex items-center justify-center gap-2 font-bold uppercase tracking-widest",
                "transition-colors duration-150 ease-out",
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
