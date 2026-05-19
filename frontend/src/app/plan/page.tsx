"use client";

import { motion } from "framer-motion";
import { AuthGuard } from "@/features/auth";
import { PlanSection, usePlanData } from "@/features/plan";

export default function PlanPage() {
    const { currentPlan, summaryUsage, monthlyLimit, usagePercent, totalFlashcards } = usePlanData();

    return (
        <AuthGuard>
            <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                className="w-full max-w-5xl mx-auto px-3 py-3 space-y-3"
            >
                <header className="space-y-1">
                    <h1 className="text-2xl font-bold tracking-tight text-gray-900">Plano</h1>
                    <p className="text-sm leading-[1.6] text-muted-foreground">
                        Gerencie seu plano e acompanhe seu consumo mensal.
                    </p>
                </header>

                <PlanSection
                    currentPlan={currentPlan}
                    summaryUsage={summaryUsage}
                    monthlyLimit={monthlyLimit}
                    usagePercent={usagePercent}
                    totalFlashcards={totalFlashcards}
                />
            </motion.div>
        </AuthGuard>
    );
}
