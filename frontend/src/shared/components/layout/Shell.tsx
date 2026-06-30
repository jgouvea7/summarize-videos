"use client";

import { useState, useEffect } from "react";
import { Sidebar } from "@/shared/components/layout/Sidebar";
import { useAuth } from "@/features/auth/hooks/useAuth";

const SIDEBAR_WIDTH = 260;

export function Shell({ children }: { children: React.ReactNode }) {
    const { isAuthenticated, loading } = useAuth();
    const [isMobile, setIsMobile] = useState(false);

    useEffect(() => {
        const handleResize = () => {
            setIsMobile(window.innerWidth < 768);
        };
        handleResize();
        window.addEventListener("resize", handleResize);
        return () => window.removeEventListener("resize", handleResize);
    }, []);

    if (loading) return <div className="min-h-screen bg-[#e8f4f8]" />;

    return (
        <div className="flex min-h-screen bg-[#e8f4f8] overflow-x-hidden pixel-grid-bg">
            {isAuthenticated && !isMobile && <Sidebar />}

            <div
                style={{
                    paddingLeft: isAuthenticated && !isMobile ? `${SIDEBAR_WIDTH}px` : "0px"
                }}
                className="flex-1 flex flex-col min-w-0 transition-[padding] duration-100"
            >
                {isAuthenticated && (
                    <header className="h-14 border-b-3 border-[#1a1a2e] bg-white flex items-center justify-between px-6">
                        <div className="flex items-center gap-4" />
                        <div className="flex items-center gap-3">
                            <span className="pixel-label text-[#888888]">
                                {new Date().toLocaleDateString('pt-BR')}
                            </span>
                        </div>
                    </header>
                )}

                <main className={`flex-1 overflow-y-auto ${isAuthenticated ? 'p-4 md:p-8' : ''} custom-scrollbar`}>
                    <div className={isAuthenticated ? "mx-auto max-w-7xl w-full" : "w-full"}>
                        {children}
                    </div>
                </main>
            </div>
        </div>
    );
}