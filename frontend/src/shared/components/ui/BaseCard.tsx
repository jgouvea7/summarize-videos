import { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export function BaseCard({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
    return (
        <div
            className={cn(
                "pixel-card",
                className
            )}
            {...props}
        />
    );
}