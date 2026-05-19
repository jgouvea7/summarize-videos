import { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export function BaseCard({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
    return (
        <div
            className={cn(
                "rounded-xl border border-gray-200 bg-white transition-all duration-200",
                className
            )}
            {...props}
        />
    );
}
