"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { BookOpen, ChevronLeft, HelpCircle, Loader2, Play, RotateCcw, Sparkles } from "lucide-react";
import { AuthGuard } from "@/features/auth";
import { StudyGenerationStatus, StudyItem, Video, VideoService } from "@/config/api";
import { useToast } from "@/shared/hooks/useToast";
import { Button } from "@/shared/components/ui";

export default function StudyHubPage() {
    const params = useParams<{ video_id: string }>();
    const videoId = params.video_id;
    const router = useRouter();
    const { showToast } = useToast();

    const [video, setVideo] = useState<Video | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isStartingGeneration, setIsStartingGeneration] = useState(false);
    const [studyStatus, setStudyStatus] = useState<StudyGenerationStatus | null>(null);
    const [flashcardCount, setFlashcardCount] = useState(0);
    const [quizCount, setQuizCount] = useState(0);

    const [studyItem, setStudyItem] = useState<StudyItem | null>(null);

    const safeVideoId = typeof videoId === "string" ? videoId.trim() : "";

    const loadPageData = useCallback(async (mountedRef: { value: boolean }) => {
        if (!safeVideoId) return;

        try {
            const [videoData, statusData, studiesData] = await Promise.all([
                VideoService.get(safeVideoId),
                VideoService.getStudyStatus(safeVideoId),
                VideoService.listStudies(),
            ]);

            if (!mountedRef.value) return;
            setVideo(videoData);
            setStudyStatus(statusData);

            const study = studiesData.studies.find((s) => s.video_id === safeVideoId);
            if (study) {
                setStudyItem(study);
                setFlashcardCount(study.flashcard_count);
                setQuizCount(study.quiz_count);
            }
        } catch (error) {
            console.error("Failed to load study hub data:", error);
            if (!mountedRef.value) return;
            showToast("NAO FOI POSSIVEL CARREGAR OS DADOS.", "error");
        } finally {
            if (mountedRef.value) {
                setIsLoading(false);
            }
        }
    }, [safeVideoId, showToast]);

    useEffect(() => {
        const mountedRef = { value: true };
        loadPageData(mountedRef);

        let interval: NodeJS.Timeout | null = null;
        if (studyStatus?.status === "generating") {
            interval = setInterval(async () => {
                try {
                    const status = await VideoService.getStudyStatus(safeVideoId);
                    if (mountedRef.value) {
                        setStudyStatus(status);
                        if (status.status === "completed") {
                            loadPageData(mountedRef);
                            clearInterval(interval!);
                        }
                    }
                } catch (e) {
                    console.error("Polling failed:", e);
                }
            }, 3000);
        }

        return () => {
            mountedRef.value = false;
            if (interval) clearInterval(interval);
        };
    }, [loadPageData, studyStatus?.status, safeVideoId]);

    const handleGenerate = async () => {
        if (isStartingGeneration || !safeVideoId || studyStatus?.status === "generating") return;

        setIsStartingGeneration(true);
        try {
            const data = await VideoService.generateStudy(safeVideoId);
            setStudyStatus(data);
            showToast("GERACAO DE ESTUDOS INICIADA.", "info");
        } catch (error) {
            console.error("Failed to generate studies:", error);
            showToast("FALHA AO INICIAR GERACAO.", "error");
        } finally {
            setIsStartingGeneration(false);
        }
    };

    const isGenerating = studyStatus?.status === "generating";
    const isFailed = studyStatus?.status === "failed";
    const hasFlashcards = flashcardCount > 0 || studyStatus?.flashcards_status === "completed";
    const hasQuiz = quizCount > 0 || studyStatus?.quiz_status === "completed";

    return (
        <AuthGuard>
            <div className="min-h-screen bg-white py-12">
                <div className="space-y-12 max-w-5xl mx-auto px-6">
                    <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-6 border-b-3 border-[#1a1a2e]">
                        <div className="flex items-center gap-5">
                            <button
                                onClick={() => router.push('/study')}
                                className="p-2.5 bg-white border-2 border-[#1a1a2e] text-[#888888] hover:text-[#1a1a2e] transition-all hover:bg-[#e8f4f8]"
                            >
                                <ChevronLeft size={16} strokeWidth={2.5} />
                            </button>
                            <div>
                                <h1 className="font-['Press_Start_2P'] text-sm md:text-base text-[#1a1a2e] leading-tight tracking-normal">{video?.title || "MISSOES"}</h1>
                                <p className="font-['Press_Start_2P'] text-[7px] text-[#888888] mt-1 flex items-center gap-2 tracking-normal">
                                    <Sparkles size={10} className="text-[#0055ff]" strokeWidth={2.5} />
                                    HUB DE MISSOES
                                </p>
                            </div>
                        </div>

                        {(hasFlashcards || hasQuiz) && !isGenerating && (
                            <Button
                                onClick={handleGenerate}
                                disabled={isStartingGeneration}
                                variant="outline"
                                size="sm"
                            >
                                {isStartingGeneration ? <Loader2 className="size-3 animate-spin" /> : <RotateCcw size={12} strokeWidth={2.5} />}
                                REFRESH
                            </Button>
                        )}
                    </div>

                    {/* Status Section */}
                    <AnimatePresence mode="wait">
                        {(isGenerating || isFailed) && (
                            <div className="p-8 bg-white border-3 border-[#1a1a2e] shadow-[4px_4px_0_#1a1a2e]">
                                <div className="space-y-6">
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-3">
                                            {isGenerating ? (
                                                <div className="size-2 bg-[#0066ff] animate-pixel-pulse" />
                                            ) : (
                                                <div className="size-2 bg-[#ff0044]" />
                                            )}
                                            <h3 className="font-['Press_Start_2P'] text-[7px] text-[#888888] tracking-normal">
                                                {isGenerating ? "GERANDO CONTEUDO" : "ERRO NA GERACAO"}
                                            </h3>
                                        </div>
                                        {isGenerating && <Loader2 size={14} className="animate-spin text-[#888888]" />}
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        {[
                                            { label: "FLASHCARDS", status: studyStatus?.flashcards_status, icon: BookOpen },
                                            { label: "QUIZ", status: studyStatus?.quiz_status, icon: HelpCircle }
                                        ].map((item, idx) => (
                                            <div key={idx} className="flex items-center justify-between p-4 bg-[#e8f4f8] border-2 border-[#1a1a2e]">
                                                <div className="flex items-center gap-3">
                                                    <div className={`p-2 border-2 border-[#1a1a2e] ${item.status === "completed" ? "bg-[#00cc44] text-white" : "bg-white text-[#888888]"}`}>
                                                        <item.icon size={14} strokeWidth={2.5} />
                                                    </div>
                                                    <span className="font-['Press_Start_2P'] text-[7px] text-[#1a1a2e] tracking-normal">{item.label}</span>
                                                </div>
                                                <span className="font-['Press_Start_2P'] text-[6px] tracking-normal">
                                                    {item.status === "completed" ? (
                                                        <span className="text-[#00cc44]">CONCLUIDO</span>
                                                    ) : item.status === "generating" ? (
                                                        <span className="text-[#0066ff]">GERANDO...</span>
                                                    ) : (
                                                        <span className="text-[#888888]">PENDENTE</span>
                                                    )}
                                                </span>
                                            </div>
                                        ))}
                                    </div>

                                    {isFailed && (
                                        <div className="pt-4 border-t-2 border-[#1a1a2e] flex flex-col gap-4">
                                            <p className="font-['VT323'] text-lg text-[#888888]">{studyStatus?.error_message || "Ocorreu um erro durante o processamento."}</p>
                                            <Button onClick={handleGenerate} variant="outline" size="sm">
                                                TENTAR NOVAMENTE
                                            </Button>
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}
                    </AnimatePresence>

                    {/* Main Tools Container */}
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
                        {/* QUIZ CARD */}
                        <div
                            onClick={() => hasQuiz && router.push(`/study/${safeVideoId}/quiz`)}
                            className={`md:col-span-7 group relative border-3 border-[#1a1a2e] p-10 flex flex-col items-start transition-all overflow-hidden ${
                                hasQuiz ? "cursor-pointer bg-white shadow-[4px_4px_0_#1a1a2e] hover:shadow-[6px_6px_0_#1a1a2e] hover:translate-x-[-1px] hover:translate-y-[-1px]" : "opacity-60 cursor-not-allowed bg-[#e8f4f8]"
                            }`}
                        >
                            <div className="flex items-center justify-between w-full mb-8 relative z-10">
                                <div className="size-14 bg-[#0055ff] border-2 border-[#1a1a2e] flex items-center justify-center text-white transition-all group-hover:scale-110">
                                    <HelpCircle size={28} strokeWidth={2.5} />
                                </div>
                                {hasQuiz && studyItem && (
                                    <div className="font-['Press_Start_2P'] text-[6px] text-[#0055ff] bg-[#e8f4f8] border border-[#1a1a2e] py-1 px-3">
                                        {studyItem.quiz_attempts_count === 0 ? "NOVO" : `${studyItem.quiz_attempts_count} TENTATIVAS`}
                                    </div>
                                )}
                            </div>

                            <div className="relative z-10 w-full">
                                <h2 className="font-['Press_Start_2P'] text-lg text-[#1a1a2e] mb-4 tracking-normal">BATALHA DE CONHECIMENTO</h2>
                                <p className="font-['VT323'] text-xl text-[#888888] leading-tight mb-8 max-w-sm">
                                    Teste seu poder contra o quiz e prove seu valor.
                                </p>

                                {hasQuiz && studyItem && studyItem.quiz_attempts_count > 0 && (
                                    <div className="grid grid-cols-2 gap-4 mb-8">
                                        <div className="p-4 bg-[#e8f4f8] border-2 border-[#1a1a2e]">
                                            <p className="font-['Press_Start_2P'] text-[6px] text-[#888888] mb-1 tracking-normal">MELHOR SCORE</p>
                                            <p className="font-['Press_Start_2P'] text-lg text-[#1a1a2e]">{studyItem.quiz_best_score}%</p>
                                        </div>
                                        <div className="p-4 bg-[#e8f4f8] border-2 border-[#1a1a2e]">
                                            <p className="font-['Press_Start_2P'] text-[6px] text-[#888888] mb-1 tracking-normal">ULTIMO</p>
                                            <p className="font-['Press_Start_2P'] text-lg text-[#1a1a2e]">{studyItem.quiz_last_score}%</p>
                                        </div>
                                    </div>
                                )}

                                {hasQuiz ? (
                                    <button className="w-full h-14 bg-[#0055ff] border-3 border-[#1a1a2e] shadow-[3px_3px_0_#1a1a2e] text-white font-['Press_Start_2P'] text-[10px] tracking-normal transition-all hover:bg-[#0055ff]/90 active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0_#1a1a2e] flex items-center justify-center gap-3">
                                        <span>INICIAR BATALHA</span>
                                        <Sparkles size={14} strokeWidth={2.5} />
                                    </button>
                                ) : (
                                    <div className="font-['Press_Start_2P'] text-[6px] text-[#888888] flex items-center gap-2">
                                        <Loader2 size={10} className="animate-spin" />
                                        AGUARDANDO GERACAO
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* FLASHCARDS CARD */}
                        <div
                            onClick={() => hasFlashcards && router.push(`/study/${safeVideoId}/flashcards`)}
                            className={`md:col-span-5 group relative border-3 border-[#1a1a2e] p-10 flex flex-col items-start transition-all overflow-hidden ${
                                hasFlashcards ? "cursor-pointer bg-white shadow-[4px_4px_0_#1a1a2e] hover:shadow-[6px_6px_0_#1a1a2e] hover:translate-x-[-1px] hover:translate-y-[-1px]" : "opacity-60 cursor-not-allowed bg-[#e8f4f8]"
                            }`}
                        >
                            <div className="size-14 bg-[#00cc44] border-2 border-[#1a1a2e] flex items-center justify-center text-white mb-8 transition-all group-hover:scale-110">
                                <BookOpen size={24} strokeWidth={2.5} />
                            </div>

                            <h2 className="font-['Press_Start_2P'] text-base text-[#1a1a2e] mb-3 tracking-normal">FLASHCARDS</h2>
                            <p className="font-['VT323'] text-xl text-[#888888] leading-tight mb-8">
                                Repeticao espacada para memorizacao eficiente do conteudo.
                            </p>

                            <div className="mt-auto w-full">
                                {hasFlashcards && studyItem && (
                                    <div className="mb-6 p-5 bg-[#e8f4f8] border-2 border-[#1a1a2e]">
                                        <div className="flex justify-between items-end mb-3">
                                            <span className="font-['Press_Start_2P'] text-[6px] text-[#00cc44] tracking-normal">PROGRESSO</span>
                                            <span className="font-['Press_Start_2P'] text-[7px] text-[#00cc44]">{studyItem.viewed_cards} / {studyItem.flashcard_count}</span>
                                        </div>
                                        <div className="pixel-progress pixel-progress-green">
                                            <div
                                                className="pixel-progress-fill"
                                                style={{ width: `${(studyItem.viewed_cards / studyItem.flashcard_count) * 100}%` }}
                                            />
                                        </div>
                                    </div>
                                )}

                                {hasFlashcards ? (
                                    <button className="w-full h-14 bg-white border-3 border-[#1a1a2e] text-[#1a1a2e] font-['Press_Start_2P'] text-[9px] tracking-normal transition-all hover:bg-[#e8f4f8] active:translate-x-[2px] active:translate-y-[2px] flex items-center justify-center gap-3">
                                        <span>ESTUDAR CARDS</span>
                                        <RotateCcw size={14} strokeWidth={2.5} />
                                    </button>
                                ) : (
                                    <div className="font-['Press_Start_2P'] text-[6px] text-[#888888] flex items-center gap-2">
                                        <Loader2 size={10} className="animate-spin" />
                                        SISTEMA ATIVO
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    {!hasFlashcards && !hasQuiz && !isGenerating && !isLoading && (
                        <div className="py-20 px-10 text-center bg-white border-3 border-[#1a1a2e] shadow-[4px_4px_0_#1a1a2e] relative overflow-hidden group">
                            <div className="max-w-md mx-auto relative z-10 flex flex-col items-center">
                                <div className="size-16 bg-[#0066ff] border-2 border-[#1a1a2e] flex items-center justify-center text-white mb-8 transition-transform group-hover:scale-110">
                                    <Sparkles size={28} strokeWidth={2.5} />
                                </div>
                                <h3 className="font-['Press_Start_2P'] text-lg text-[#1a1a2e] mb-4 tracking-normal">GERAR MISSOES</h3>
                                <p className="font-['VT323'] text-xl text-[#888888] mb-10 leading-tight">
                                    IA vai criar flashcards e quiz deste video para voce.
                                </p>
                                <button
                                    onClick={handleGenerate}
                                    disabled={isStartingGeneration}
                                    className="h-14 px-10 bg-[#0055ff] border-3 border-[#1a1a2e] shadow-[3px_3px_0_#1a1a2e] text-white font-['Press_Start_2P'] text-[10px] tracking-normal transition-all hover:bg-[#0055ff]/90 active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0_#1a1a2e] flex items-center justify-center gap-3"
                                >
                                    {isStartingGeneration ? <Loader2 size={18} className="animate-spin" /> : (
                                        <>
                                            <span>GERAR MISSOES</span>
                                            <Play size={16} className="fill-current" strokeWidth={2.5} />
                                        </>
                                    )}
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </AuthGuard>
    );
}