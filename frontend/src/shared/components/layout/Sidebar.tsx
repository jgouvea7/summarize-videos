"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
    LayoutGrid,
    BookOpen,
    Swords,
    Trash2,
    LogOut,
    Settings,
    ChevronRight,
} from "lucide-react";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { cn } from "@/lib/utils";

export function Sidebar() {
    const pathname = usePathname();
    const { logout, user } = useAuth();
    const [isAccountMenuOpen, setIsAccountMenuOpen] = useState(false);
    const accountMenuRef = useRef<HTMLDivElement>(null);

    const menuItems = [
        { icon: LayoutGrid, label: "HUD", href: "/" },
        { icon: BookOpen, label: "INVENTARIO", href: "/resume" },
        { icon: Swords, label: "MISSOES", href: "/study" },
        { icon: Trash2, label: "ABISMO", href: "/trash" },
    ];

    const displayName = [user?.first_name, user?.last_name].filter(Boolean).join(" ").trim() || user?.full_name || "HERÓI";
    const initials = (displayName || "H").split(" ").filter(Boolean).slice(0, 2).map(p => p[0]?.toUpperCase()).join("") || "H";

    const level = user?.level ?? 1;
    const totalXp = user?.xp ?? 0;
    const xpMax = level * 100;
    const xpCurrent = totalXp - (level - 1) * 100;
    const xpPercent = Math.min(100, (xpCurrent / xpMax) * 100);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (accountMenuRef.current && !accountMenuRef.current.contains(event.target as Node)) {
                setIsAccountMenuOpen(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const ICON_SIZE = 18;

    const totalBlocks = 10;
    const filledBlocks = Math.round((xpCurrent / xpMax) * totalBlocks);
    const xpBlocks = Array.from({ length: totalBlocks }, (_, i) => i < filledBlocks);

    return (
        <aside className="fixed left-0 top-0 h-screen w-[260px] bg-white border-r-3 border-[#1a1a2e] z-40 flex flex-col">
            {/* Logo */}
            <div className="flex items-center gap-3 px-5 py-5 border-b-3 border-[#1a1a2e] bg-[#0055ff]">
                <div className="size-9 bg-white border-2 border-[#1a1a2e] flex items-center justify-center shrink-0">
                    <BookOpen className="size-5 text-[#0055ff]" strokeWidth={2} />
                </div>
                <div className="flex items-baseline gap-1">
                    <span className="text-white font-['Press_Start_2P'] text-[10px] tracking-normal leading-tight">
                        GRIMOIRE
                    </span>
                    <span className="text-[#ffcc00] text-[8px]">&#9733;</span>
                </div>
            </div>

            {/* Player Status */}
            <div className="pixel-border-sm mx-3 mt-4 bg-white">
                <div className="bg-[#1a1a2e] px-3 py-1.5">
                    <span className="text-white font-['Press_Start_2P'] text-[8px] tracking-normal">
                        PLAYER STATUS
                    </span>
                </div>
                <div className="p-3 space-y-3">
                    <div className="flex items-center gap-3">
                        <div className="size-10 bg-[#0055ff] border-2 border-[#1a1a2e] flex items-center justify-center text-white font-['Press_Start_2P'] text-[12px]">
                            {initials}
                        </div>
                        <div className="min-w-0 flex-1">
                            <p className="text-[10px] font-semibold text-[#1a1a2e] truncate leading-tight font-['Press_Start_2P']">{displayName}</p>
                            <p className="text-[8px] text-[#888888] truncate mt-0.5 font-['VT323']">{user?.email}</p>
                        </div>
                    </div>
                    <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                            <span className="font-['Press_Start_2P'] text-[7px] text-[#888888]">Lv.{level}</span>
                            <span className="font-['Press_Start_2P'] text-[7px] text-[#0055ff]">EXP {xpCurrent}/{xpMax}</span>
                        </div>
                        <div className="flex gap-1">
                            {xpBlocks.map((filled, i) => (
                                <div
                                    key={i}
                                    className={cn(
                                        "h-4 flex-1 border-2 border-[#1a1a2e]",
                                        filled ? "bg-[#0055ff]" : "bg-white"
                                    )}
                                />
                            ))}
                        </div>
                    </div>
                </div>
            </div>

            {/* Navigation - RPG Menu */}
            <nav className="flex-1 overflow-y-auto custom-scrollbar px-3 py-4 space-y-1.5">
                <div className="px-3 py-1 mb-2">
                    <span className="font-['Press_Start_2P'] text-[7px] text-[#888888] tracking-normal">MENU</span>
                </div>
                {menuItems.map((item) => {
                    const isActive = pathname === item.href || (item.href !== "/" && pathname.startsWith(`${item.href}/`));
                    return (
                        <Link
                            key={item.href}
                            href={item.href}
                            className={cn(
                                "flex items-center gap-3 px-3 py-2.5 transition-all duration-75 group relative border-2",
                                isActive
                                    ? "bg-[#0055ff] text-white border-[#1a1a2e]"
                                    : "bg-white text-[#888888] border-white hover:border-[#1a1a2e] hover:bg-[#e8f4f8]"
                            )}
                        >
                            <item.icon
                                size={ICON_SIZE}
                                strokeWidth={2}
                                className={cn(
                                    "shrink-0",
                                    isActive ? "text-white" : "text-[#888888] group-hover:text-[#1a1a2e]"
                                )}
                            />
                            <span className="text-[10px] leading-none font-['Press_Start_2P'] tracking-normal">
                                {item.label}
                            </span>
                            {isActive && (
                                <ChevronRight size={12} className="ml-auto text-white" />
                            )}
                        </Link>
                    );
                })}
            </nav>

            {/* Bottom section */}
            <div className="px-3 pb-4 space-y-1.5" ref={accountMenuRef}>
                <div className="border-t-2 border-[#1a1a2e] pt-3 mb-2" />

                {isAccountMenuOpen && (
                    <div className="bg-white border-2 border-[#1a1a2e] p-1.5 mb-2">
                        <Link
                            href="/configuration"
                            onClick={() => setIsAccountMenuOpen(false)}
                            className="flex items-center gap-3 px-3 py-2 text-[#1a1a2e] hover:bg-[#e8f4f8] border-2 border-transparent hover:border-[#1a1a2e] transition-all text-[10px] font-['Press_Start_2P']"
                        >
                            <Settings size={14} strokeWidth={2} />
                            <span>OPCOES</span>
                        </Link>
                        <div className="h-0.5 bg-[#1a1a2e] my-1.5 mx-2" />
                        <button
                            onClick={() => { setIsAccountMenuOpen(false); logout(); }}
                            className="w-full flex items-center gap-3 px-3 py-2 text-[#ff0044] hover:bg-[#e8f4f8] border-2 border-transparent hover:border-[#ff0044] transition-all text-[10px] font-['Press_Start_2P']"
                        >
                            <LogOut size={14} strokeWidth={2} />
                            <span>QUIT</span>
                        </button>
                    </div>
                )}

                <button
                    onClick={() => setIsAccountMenuOpen(!isAccountMenuOpen)}
                    className="w-full flex items-center gap-3 p-2.5 border-2 border-white bg-white hover:border-[#1a1a2e] hover:bg-[#e8f4f8] transition-all"
                >
                    <div className="size-8 bg-white border-2 border-[#1a1a2e] flex items-center justify-center">
                        <Settings size={14} strokeWidth={2} className="text-[#888888]" />
                    </div>
                    <span className="text-[9px] font-['Press_Start_2P'] text-[#888888] tracking-normal">OPCOES</span>
                </button>
            </div>
        </aside>
    );
}