"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { BookOpen, CheckCircle2, ChevronLeft, Loader2, RotateCcw, Sparkles } from "lucide-react";
import { AuthGuard } from "@/features/auth";
import { Flashcard, Video, VideoService } from "@/config/api";
import { useToast } from "@/shared/hooks/useToast";
import { Button } from "@/shared/components/ui";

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
                showToast("Video invalido para carregar flashcards.", "error");
            }
            return;
        }

        try {
            const [videoData, flashcardData] = await Promise.all([
                VideoService.get(safeVideoId),
                VideoService.getFlashcards(safeVideoId).catch(() => ({ flashcards: [] as Flashcard[] })),
            ]);

            if (!mountedRef.value) return;
            setVideo(videoData);
            setFlashcards(flashcardData.flashcards);
        } catch (error) {
            console.error("Failed to load flashcards page:", error);
            if (!mountedRef.value) return;
            showToast("Nao foi possivel carregar os flashcards.", "error");
        } finally {
            if (mountedRef.value) setIsLoading(false);
        }
    }, [safeVideoId, showToast]);

    useEffect(() => {
        const mountedRef = { value: true };
        loadFlashcardsPage(mountedRef);
        return () => { mountedRef.value = false; };
    }, [loadFlashcardsPage]);

    const viewedCount = flashcards.filter((c) => c.viewed).length;
    const studyProgressPercent = flashcards.length > 0 ? (viewedCount / flashcards.length) * 100 : 0;
    const isCompletedStudy = viewedCount === flashcards.length && flashcards.length > 0;

    const toggleCard = useCallback((id: number) => {
        if (!safeVideoId) return;
        setFlippedIds((prev) => {
            if (prev.has(id)) {
                const next = new Set(prev);
                next.delete(id);
                return next;
            }
            const next = new Set(prev);
            next.add(id);
            VideoService.markFlashcardViewed(safeVideoId, id)
                .then((updated) => {
                    setFlashcards((prevCards) =>
                        prevCards.map((c) => (c.id === id ? { ...c, viewed: updated.viewed } : c))
                    );
                })
                .catch(() => {
                    // silencioso — não bloqueia a UI
                });
            return next;
        });
    }, [safeVideoId]);

    const handleRestartSession = async () => {
        if (isRestarting || !safeVideoId) return;
        setIsRestarting(true);
        try {
            const data = await VideoService.restartFlashcardSession(safeVideoId);
            setFlashcards(data.flashcards);
            setFlippedIds(new Set());
            showToast("Sessao reiniciada.", "info");
        } catch (error) {
            console.error("Failed to restart flashcard session:", error);
            showToast("Nao foi possivel reiniciar a sessao.", "error");
        } finally {
            setIsRestarting(false);
        }
    };

    return (
        <AuthGuard>
            <div className="min-h-screen bg-[#e8f4f8] py-12">
                <div className="max-w-6xl mx-auto px-6 space-y-12">
                    <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-6 border-b-3 border-[#1a1a2e]">
                        <div className="flex items-center gap-5">
                            <button
                                onClick={() => router.push(`/study/${safeVideoId}`)}
                                className="p-2.5 bg-white border-2 border-[#1a1a2e] text-[#888888] hover:text-[#1a1a2e] transition-all hover:bg-[#e8f4f8]"
                            >
                                <ChevronLeft size={16} strokeWidth={2.5} />
                            </button>
                            <div>
                                <h1 className="font-['Press_Start_2P'] text-sm text-[#1a1a2e] line-clamp-1 leading-tight tracking-normal">{video?.title || "FLASHCARDS"}</h1>
                                <p className="font-['Press_Start_2P'] text-[7px] text-[#888888] mt-1 tracking-normal">SISTEMA DE REPETICAO</p>
                            </div>
                        </div>

                        <div className="flex flex-col gap-3 min-w-[240px]">
                            <div className="flex justify-between items-end">
                                <p className="font-['Press_Start_2P'] text-[6px] text-[#888888] tracking-normal">PROGRESSO</p>
                                <span className="font-['Press_Start_2P'] text-[8px] text-[#1a1a2e]">{viewedCount} / {flashcards.length}</span>
                            </div>
                            <div className="pixel-progress">
                                <div className="pixel-progress-fill" style={{ width: `${studyProgressPercent}%` }} />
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
                            >
                                {isRestarting ? <Loader2 className="size-3.5 animate-spin" /> : <RotateCcw size={14} strokeWidth={2.5} />}
                                REINICIAR
                            </Button>
                        )}
                    </div>

                    {isLoading ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                            {[1, 2, 3].map(i => (
                                <div key={i} className="h-64 bg-white border-3 border-[#1a1a2e] animate-pixel-shimmer" />
                            ))}
                        </div>
                    ) : flashcards.length === 0 ? (
                        <div className="text-center py-24 bg-white border-3 border-[#1a1a2e] shadow-[4px_4px_0_#1a1a2e]">
                            <div className="size-16 bg-white border-3 border-[#1a1a2e] flex items-center justify-center text-[#888888] mx-auto mb-6 shadow-[3px_3px_0_#1a1a2e]">
                                <BookOpen size={24} strokeWidth={2} />
                            </div>
                            <h3 className="font-['Press_Start_2P'] text-[10px] text-[#1a1a2e] mb-2 tracking-normal">NENHUM CARD DISPONIVEL</h3>
                            <p className="font-['VT323'] text-xl text-[#888888] max-w-sm mx-auto mb-8">Processe o video para gerar flashcards.</p>
                            <Button onClick={() => router.push(`/study/${safeVideoId}`)} variant="outline">
                                VOLTAR
                            </Button>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3 pb-24">
                            <AnimatePresence mode="popLayout">
                                {flashcards.map((card, idx) => {
                                    const isFlipped = flippedIds.has(card.id);
                                    return (
                                        <div
                                            key={card.id}
                                            className="h-64"
                                        >
                                            <button
                                                onClick={() => toggleCard(card.id)}
                                                style={{ perspective: "1200px" }}
                                                className="relative h-full w-full cursor-pointer text-left"
                                            >
                                                <div
                                                    style={{ transform: isFlipped ? "rotateY(180deg)" : "rotateY(0deg)", transformStyle: "preserve-3d", transition: "transform 0.3s step-end" }}
                                                    className="relative h-full w-full"
                                                >
                                                    {/* Front */}
                                                    <div
                                                        style={{ backfaceVisibility: "hidden" }}
                                                        className="absolute inset-0 p-8 flex flex-col bg-white border-3 border-[#1a1a2e] shadow-[4px_4px_0_#1a1a2e]"
                                                    >
                                                        <div className="flex items-center justify-between mb-6">
                                                            <span className="font-['Press_Start_2P'] text-[6px] text-[#888888] tracking-normal">PERGUNTA #{idx + 1}</span>
                                                            {card.viewed && <CheckCircle2 size={14} className="text-[#00cc44]" strokeWidth={2.5} />}
                                                        </div>
                                                        <p className="font-['Press_Start_2P'] text-[9px] leading-tight text-[#1a1a2e] line-clamp-4 tracking-normal">{card.question}</p>
                                                        <div className="mt-auto flex items-center gap-2 font-['Press_Start_2P'] text-[6px] text-[#888888] tracking-normal">
                                                            <span>VIRAR CARD</span>
                                                            <span className="text-[#0055ff] pixel-blink">&gt;</span>
                                                        </div>
                                                    </div>

                                                    {/* Back */}
                                                    <div
                                                        style={{ backfaceVisibility: "hidden", transform: "rotateY(180deg)" }}
                                                        className="absolute inset-0 bg-[#0055ff] border-3 border-[#1a1a2e] shadow-[4px_4px_0_#1a1a2e] text-white p-8 flex flex-col"
                                                    >
                                                        <div className="flex items-center justify-between mb-6">
                                                            <span className="font-['Press_Start_2P'] text-[6px] text-white/70 tracking-normal">RESPOSTA</span>
                                                            <Sparkles size={14} className="text-white/50" strokeWidth={2.5} />
                                                        </div>
                                                        <div className="overflow-y-auto pr-1 custom-scrollbar">
                                                            <p className="font-['VT323'] text-xl leading-tight">{card.answer}</p>
                                                        </div>
                                                        <div className="mt-auto pt-4 border-t-2 border-white/20 font-['Press_Start_2P'] text-[6px] text-white/50 tracking-normal">
                                                            CLIQUE PARA VOLTAR
                                                        </div>
                                                    </div>
                                                </div>
                                            </button>
                                        </div>
                                    );
                                })}
                            </AnimatePresence>
                        </div>
                    )}
                </div>
            </div>
        </AuthGuard>
    );
}