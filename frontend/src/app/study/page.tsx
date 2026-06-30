"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { BookOpen, Calendar, Loader2, Search, CheckCircle2, XCircle, Timer, Flame, Zap, Sparkles, ScrollText } from "lucide-react";
import { AuthGuard } from "@/features/auth";
import { StudyGenerationStatus, StudyItem, VideoService } from "@/config/api";
import { Button } from "@/shared/components/ui";
import { useToast } from "@/shared/hooks/useToast";
import { BaseCard } from "@/shared/components/ui";

export default function EstudosPage() {
    const router = useRouter();
    const { showToast } = useToast();
    const [studies, setStudies] = useState<StudyItem[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState("");
    const [retryingVideoId, setRetryingVideoId] = useState<string | null>(null);
    const [statusMap, setStatusMap] = useState<Record<string, StudyGenerationStatus>>({});

    const studiesRef = useRef<StudyItem[]>([]);
    const statusMapRef = useRef<Record<string, StudyGenerationStatus>>({});
    const pollInProgressRef = useRef(false);
    const inFlightStatusRef = useRef(new Set<string>());
    const isUnmountedRef = useRef(false);

    const fetchStudies = useCallback(async () => {
        try {
            const data = await VideoService.listStudies();
            if (isUnmountedRef.current) return;
            setStudies(data.studies);

            const ids = data.studies.map((s) => s.video_id);
            if (ids.length) {
                const statuses = await Promise.allSettled(ids.map((id) => VideoService.getStudyStatus(id)));
                if (!isUnmountedRef.current) {
                    setStatusMap((prev) => {
                        const nextMap = { ...prev };
                        statuses.forEach((result, idx) => {
                            if (result.status === "fulfilled") {
                                nextMap[ids[idx]] = result.value;
                            }
                        });
                        return nextMap;
                    });
                }
            }
        } catch (error) {
            console.error("Failed to load studies:", error);
            if (isUnmountedRef.current) return;
            showToast("NAO FOI POSSIVEL CARREGAR OS ESTUDOS.", "error");
        } finally {
            if (!isUnmountedRef.current) {
                setIsLoading(false);
            }
        }
    }, [showToast]);

    const fetchStudyStatus = useCallback(async (videoId: string) => {
        if (inFlightStatusRef.current.has(videoId)) return;
        inFlightStatusRef.current.add(videoId);

        try {
            const status = await VideoService.getStudyStatus(videoId);
            if (isUnmountedRef.current) return;

            setStatusMap((prev) => ({ ...prev, [videoId]: status }));

            if (status.status === "completed") {
                await fetchStudies();
            }
        } catch (error) {
            console.error(`Failed to fetch study status for ${videoId}:`, error);
        } finally {
            inFlightStatusRef.current.delete(videoId);
        }
    }, [fetchStudies]);

    useEffect(() => {
        isUnmountedRef.current = false;
        fetchStudies();

        const pollGeneratingStudies = async () => {
            if (pollInProgressRef.current) return;

            const generatingIds = studiesRef.current
                .map((study) => study.video_id)
                .filter((id) => statusMapRef.current[id]?.status === "generating");

            if (!generatingIds.length) return;

            pollInProgressRef.current = true;
            try {
                await Promise.allSettled(generatingIds.map((id) => fetchStudyStatus(id)));
            } finally {
                pollInProgressRef.current = false;
            }
        };

        const interval = setInterval(pollGeneratingStudies, 2500);

        return () => {
            isUnmountedRef.current = true;
            clearInterval(interval);
        };
    }, [fetchStudies, fetchStudyStatus]);

    useEffect(() => {
        studiesRef.current = studies;
    }, [studies]);

    useEffect(() => {
        statusMapRef.current = statusMap;
    }, [statusMap]);

    const handleRetryGeneration = async (videoId: string) => {
        if (retryingVideoId) return;

        setRetryingVideoId(videoId);
        try {
            const status = await VideoService.generateStudy(videoId);
            setStatusMap((prev) => ({ ...prev, [videoId]: status }));
            showToast("GERACAO DE ESTUDOS INICIADA.", "info");
            await fetchStudyStatus(videoId);
        } catch (error) {
            console.error("Failed to retry flashcard generation:", error);
            showToast("NAO FOI POSSIVEL REINICIAR A GERACAO.", "error");
        } finally {
            setRetryingVideoId(null);
        }
    };

    const filtered = studies
        .filter((study) => {
            const status = statusMap[study.video_id];

            const hasContent = study.flashcard_count > 0 || study.quiz_count > 0;
            const isGenerating = status?.status === "generating";
            const isCompleted = status?.status === "completed";
            const isFailed = status?.status === "failed";
            const isNew = !status || status.status === "not_started";

            return hasContent || isGenerating || isCompleted || isFailed || isNew;
        })
        .filter((study) => study.title.toLowerCase().includes(searchTerm.toLowerCase()));

    return (
        <AuthGuard>
            <div className="space-y-8 py-4">
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-6 border-b-3 border-[#1a1a2e]">
                    <div className="space-y-1">
                        <h1 className="font-['Press_Start_2P'] text-lg text-[#1a1a2e] tracking-normal">MISSOES</h1>
                        <p className="font-['VT323'] text-xl text-[#888888]">Complete missoes e ganhe experiencia.</p>
                    </div>

                    <div className="flex flex-col sm:flex-row items-center gap-4 w-full md:w-auto">
                        <div className="relative group w-full sm:w-72">
                            <Search className="size-4 absolute left-4 top-1/2 -translate-y-1/2 text-[#888888]" strokeWidth={2.5} />
                            <input
                                type="text"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                placeholder="BUSCAR..."
                                className="h-11 w-full pl-11 pr-4 bg-[#e8f4f8] border-2 border-[#1a1a2e] focus:bg-white focus:outline-none transition-all font-['VT323'] text-lg"
                            />
                        </div>
                        <div className="h-11 px-5 bg-[#e8f4f8] border-2 border-[#1a1a2e] text-[#1a1a2e] font-['Press_Start_2P'] text-[7px] flex items-center gap-2">
                            TOTAL: {studies.length}
                        </div>
                    </div>
                </div>

                {isLoading ? (
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                        {[1, 2, 3].map((i) => (
                            <div key={i} className="flex flex-col gap-4">
                                <div className="aspect-video w-full border-3 border-[#1a1a2e] bg-[#e8f4f8] animate-pixel-shimmer" />
                                <div className="space-y-3 px-1">
                                    <div className="h-5 w-3/4 bg-[#e8f4f8] border-2 border-[#1a1a2e] animate-pixel-shimmer" />
                                    <div className="h-5 w-1/2 bg-[#e8f4f8] border-2 border-[#1a1a2e] animate-pixel-shimmer" />
                                </div>
                            </div>
                        ))}
                    </div>
                ) : filtered.length === 0 ? (
                    <div className="py-24 text-center">
                        <div className="size-16 bg-white border-3 border-[#1a1a2e] flex items-center justify-center text-[#0066ff] mx-auto mb-6 shadow-[3px_3px_0_#1a1a2e]">
                            <BookOpen size={24} strokeWidth={2} />
                        </div>
                        <h3 className="font-['Press_Start_2P'] text-[10px] text-[#1a1a2e] mb-2 tracking-normal">NENHUMA MISSAO ATIVA</h3>
                        <p className="font-['VT323'] text-xl text-[#888888] max-w-xs mx-auto">
                            Processe um video para gerar novas missoes.
                        </p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                        {filtered.map((study, idx) => {
                            const status = statusMap[study.video_id];
                            const isGenerating = status?.status === "generating";
                            const isFailed = status?.status === "failed";
                            const isCompleted = status?.status === "completed";
                            const canOpenStudy = !isGenerating;

                            let statusLabel = "";
                            let progressPercent = 0;

                            if (isGenerating) {
                                if (status.flashcards_status === "generating") {
                                    statusLabel = "GERANDO FLASHCARDS...";
                                    progressPercent = 30;
                                } else if (status.quiz_status === "generating") {
                                    statusLabel = "GERANDO QUIZ...";
                                    progressPercent = 70;
                                } else {
                                    statusLabel = "INICIANDO...";
                                    progressPercent = 10;
                                }
                            }

                            return (
                                <div
                                    key={study.video_id}
                                    onClick={() => canOpenStudy && router.push(`/study/${study.video_id}`)}
                                    className={canOpenStudy ? "cursor-pointer" : "cursor-default"}
                                >
                                    <BaseCard className="flex flex-col gap-4 p-4 overflow-hidden">
                                        <div className="relative aspect-video w-full overflow-hidden bg-[#e8f4f8] border-2 border-[#1a1a2e] pixel-thumbnail-wrapper">
                                            <Image
                                                src={`https://img.youtube.com/vi/${study.video_id}/hqdefault.jpg`}
                                                alt={study.title}
                                                fill
                                                className={`object-cover transition-opacity pixel-image ${isGenerating ? "opacity-50 grayscale" : ""}`}
                                            />

                                            <div className="absolute top-3 left-3">
                                                <div className="px-2 py-1 bg-white border-2 border-[#1a1a2e] font-['Press_Start_2P'] text-[6px] text-[#1a1a2e] flex items-center gap-1.5">
                                                    <Timer size={8} strokeWidth={2.5} />
                                                    {Math.floor(study.duration / 60)}:{String(Math.floor(study.duration % 60)).padStart(2, "0")}
                                                </div>
                                            </div>

                                            <div className="absolute top-3 right-3">
                                                {isGenerating ? (
                                                    <div className="px-2 py-1 bg-[#1a1a2e] text-white font-['Press_Start_2P'] text-[6px] flex items-center gap-1.5">
                                                        <Loader2 size={8} className="animate-spin" />
                                                        GERANDO
                                                    </div>
                                                ) : isFailed ? (
                                                    <div className="px-2 py-1 bg-[#ff0044] text-white font-['Press_Start_2P'] text-[6px] flex items-center gap-1.5">
                                                        <XCircle size={8} />
                                                        FALHA
                                                    </div>
                                                ) : isCompleted ? (
                                                    <div className="px-2 py-1 bg-[#00cc44] text-white font-['Press_Start_2P'] text-[6px] flex items-center gap-1.5">
                                                        <CheckCircle2 size={8} />
                                                        COMPLETO
                                                    </div>
                                                ) : null}
                                            </div>
                                        </div>

                                        <div className="flex flex-col space-y-3">
                                            <h3 className="font-['Press_Start_2P'] text-[8px] text-[#1a1a2e] leading-snug line-clamp-2 min-h-[2.5rem] tracking-normal">
                                                {study.title}
                                            </h3>

                                            {isGenerating ? (
                                                <div className="space-y-2">
                                                    <div className="flex items-center justify-between">
                                                        <span className="font-['Press_Start_2P'] text-[6px] text-[#0066ff]">{statusLabel}</span>
                                                        <span className="font-['Press_Start_2P'] text-[6px] text-[#888888]">{progressPercent}%</span>
                                                    </div>
                                                    <div className="pixel-progress">
                                                        <div className="pixel-progress-fill pixel-progress-blue" style={{ width: `${progressPercent}%` }} />
                                                    </div>
                                                </div>
                                            ) : isFailed ? (
                                                <div className="flex items-center justify-between">
                                                    <span className="font-['Press_Start_2P'] text-[6px] text-[#ff0044]">FALHA NA GERACAO</span>
                                                    <Button
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            void handleRetryGeneration(study.video_id);
                                                        }}
                                                        disabled={retryingVideoId === study.video_id}
                                                        variant="outline"
                                                        size="xs"
                                                    >
                                                        TENTAR NOVAMENTE
                                                    </Button>
                                                </div>
                                            ) : (
                                                <div className="flex items-center justify-between">
                                                    <div className="flex items-center gap-2">
                                                        <span className={`size-2 border border-[#1a1a2e] ${study.completed ? "bg-[#00cc44]" : "bg-[#0066ff] animate-pulse"}`} />
                                                        <span className={`font-['Press_Start_2P'] text-[6px] ${study.completed ? "text-[#888888]" : "text-[#1a1a2e]"}`}>
                                                            {study.completed ? "REVISADO" : `${study.pending_cards} PENDENTES`}
                                                        </span>
                                                    </div>
                                                    <div className="font-['Press_Start_2P'] text-[6px] text-[#888888] bg-[#e8f4f8] border border-[#1a1a2e] px-2 py-1 flex items-center gap-1">
                                                        <ScrollText size={8} strokeWidth={2.5} />
                                                        {study.flashcard_count} CARDS
                                                    </div>
                                                </div>
                                            )}

                                            {!isGenerating && !isFailed && (
                                                <div className="flex items-center gap-4 pt-2 border-t-2 border-[#e8f4f8]">
                                                    <div className="flex items-center gap-1 font-['Press_Start_2P'] text-[6px] text-[#888888]">
                                                        <Calendar size={8} strokeWidth={2.5} />
                                                        {(study.flashcards_created_at || study.video_created_at)
                                                            ? new Date(study.flashcards_created_at || study.video_created_at).toLocaleDateString("pt-BR")
                                                            : "--/--/----"}
                                                    </div>
                                                    {isCompleted && (
                                                        <div className="flex items-center gap-1 font-['Press_Start_2P'] text-[6px] text-[#00cc44]">
                                                            <Zap size={8} className="fill-[#00cc44]" />
                                                            PRONTO
                                                        </div>
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    </BaseCard>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
        </AuthGuard>
    );
}