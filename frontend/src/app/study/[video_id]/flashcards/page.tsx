"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { BookOpen, CheckCircle2, ChevronLeft, Loader2, RotateCcw, Sparkles } from "lucide-react";
import { AuthGuard } from "@/features/auth";
import { Flashcard, Video, VideoService } from "@/config/api";
import { useToast } from "@/shared/hooks/useToast";
import { BaseCard, Button } from "@/shared/components/ui";

export default function FlashcardViewerPage() {
    const params = useParams<{ video_id: string }>();
    const videoId = params.video_id;
    const router = useRouter();
    const { showToast } = useToast();

    const [video, setVideo] = useState<Video | null>(null);
    const [flashcards, setFlashcards] = useState<Flashcard[]>([]);
    const [flippedIds, setFlippedIds] = useState<Set<number>>(new Set());
    const [isLoading, setIsLoading] = useState(true);
    const [isRestarting, setIsRestarting] = useState(false);

    const safeVideoId = typeof videoId === "string" ? videoId.trim() : "";

    const loadFlashcardsPage = useCallback(async (mountedRef: { value: boolean }) => {
        if (!safeVideoId) {
            if (mountedRef.value) {
                setIsLoading(false);
                showToast("Video inválido para carregar flashcards.", "error");
            }
            return;
        }

        try {
            const [videoData, cardsData] = await Promise.all([
                VideoService.get(safeVideoId),
                VideoService.getFlashcards(safeVideoId),
            ]);

            if (!mountedRef.value) return;
            setVideo(videoData);
            setFlashcards(cardsData.flashcards);
        } catch (error) {
            console.error("Failed to load flashcards page:", error);
            if (!mountedRef.value) return;
            showToast("Não foi possível carregar os flashcards.", "error");
        } finally {
            if (mountedRef.value) {
                setIsLoading(false);
            }
        }
    }, [safeVideoId, showToast]);

    useEffect(() => {
        const mountedRef = { value: true };
        loadFlashcardsPage(mountedRef);
        return () => {
            mountedRef.value = false;
        };
    }, [loadFlashcardsPage]);

    const viewedCount = flashcards.filter((card) => card.viewed).length;
    const isCompletedStudy = flashcards.length > 0 && viewedCount >= flashcards.length;
    const studyProgressPercent = flashcards.length > 0 ? (viewedCount / flashcards.length) * 100 : 0;

    const toggleCard = useCallback((id: number) => {
        const card = flashcards.find((item) => item.id === id);
        setFlippedIds((prev) => {
            const isOpening = !prev.has(id);
            if (isOpening && card && !card.viewed && safeVideoId) {
                VideoService.markFlashcardViewed(safeVideoId, id)
                    .then(() => {
                        setFlashcards((prevCards) => prevCards.map((item) => (item.id === id ? { ...item, viewed: true } : item)));
                    })
                    .catch((error) => {
                        console.error("Failed to mark flashcard as viewed:", error);
                    });
            }

            const next = new Set(prev);
            if (next.has(id)) {
                next.delete(id);
            } else {
                next.add(id);
            }
            return next;
        });
    }, [flashcards, safeVideoId]);

    const handleRestartSession = async () => {
        if (isRestarting || !safeVideoId) return;
        setIsRestarting(true);
        try {
            const data = await VideoService.restartFlashcardSession(safeVideoId);
            setFlashcards(data.flashcards);
            setFlippedIds(new Set());
            showToast("Sessão reiniciada.", "info");
        } catch (error) {
            console.error("Failed to restart flashcard session:", error);
            showToast("Não foi possível reiniciar a sessão.", "error");
        } finally {
            setIsRestarting(false);
        }
    };

    return (
        <AuthGuard>
            <div className="min-h-screen bg-white py-12">
                <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.6, ease: [0.2, 0, 0, 1] }}
                    className="max-w-6xl mx-auto px-6 space-y-12"
                >
                    <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-6 border-b border-slate-100">
                        <div className="flex items-center gap-5">
                            <button
                                onClick={() => router.push(`/study/${safeVideoId}`)}
                                className="p-2 rounded-xl text-slate-400 hover:text-slate-900 hover:bg-slate-50 transition-all group"
                            >
                                <ChevronLeft size={20} strokeWidth={1.5} className="group-hover:-translate-x-0.5 transition-transform" />
                            </button>
                            <div>
                                <h1 className="text-2xl font-bold tracking-tight text-slate-900 line-clamp-1 leading-tight">{video?.title || "Flashcards"}</h1>
                                <p className="text-sm text-slate-500 mt-1">Estudo Ativo por Flashcards</p>
                            </div>
                        </div>

                        <div className="flex flex-col gap-3 min-w-[240px]">
                            <div className="flex justify-between items-end">
                                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Progresso de Estudo</p>
                                <span className="text-[11px] font-bold text-slate-900">{viewedCount} / {flashcards.length}</span>
                            </div>
                            <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                                <motion.div
                                    className="h-full bg-brand-gradient origin-left"
                                    initial={{ scaleX: 0 }}
                                    animate={{ scaleX: studyProgressPercent / 100 }}
                                    transition={{ duration: 0.5, ease: "circOut" }}
                                />
                            </div>
                        </div>
                    </div>

                    <div className="flex items-center gap-3">
                        {flashcards.length > 0 && isCompletedStudy && (
                            <Button
                                onClick={handleRestartSession}
                                disabled={isRestarting}
                                variant="secondary"
                                size="sm"
                                className="rounded-xl px-4 py-2 border-slate-200"
                            >
                                {isRestarting ? <Loader2 className="size-3.5 animate-spin" /> : <RotateCcw size={14} className="mr-2" />}
                                Reiniciar Sessão
                            </Button>
                        )}
                    </div>

                    {isLoading ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                            {[1, 2, 3].map(i => (
                                <div key={i} className="h-64 rounded-3xl bg-slate-50/50 animate-pulse border border-slate-100" />
                            ))}
                        </div>
                    ) : flashcards.length === 0 ? (
                        <div className="text-center py-24 rounded-3xl bg-slate-50/30 border border-slate-100">
                            <div className="size-16 rounded-2xl bg-white border border-slate-100 flex items-center justify-center text-slate-300 mx-auto mb-6 shadow-sm">
                                <BookOpen size={24} strokeWidth={1.5} />
                            </div>
                            <h3 className="text-xl font-bold text-slate-900 mb-2">Nenhum flashcard gerado</h3>
                            <p className="text-sm text-slate-500 max-w-sm mx-auto mb-8">Comece a estudar este vídeo para gerar os flashcards automáticos.</p>
                            <Button onClick={() => router.push(`/study/${safeVideoId}`)} variant="outline">
                                Voltar ao Hub de Estudo
                            </Button>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3 pb-24">
                            <AnimatePresence mode="popLayout">
                                {flashcards.map((card, idx) => {
                                    const isFlipped = flippedIds.has(card.id);
                                    return (
                                        <motion.div
                                            key={card.id}
                                            initial={{ opacity: 0, y: 15 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            transition={{ duration: 0.5, delay: idx * 0.04 }}
                                            className="h-64 [perspective:1200px]"
                                        >
                                            <motion.button
                                                onClick={() => toggleCard(card.id)}
                                                animate={{ rotateY: isFlipped ? 180 : 0 }}
                                                transition={{ duration: 0.6, ease: [0.2, 0, 0, 1] }}
                                                style={{ transformStyle: "preserve-3d" }}
                                                className="relative h-full w-full rounded-2xl cursor-pointer ring-offset-4 focus-visible:ring-2 ring-slate-200"
                                            >
                                                {/* Front */}
                                                <div
                                                    style={{ backfaceVisibility: "hidden" }}
                                                    className="absolute inset-0 p-8 flex flex-col bg-slate-50/40 border border-slate-100 hover:border-slate-300 hover:bg-white transition-all rounded-2xl text-left"
                                                >
                                                    <div className="flex items-center justify-between mb-6">
                                                        <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Pergunta #{idx + 1}</span>
                                                        {card.viewed && <CheckCircle2 size={14} className="text-emerald-500" />}
                                                    </div>
                                                    <p className="text-lg font-bold leading-tight tracking-tight text-slate-900 line-clamp-4">{card.question}</p>
                                                    <div className="mt-auto flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-slate-300">
                                                        <span>Revelar Resposta</span>
                                                    </div>
                                                </div>

                                                {/* Back */}
                                                <div
                                                    style={{ backfaceVisibility: "hidden", transform: "rotateY(180deg)" }}
                                                    className="absolute inset-0 rounded-2xl bg-brand-gradient text-[#f3f1ff] p-8 flex flex-col text-left shadow-2xl shadow-[#1c1a48]/20"
                                                >
                                                    <div className="flex items-center justify-between mb-6">
                                                        <span className="text-[10px] font-bold uppercase tracking-widest text-[#d6d3ff]/40">Resposta Direta</span>
                                                        <Sparkles size={14} className="text-[#d6d3ff]/20" />
                                                    </div>
                                                    <div className="overflow-y-auto pr-1 custom-scrollbar">
                                                        <p className="text-base font-medium leading-relaxed">{card.answer}</p>
                                                    </div>
                                                    <div className="mt-auto pt-4 border-t border-white/10 text-[10px] font-bold uppercase tracking-widest text-[#d6d3ff]/30">
                                                        Clique para voltar
                                                    </div>
                                                </div>
                                            </motion.button>
                                        </motion.div>
                                    );
                                })}
                            </AnimatePresence>
                        </div>
                    )}
                </motion.div>
            </div>
        </AuthGuard>
    );
}
