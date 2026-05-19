"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
    LayoutDashboard,
    FileText,
    Trash2,
    LogOut,
    Settings,
    Video,
    PanelLeft,
    GraduationCap,
    CreditCard,
} from "lucide-react";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { cn } from "@/lib/utils";

export function Sidebar({ isCollapsed, setIsCollapsed }: { isCollapsed: boolean; setIsCollapsed: (val: boolean) => void }) {
    const pathname = usePathname();
    const { logout, user } = useAuth();
    const [isAccountMenuOpen, setIsAccountMenuOpen] = useState(false);
    const accountMenuRef = useRef<HTMLDivElement>(null);

    const menuItems = [
        { icon: LayoutDashboard, label: "Painel", href: "/" },
        { icon: FileText, label: "Meus Resumos", href: "/resume" },
        { icon: GraduationCap, label: "Estudos", href: "/study" },
        { icon: Trash2, label: "Lixeira", href: "/trash" },
    ];

    const displayName = [user?.first_name, user?.last_name].filter(Boolean).join(" ").trim() || user?.full_name || "Usuário";
    const initials = (displayName || "U").split(" ").filter(Boolean).slice(0, 2).map(p => p[0]?.toUpperCase()).join("") || "U";

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (accountMenuRef.current && !accountMenuRef.current.contains(event.target as Node)) {
                setIsAccountMenuOpen(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const ICON_SIZE = 20;
    const STROKE_WIDTH = 1.5;

    return (
        <aside
            className={cn(
                "fixed left-0 top-0 h-screen bg-white border-r border-slate-200/60 z-40 flex flex-col transition-all duration-300 ease-[cubic-bezier(0.2,0,0,1)]",
                isCollapsed ? "w-[72px]" : "w-[260px]"
            )}
        >
            <div className="px-6 py-6 flex items-center justify-between border-b border-slate-100/50">
                <AnimatePresence mode="wait">
                    {!isCollapsed && (
                        <motion.div
                            initial={{ opacity: 0, x: -8 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: -8 }}
                            className="flex items-center gap-3 overflow-hidden whitespace-nowrap"
                        >
                            <div className="size-8 bg-[#2f2a84] rounded-lg flex items-center justify-center shrink-0 shadow-sm">
                                <Video className="size-4.5 text-white" strokeWidth={2} />
                            </div>
                            <span className="font-bold text-lg tracking-tight text-slate-900">
                                Summarize<span className="text-accent">.</span>
                            </span>
                        </motion.div>
                    )}
                </AnimatePresence>
                <button
                    onClick={() => setIsCollapsed(!isCollapsed)}
                    className="p-1.5 rounded-lg transition-all text-slate-400 hover:text-slate-900 hover:bg-slate-50 shrink-0"
                >
                    <motion.div
                        animate={{ rotate: isCollapsed ? 180 : 0 }}
                        transition={{ type: "spring", stiffness: 300, damping: 25 }}
                    >
                        <PanelLeft className="size-4.5" strokeWidth={STROKE_WIDTH} />
                    </motion.div>
                </button>
            </div>

            <nav className="flex-1 px-3 py-8 space-y-1.5 overflow-y-auto custom-scrollbar">
                {menuItems.map((item) => {
                    const isActive = pathname === item.href || (item.href !== "/" && pathname.startsWith(`${item.href}/`));
                    return (
                        <Link
                            key={item.href}
                            href={item.href}
                            className={cn(
                                "flex items-center gap-3 px-3.5 py-2.5 rounded-xl transition-all duration-200 group relative",
                                isActive ? "text-slate-950 font-semibold" : "text-slate-500 hover:bg-slate-50/60 hover:text-slate-900"
                            )}
                        >
                            {isActive && (
                                <motion.div
                                    layoutId="sidebar-active"
                                    className="absolute inset-0 bg-[#2f2a84]/5 border border-[#2f2a84]/10 rounded-xl"
                                    transition={{ type: "spring", bounce: 0, duration: 0.4 }}
                                />
                            )}
                            <item.icon className={cn(
                                "shrink-0 relative z-10 transition-colors",
                                isActive ? "text-[#2f2a84]" : "text-slate-400 group-hover:text-slate-600"
                            )} size={ICON_SIZE} strokeWidth={STROKE_WIDTH} />
                            {!isCollapsed && (
                                <span className="text-[14px] leading-none relative z-10 tracking-tight">
                                    {item.label}
                                </span>
                            )}
                        </Link>
                    );
                })}
            </nav>

            <div className="p-4 relative" ref={accountMenuRef}>
                <Link
                    href="/plan"
                    className={cn(
                        "mb-3 flex items-center gap-3 px-3.5 py-2.5 rounded-xl transition-all duration-200 group relative",
                        pathname === "/plan" || pathname.startsWith("/plan/")
                            ? "text-slate-950 font-semibold border-slate-200/60 bg-slate-50"
                            : "text-slate-500 hover:bg-slate-50/60 hover:text-slate-900"
                    )}
                >
                    <CreditCard
                        className={cn(
                            "shrink-0 transition-colors",
                            pathname === "/plan" || pathname.startsWith("/plan/")
                                ? "text-[#2f2a84]"
                                : "text-slate-400 group-hover:text-slate-600"
                        )}
                        size={ICON_SIZE}
                        strokeWidth={STROKE_WIDTH}
                    />
                    {!isCollapsed && <span className="text-[14px] leading-none tracking-tight">Assinatura</span>}
                </Link>

                <AnimatePresence>
                    {isAccountMenuOpen && (
                        <motion.div
                            initial={{ opacity: 0, scale: 0.98, y: 8 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.98, y: 8 }}
                            className={cn(
                                "absolute z-50 bg-white border border-slate-200 rounded-2xl shadow-xl p-1.5 mb-3",
                                isCollapsed ? "left-[76px] bottom-0 w-56" : "left-[calc(100%+8px)] bottom-0 w-60"
                            )}
                        >
                            <Link
                                href="/configuration"
                                onClick={() => setIsAccountMenuOpen(false)}
                                className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition-all text-sm font-medium"
                            >
                                <Settings size={18} strokeWidth={STROKE_WIDTH} />
                                <span>Configurações</span>
                            </Link>
                            <div className="h-px bg-slate-100 my-1.5 mx-2" />
                            <button
                                onClick={() => { setIsAccountMenuOpen(false); logout(); }}
                                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-rose-500 hover:text-rose-600 hover:bg-rose-50/50 transition-all text-sm font-medium"
                            >
                                <LogOut size={18} strokeWidth={STROKE_WIDTH} />
                                <span>Sair da conta</span>
                            </button>
                        </motion.div>
                    )}
                </AnimatePresence>

                <button
                    onClick={() => setIsAccountMenuOpen(!isAccountMenuOpen)}
                    className={cn(
                        "w-full flex items-center gap-3 p-2.5 rounded-2xl transition-all hover:bg-slate-50 active:scale-[0.98]",
                        isCollapsed ? "justify-center" : "bg-slate-50/40"
                    )}
                >
                    <div className="size-9 rounded-xl bg-[#2f2a84] text-white flex items-center justify-center font-bold text-[13px] shrink-0 shadow-sm">
                        {initials}
                    </div>
                    {!isCollapsed && (
                        <div className="min-w-0 flex-1 text-left overflow-hidden">
                            <p className="text-[14px] font-semibold text-slate-900 truncate leading-tight">{displayName}</p>
                            <p className="text-[11px] text-slate-500 truncate leading-tight mt-0.5">{user?.email}</p>
                        </div>
                    )}
                </button>
            </div>
        </aside>
    );
}
