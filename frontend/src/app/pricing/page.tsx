"use client";

import { Pricing } from "@/shared/components/landing/Pricing";
import { FAQ } from "@/shared/components/landing/FAQ";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default function PricingPage() {
    return (
        <main className="min-h-screen bg-white">
            <nav className="w-full max-w-7xl mx-auto px-6 py-8 flex justify-between items-center">
                <Link
                    href="/"
                    className="flex items-center gap-2 text-sm font-bold text-gray-500 hover:text-gray-900 transition-colors group"
                >
                    <ArrowLeft className="size-4 group-hover:-translate-x-1 transition-transform" />
                    Voltar para Home
                </Link>
                <div className="flex items-center gap-2">
                    <div className="size-8 bg-accent rounded-lg flex items-center justify-center">
                        <span className="text-white font-black text-xl leading-none">S</span>
                    </div>
                    <span className="text-xl font-bold tracking-tight text-gray-900">Summarize.</span>
                </div>
            </nav>

            <Pricing />
            <FAQ />

            <footer className="w-full py-12 px-6 border-t border-gray-100 bg-white mt-12">
                <div className="max-w-7xl mx-auto flex flex-col items-center justify-center gap-4">
                    <p className="text-xs font-medium text-gray-400">
                        &copy; {new Date().getFullYear()} Summarize. Todos os direitos reservados.
                    </p>
                </div>
            </footer>
        </main>
    );
}
