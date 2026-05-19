"use client";

import { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { StudyItem, UserStats, VideoService } from "@/config/api";

export function usePlanData() {
    const { user, isAuthenticated } = useAuth();
    const [stats, setStats] = useState<UserStats | null>(null);
    const [studies, setStudies] = useState<StudyItem[]>([]);

    useEffect(() => {
        if (!isAuthenticated) return;

        let cancelled = false;

        Promise.all([VideoService.stats(), VideoService.listStudies()])
            .then(([statsData, studiesData]) => {
                if (cancelled) return;
                setStats(statsData);
                setStudies(studiesData.studies);
            })
            .catch(() => {
                if (cancelled) return;
                setStats(null);
                setStudies([]);
            });

        return () => {
            cancelled = true;
        };
    }, [isAuthenticated]);

    return useMemo(() => {
        const monthlyLimit = 100;
        const summaryUsage = isAuthenticated ? (stats?.total_videos ?? 0) : 0;
        const usagePercent = Math.min(100, (summaryUsage / monthlyLimit) * 100);
        const totalFlashcards = isAuthenticated
            ? studies.reduce((acc, study) => acc + study.flashcard_count, 0)
            : 0;
        const currentPlan: "Free" | "Pro" = user?.tier && user.tier >= 2 ? "Pro" : "Free";

        return {
            currentPlan,
            summaryUsage,
            monthlyLimit,
            usagePercent,
            totalFlashcards,
        };
    }, [isAuthenticated, stats, studies, user?.tier]);
}
