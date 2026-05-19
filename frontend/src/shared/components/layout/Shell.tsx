"use client";

import { useState, useEffect } from "react";
import { Sidebar } from "@/shared/components/layout/Sidebar";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { motion, AnimatePresence } from "framer-motion";

export function Shell({ children }: { children: React.ReactNode }) {
    const [isCollapsed, setIsCollapsed] = useState(false);
    const [isMobile, setIsMobile] = useState(false);
    const { isAuthenticated, loading } = useAuth();

    // Constantes integradas para evitar imports externos quebrados
    const SIDEBAR_EXPANDED_WIDTH = 240;
    const SIDEBAR_COLLAPSED_WIDTH = 72;

    useEffect(() => {
        const handleResize = () => {
            const mobile = window.innerWidth < 768;
            setIsMobile(mobile);

            if (mobile) {
                setIsCollapsed(true);
            } else {
                const saved = localStorage.getItem("sidebar-collapsed");
                setIsCollapsed(saved === "true");
            }
        };

        handleResize();
        window.addEventListener("resize", handleResize);
        return () => window.removeEventListener("resize", handleResize);
    }, []);

    const handleSetCollapsed = (value: boolean) => {
        setIsCollapsed(value);
        if (!isMobile) {
            localStorage.setItem("sidebar-collapsed", String(value));
        }
    };

    if (loading) return <div className="min-h-screen bg-white" />;

    return (
        <div className="flex min-h-screen bg-[#F8F9FF] overflow-x-hidden">
            {isAuthenticated && (
                <>
                    <AnimatePresence>
                        {isMobile && !isCollapsed && (
                            <motion.div
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                onClick={() => setIsCollapsed(true)}
                                className="fixed inset-0 bg-black/20 backdrop-blur-sm z-30"
                            />
                        )}
                    </AnimatePresence>
                    <Sidebar isCollapsed={isCollapsed} setIsCollapsed={handleSetCollapsed} />
                </>
            )}

            <div
                style={{
                    paddingLeft: isAuthenticated
                        ? (isMobile ? "0px" : `${isCollapsed ? SIDEBAR_COLLAPSED_WIDTH : SIDEBAR_EXPANDED_WIDTH}px`)
                        : "0px"
                }}
                className="flex-1 flex flex-col min-w-0 transition-[padding] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
            >
                {isAuthenticated && (
                    <header className="h-16 border-b border-gray-100 bg-white/80 backdrop-blur-md sticky top-0 z-20 flex items-center justify-between px-8">
                        <div className="flex items-center gap-4">
                            {/* Breadcrumbs ou Search aqui */}
                        </div>
                    </header>
                )}

                <main className={`flex-1 overflow-y-auto ${isAuthenticated ? 'p-6 md:p-10' : ''} custom-scrollbar`}>
                    <div className={isAuthenticated ? "mx-auto max-w-7xl w-full" : "w-full"}>
                        {children}
                    </div>
                </main>
            </div>
        </div>
    );
}
