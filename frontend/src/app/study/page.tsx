"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { motion } from "framer-motion";
import { AlertCircle, BookOpen, Calendar, Clock, Loader2, Play, RefreshCw, Search, Zap } from "lucide-react";
import { AuthGuard } from "@/features/auth";
import { StudyGenerationStatus, StudyItem, VideoService } from "@/config/api";
import { BaseCard, Button } from "@/shared/components/ui";
import { useToast } from "@/shared/hooks/useToast";

const STUDY_STAGE_LABELS: Record<string, string> = {
    pending: "Pendente",
    generating: "Gerando",
    completed: "Pronto",
    failed: "Falha",
};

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
            showToast("Não foi possível carregar os estudos.", "error");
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
            showToast("Geração de estudos iniciada.", "info");
            await fetchStudyStatus(videoId);
        } catch (error) {
            console.error("Failed to retry flashcard generation:", error);
            showToast("Não foi possível reiniciar a geração.", "error");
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
            // Se o status ainda é 'not_started' ou 'pending', mas veio na lista de estudos, 
            // assumimos que é um estudo válido recém-criado.
            const isNew = !status || status.status === "not_started";

            return hasContent || isGenerating || isCompleted || isFailed || isNew;
        })
        .filter((study) => study.title.toLowerCase().includes(searchTerm.toLowerCase()));

    return (
        <AuthGuard>
            <div className="space-y-12 py-4">
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-slate-100">
                    <div className="space-y-1">
                        <h1 className="text-3xl font-bold tracking-tight text-slate-900">Sessões de Estudo</h1>
                        <p className="text-sm text-slate-500">Revise seus vídeos com flashcards e simulados inteligentes.</p>
                    </div>

                    <div className="flex flex-col sm:flex-row items-center gap-4 w-full md:w-auto">
                        <div className="relative group w-full sm:w-80">
                            <Search className="size-4 absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-slate-900 transition-colors" />
                            <input
                                type="text"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                placeholder="Buscar nos meus estudos..."
                                className="h-11 w-full pl-11 pr-4 rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-slate-300 focus:outline-none transition-all text-sm font-medium"
                            />
                        </div>
                        <div className="h-11 px-5 rounded-xl bg-slate-100 border border-slate-200 text-slate-900 text-[10px] font-bold uppercase tracking-widest flex items-center gap-2">
                            TOTAL: {studies.length}
                        </div>
                    </div>
                </div>

                {isLoading ? (
                    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                        {[1, 2, 3].map((i) => <div key={i} className="h-64 rounded-2xl bg-slate-50 animate-pulse border border-slate-100" />)}
                    </div>
                ) : filtered.length === 0 ? (
                    <div className="py-24 text-center rounded-3xl bg-slate-50/30 border border-slate-100 border-dashed">
                        <div className="size-16 rounded-2xl bg-white border border-slate-100 flex items-center justify-center text-slate-300 mx-auto mb-6 shadow-sm">
                            <BookOpen size={24} strokeWidth={1.5} />
                        </div>
                        <h3 className="text-xl font-bold text-slate-900 mb-2">Nenhum estudo encontrado</h3>
                        <p className="text-sm text-slate-500 max-w-xs mx-auto">
                            Gere materiais de estudo a partir dos seus resumos para começar seu aprendizado.
                        </p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                        {filtered.map((study, idx) => {
                            const status = statusMap[study.video_id];
                            const isGenerating = status?.status === "generating";
                            const isFailed = status?.status === "failed";
                            const canOpenStudy = !isGenerating;

                            let statusLabel = "";
                            let progressPercent = 0;

                            if (isGenerating) {
                                if (status.flashcards_status === "generating") {
                                    statusLabel = "Flashcards...";
                                    progressPercent = 30;
                                } else if (status.quiz_status === "generating") {
                                    statusLabel = "Quiz...";
                                    progressPercent = 70;
                                } else {
                                    statusLabel = "Iniciando...";
                                    progressPercent = 10;
                                }
                            }

                            return (
                                <motion.div
                                    key={study.video_id}
                                    initial={{ opacity: 0, y: 15 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: idx * 0.05, duration: 0.5, ease: [0.2, 0, 0, 1] }}
                                    onClick={() => canOpenStudy && router.push(`/study/${study.video_id}`)}
                                    className={`group flex flex-col ${canOpenStudy ? "cursor-pointer" : "cursor-default"}`}
                                >
                                    <div className="relative aspect-video w-full overflow-hidden rounded-2xl bg-slate-100 mb-4 border border-slate-100 transition-all group-hover:border-slate-200 group-hover:shadow-sm">
                                        <Image
                                            src={`https://img.youtube.com/vi/${study.video_id}/hqdefault.jpg`}
                                            alt={study.title}
                                            fill
                                            className={`object-cover transition-transform duration-700 ${isGenerating ? "opacity-50 grayscale" : "group-hover:scale-105"}`}
                                        />

                                        <div className="absolute top-3 left-3 flex gap-2">
                                            <div className="px-2 py-1 rounded-lg bg-white/90 backdrop-blur-md border border-slate-200 text-[10px] font-bold text-slate-900 shadow-sm">
                                                {Math.floor(study.duration / 60)}:{String(Math.floor(study.duration % 60)).padStart(2, "0")}
                                            </div>
                                            {isGenerating && (
                                                <div className="px-2 py-1 rounded-lg bg-slate-900 text-white text-[10px] font-bold flex items-center gap-1.5 shadow-lg shadow-slate-200/50">
                                                    <Loader2 size={10} className="animate-spin" />
                                                    GERANDO
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    <div className="flex flex-col space-y-3">
                                        <h3 className="text-base font-bold text-slate-900 leading-snug line-clamp-2 min-h-[2.5rem] group-hover:text-slate-700 transition-colors">
                                            {study.title}
                                        </h3>

                                        {isGenerating ? (
                                            <div className="space-y-2">
                                                <div className="flex items-center justify-between">
                                                    <span className="text-[10px] font-bold text-accent uppercase tracking-wider">{statusLabel}</span>
                                                    <span className="text-[10px] font-bold text-slate-400">{progressPercent}%</span>
                                                </div>
                                                <div className="h-1 w-full rounded-full bg-slate-100 overflow-hidden">
                                                    <motion.div
                                                        className="h-full bg-accent"
                                                        initial={{ width: 0 }}
                                                        animate={{ width: `${progressPercent}%` }}
                                                        transition={{ duration: 0.4 }}
                                                    />
                                                </div>
                                            </div>
                                        ) : isFailed ? (
                                            <div className="flex items-center justify-between">
                                                <span className="text-[10px] font-bold text-rose-500 uppercase tracking-wider">Falha na geração</span>
                                                <Button
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        void handleRetryGeneration(study.video_id);
                                                    }}
                                                    disabled={retryingVideoId === study.video_id}
                                                    variant="secondary"
                                                    size="sm"
                                                    className="h-8 px-3 rounded-lg border-rose-100 text-rose-600"
                                                >
                                                    Tentar de novo
                                                </Button>
                                            </div>
                                        ) : (
                                            <div className="flex items-center justify-between">
                                                <div className="flex items-center gap-2">
                                                    <span className={`size-1.5 rounded-full ${study.completed ? "bg-emerald-500" : "bg-accent animate-pulse"}`} />
                                                    <span className={`text-[10px] font-bold uppercase tracking-wider ${study.completed ? "text-slate-400" : "text-slate-900"}`}>
                                                        {study.completed ? "Revisado" : `${study.pending_cards} Pendentes`}
                                                    </span>
                                                </div>
                                                <div className="text-[10px] font-bold text-slate-300 uppercase tracking-widest bg-slate-50 px-2 py-0.5 rounded-md">
                                                    {study.flashcard_count} CARDS
                                                </div>
                                            </div>
                                        )}

                                        {!isGenerating && !isFailed && (
                                            <div className="flex items-center gap-3 pt-2 border-t border-slate-50">
                                                <div className="flex items-center gap-1.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                                                    <Calendar size={12} strokeWidth={1.5} />
                                                    {(study.flashcards_created_at || study.video_created_at)
                                                        ? new Date(study.flashcards_created_at || study.video_created_at).toLocaleDateString("pt-BR")
                                                        : "--/--/----"}
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                </motion.div>
                            );
                        })}
                    </div>
                )}
            </div>
        </AuthGuard>
    );
}
