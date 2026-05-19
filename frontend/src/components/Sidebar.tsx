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
import { useAuth } from "@/context/AuthContext";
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

    return (
        <aside
            className={cn(
                "fixed left-0 top-0 h-screen bg-white border-r border-gray-100 z-40 flex flex-col transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-[width]",
                isCollapsed ? "w-[72px]" : "w-[234px]"
            )}
        >
            <div className="px-4 py-5 flex items-center justify-between border-b border-gray-50/50">
                <AnimatePresence mode="wait">
                    {!isCollapsed && (
                        <motion.div
                            initial={{ opacity: 0, x: -10 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: -10 }}
                            className="flex items-center gap-2.5 overflow-hidden whitespace-nowrap"
                        >
                            <div className="size-8 bg-accent rounded-lg flex items-center justify-center shrink-0">
                                <Video className="size-4 text-white" />
                            </div>
                            <span className="font-bold text-xl tracking-tight text-gray-900">
                                Summarize<span className="text-accent">.</span>
                            </span>
                        </motion.div>
                    )}
                </AnimatePresence>
                <button
                    onClick={() => setIsCollapsed(!isCollapsed)}
                    className="p-2 mt-2 rounded-md transition-colors text-gray-600 hover:text-gray-700 shrink-0"
                >
                    <motion.div
                        animate={{ rotate: isCollapsed ? 180 : 0 }}
                        transition={{ type: "spring", stiffness: 300, damping: 25 }}
                    >
                        <PanelLeft className="size-4.5" />
                    </motion.div>
                </button>
            </div>

            <nav className="flex-1 px-3 py-6 space-y-1 overflow-y-auto custom-scrollbar">
                {menuItems.map((item) => {
                    const isActive = pathname === item.href || (item.href !== "/" && pathname.startsWith(`${item.href}/`));
                    return (
                        <Link
                            key={item.href}
                            href={item.href}
                            className={cn(
                                "flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-200 group relative",
                                isActive ? "text-gray-900 font-medium" : "text-gray-600 hover:bg-gray-50/80 hover:text-gray-900"
                            )}
                        >
                            {isActive && (
                                <motion.div
                                    layoutId="sidebar-active"
                                    className="absolute inset-0 bg-accent/5 border border-accent/10 rounded-lg"
                                    transition={{ type: "spring", bounce: 0.15, duration: 0.5 }}
                                />
                            )}
                            <item.icon className={cn(
                                "size-5 shrink-0 relative z-10 transition-colors",
                                isActive ? "text-accent" : "text-gray-600 group-hover:text-gray-900"
                            )} />
                            {!isCollapsed && (
                                <span className="text-[14px] relative z-10 overflow-hidden whitespace-nowrap">
                                    {item.label}
                                </span>
                            )}
                        </Link>
                    );
                })}
            </nav>

            <div className="p-3 relative" ref={accountMenuRef}>
                <Link
                    href="/plan"
                    className={cn(
                        "mb-2 flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-200 group relative",
                        pathname === "/plan" || pathname.startsWith("/plan/")
                            ? "text-gray-900 font-medium border-accent/20 bg-accent/5"
                            : "text-gray-600 border-gray-100 hover:bg-gray-50/80 hover:text-gray-900"
                    )}
                >
                    <CreditCard
                        className={cn(
                            "size-5 shrink-0 transition-colors",
                            pathname === "/plan" || pathname.startsWith("/plan/")
                                ? "text-accent"
                                : "text-gray-600 group-hover:text-gray-900"
                        )}
                    />
                    {!isCollapsed && <span className="text-[14px] overflow-hidden whitespace-nowrap">Plano</span>}
                </Link>

                <AnimatePresence>
                    {isAccountMenuOpen && (
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95, y: 10 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.95, y: 10 }}
                            className={cn(
                                "absolute z-50 bg-white border border-gray-200 rounded-xl shadow-xl p-1.5 mb-2",
                                isCollapsed ? "left-[73px] bottom-0 w-52" : "left-[calc(100%-2px)] bottom-0 w-56"
                            )}
                        >
                            <Link
                                href="/configuration"
                                onClick={() => setIsAccountMenuOpen(false)}
                                className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-gray-600 hover:text-gray-900 transition-colors"
                            >
                                <Settings className="size-5 text-gray-600" />
                                <span className="text-sm font-medium">Configurações</span>
                            </Link>
                            <div className="h-px bg-gray-100 my-1" />
                            <button
                                onClick={() => { setIsAccountMenuOpen(false); logout(); }}
                                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-red-500 hover:text-red-700 transition-colors"
                            >
                                <LogOut className="size-5" />
                                <span className="text-sm font-medium">Sair da conta</span>
                            </button>
                        </motion.div>
                    )}
                </AnimatePresence>

                <button
                    onClick={() => setIsAccountMenuOpen(!isAccountMenuOpen)}
                    className={cn(
                        "w-full flex items-center gap-3 p-2 rounded-xl transition-all hover:bg-gray-50 active:scale-[0.98]",
                        isCollapsed ? "justify-center" : "bg-white"
                    )}
                >
                    <div className="size-9 rounded-lg bg-accent text-white flex items-center justify-center font-bold text-[12px] shrink-0">
                        {initials}
                    </div>
                    {!isCollapsed && (
                        <div className="min-w-0 flex-1 text-left overflow-hidden">
                            <p className="text-[13px] font-semibold text-gray-900 truncate">{displayName}</p>
                            <p className="text-[11px] text-gray-500 truncate">{user?.email}</p>
                        </div>
                    )}
                </button>
            </div>
        </aside>
    );
}
