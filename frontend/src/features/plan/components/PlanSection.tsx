"use client";

import { Sparkles } from "lucide-react";

type PlanSectionProps = {
    currentPlan: "Free" | "Pro";
    summaryUsage: number;
    monthlyLimit: number;
    usagePercent: number;
    totalFlashcards: number;
};

export function PlanSection({
    currentPlan,
    summaryUsage,
    monthlyLimit,
    usagePercent,
    totalFlashcards,
}: PlanSectionProps) {
    return (
        <div className="rounded-2xl border border-gray-200 bg-gradient-to-br from-indigo-50 to-white p-4 shadow-sm">
            <div className="flex items-center justify-between mb-4">
                <div>
                    <h2 className="text-lg font-bold text-gray-900">Plano atual: {currentPlan}</h2>
                    <p className="text-sm text-gray-500">Estrutura pronta para monetização e expansão.</p>
                </div>
                <span className="px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest bg-white border border-indigo-100 text-indigo-600">
                    {currentPlan === "Pro" ? "Ativo" : "Free"}
                </span>
            </div>

            <div className="space-y-4">
                <div>
                    <div className="flex items-center justify-between text-sm font-medium mb-1.5">
                        <span>Resumos criados</span>
                        <span>
                            {summaryUsage}/{monthlyLimit}
                        </span>
                    </div>
                    <div className="h-2 rounded-full bg-gray-200 overflow-hidden">
                        <div className="h-full bg-accent" style={{ width: `${usagePercent}%` }} />
                    </div>
                </div>
                <div>
                    <div className="flex items-center justify-between text-sm font-medium mb-1.5">
                        <span>Flashcards gerados</span>
                        <span>{totalFlashcards}</span>
                    </div>
                    <div className="h-2 rounded-full bg-gray-200 overflow-hidden">
                        <div
                            className="h-full bg-emerald-500"
                            style={{ width: `${Math.min(100, (totalFlashcards / monthlyLimit) * 100)}%` }}
                        />
                    </div>
                </div>
            </div>

            <button
                disabled
                className="mt-4 h-10 px-4 rounded-lg border border-indigo-200 bg-white text-indigo-500 text-xs font-black uppercase tracking-widest opacity-70 cursor-not-allowed inline-flex items-center gap-2"
            >
                <Sparkles className="size-4" />
                Upgrade em breve
            </button>
        </div>
    );
}
