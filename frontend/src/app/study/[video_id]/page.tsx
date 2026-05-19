"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { BookOpen, CheckCircle2, ChevronLeft, HelpCircle, Loader2, Play, RotateCcw, Sparkles } from "lucide-react";
import { AuthGuard } from "@/features/auth";
import { StudyGenerationStatus, StudyItem, Video, VideoService } from "@/config/api";
import { useToast } from "@/shared/hooks/useToast";
import { BaseCard, Button } from "@/shared/components/ui";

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
            showToast("Não foi possível carregar os dados do estudo.", "error");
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
            showToast("Geração de estudos iniciada.", "info");
        } catch (error) {
            console.error("Failed to generate studies:", error);
            showToast("Falha ao iniciar geração de estudos.", "error");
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
            <div className="min-h-screen bg-[#fcfaff] py-12">
                <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.6, ease: [0.2, 0, 0, 1] }}
                    className="space-y-12 max-w-5xl mx-auto px-6"
                >
                    <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-slate-200/60">
                        <div className="flex items-center gap-5">
                            <button
                                onClick={() => router.push('/study')}
                                className="p-2.5 rounded-xl text-slate-400 hover:text-slate-900 hover:bg-white hover:shadow-sm border border-transparent hover:border-slate-100 transition-all group"
                            >
                                <ChevronLeft size={20} strokeWidth={1.5} className="group-hover:-translate-x-0.5 transition-transform" />
                            </button>
                            <div>
                                <h1 className="text-3xl font-bold tracking-tight text-slate-900 leading-tight">{video?.title || "Estudos"}</h1>
                                <p className="text-sm font-medium text-slate-500 mt-1 flex items-center gap-2">
                                    <Sparkles size={14} className="text-[#2f2a84]" />
                                    Central de Aprendizado Ativo
                                </p>
                            </div>
                        </div>

                        {(hasFlashcards || hasQuiz) && !isGenerating && (
                            <Button
                                onClick={handleGenerate}
                                disabled={isStartingGeneration}
                                variant="outline"
                                size="sm"
                                className="rounded-xl px-4 border-slate-200 bg-white hover:bg-slate-50 transition-all font-medium text-slate-600"
                            >
                                {isStartingGeneration ? <Loader2 className="size-3.5 animate-spin" /> : <RotateCcw size={14} className="mr-2" />}
                                Atualizar Estudos
                            </Button>
                        )}
                    </div>

                    {/* Status/Processing Section */}
                    <AnimatePresence mode="wait">
                        {(isGenerating || isFailed) && (
                            <motion.div
                                key="status-section"
                                initial={{ opacity: 0, scale: 0.98 }}
                                animate={{ opacity: 1, scale: 1 }}
                                exit={{ opacity: 0, scale: 0.98 }}
                                className="p-8 rounded-3xl bg-white border border-slate-100 shadow-sm shadow-slate-200/40"
                            >
                                <div className="space-y-8">
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-3">
                                            {isGenerating ? (
                                                <div className="size-2 bg-accent rounded-full animate-pulse" />
                                            ) : (
                                                <div className="size-2 bg-rose-500 rounded-full" />
                                            )}
                                            <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                                                {isGenerating ? "Processando Conteúdo" : "Erro na Geração"}
                                            </h3>
                                        </div>
                                        {isGenerating && <Loader2 size={16} className="animate-spin text-slate-300" />}
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        {[
                                            { label: "Flashcards", status: studyStatus?.flashcards_status, icon: BookOpen },
                                            { label: "Quiz de Avaliação", status: studyStatus?.quiz_status, icon: HelpCircle }
                                        ].map((item, idx) => (
                                            <div key={idx} className="flex items-center justify-between p-4 rounded-2xl bg-slate-50/50 border border-slate-100/50">
                                                <div className="flex items-center gap-3">
                                                    <div className={`p-2 rounded-xl ${item.status === "completed" ? "bg-emerald-50 text-emerald-600 border border-emerald-100" : "bg-white text-slate-400 border border-slate-100"}`}>
                                                        <item.icon size={16} strokeWidth={1.5} />
                                                    </div>
                                                    <span className="text-sm font-semibold text-slate-700">{item.label}</span>
                                                </div>
                                                <span className="text-[10px] font-bold uppercase tracking-wider">
                                                    {item.status === "completed" ? (
                                                        <span className="text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-100">Concluído</span>
                                                    ) : item.status === "generating" ? (
                                                        <span className="text-accent">Gerando...</span>
                                                    ) : (
                                                        <span className="text-slate-300">Pendente</span>
                                                    )}
                                                </span>
                                            </div>
                                        ))}
                                    </div>

                                    {isFailed && (
                                        <div className="pt-6 border-t border-slate-100 flex flex-col gap-4">
                                            <p className="text-sm text-slate-500">{studyStatus?.error_message || "Ocorreu um erro durante o processamento."}</p>
                                            <Button onClick={handleGenerate} variant="outline" size="sm" className="w-fit text-rose-600 border-rose-100 hover:bg-rose-50 rounded-xl">
                                                Tentar Novamente
                                            </Button>
                                        </div>
                                    )}
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>

                    {/* Main Tools Container */}
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
                        {/* Quiz Link (DOMINANT CARD - 7 cols) */}
                        <motion.div
                            whileHover={hasQuiz ? { y: -4, transition: { duration: 0.2 } } : {}}
                            onClick={() => hasQuiz && router.push(`/study/${safeVideoId}/quiz`)}
                            className={`md:col-span-7 group relative border border-slate-100 rounded-[2.5rem] p-10 flex flex-col items-start transition-all overflow-hidden ${hasQuiz ? "cursor-pointer bg-white shadow-xl shadow-slate-200/50 hover:shadow-2xl hover:shadow-slate-300/60" : "opacity-60 cursor-not-allowed bg-slate-50"}`}
                        >
                            {/* Accent Gradient Blur */}
                            <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-50 rounded-full blur-3xl opacity-40 -mr-20 -mt-20 group-hover:opacity-60 transition-opacity" />

                            <div className="flex items-center justify-between w-full mb-10 relative z-10">
                                <div className="size-16 rounded-2xl bg-[#1c1a48]/5 border border-[#1c1a48]/10 flex items-center justify-center text-[#2f2a84] transition-all group-hover:scale-110 group-hover:bg-[#1c1a48]/10 group-hover:shadow-sm">
                                    <HelpCircle size={32} strokeWidth={1.5} />
                                </div>
                                {hasQuiz && studyItem && (
                                    <div className="flex gap-2">
                                        <div className="text-[10px] font-bold uppercase tracking-widest text-[#2f2a84] bg-[#f3f1ff] border border-[#2f2a84]/10 py-1.5 px-3.5 rounded-xl">
                                            {studyItem.quiz_attempts_count === 0 ? "Novo" : `${studyItem.quiz_attempts_count} Tentativas`}
                                        </div>
                                    </div>
                                )}
                            </div>

                            <div className="relative z-10 w-full">
                                <h2 className="text-3xl font-bold text-slate-900 mb-4 tracking-tight">Quiz de Avaliação</h2>
                                <p className="text-base text-slate-500 leading-relaxed mb-10 max-w-sm">
                                    Desafie seu conhecimento e identifique exatamente o que você precisa revisar.
                                </p>

                                {hasQuiz && studyItem && studyItem.quiz_attempts_count > 0 && (
                                    <div className="grid grid-cols-2 gap-4 mb-10">
                                        <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100">
                                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Melhor Score</p>
                                            <p className="text-xl font-bold text-slate-900">{studyItem.quiz_best_score}%</p>
                                        </div>
                                        <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100">
                                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Último</p>
                                            <p className="text-xl font-bold text-slate-900">{studyItem.quiz_last_score}%</p>
                                        </div>
                                    </div>
                                )}

                                {hasQuiz ? (
                                    <button
                                        className="w-full h-14 rounded-2xl bg-[linear-gradient(135deg,#1c1a48_0%,#2f2a84_100%)] text-white font-bold text-base shadow-lg shadow-[#1c1a48]/30 transition-all hover:scale-[1.02] active:scale-[0.98] flex items-center justify-center gap-3 group/btn"
                                    >
                                        <span>Iniciar Desafio</span>
                                        <Sparkles size={18} className="group-hover/btn:rotate-12 transition-transform" />
                                    </button>
                                ) : (
                                    <div className="text-[11px] font-bold uppercase tracking-widest text-slate-400 flex items-center gap-2">
                                        <Loader2 size={12} className="animate-spin" />
                                        Aguardando geração do conteúdo
                                    </div>
                                )}
                            </div>
                        </motion.div>

                        {/* Flashcards Link (SECONDARY CARD - 5 cols) */}
                        <motion.div
                            whileHover={hasFlashcards ? { y: -4, transition: { duration: 0.2 } } : {}}
                            onClick={() => hasFlashcards && router.push(`/study/${safeVideoId}/flashcards`)}
                            className={`md:col-span-5 group relative border border-slate-100 rounded-[2.5rem] p-10 flex flex-col items-start transition-all overflow-hidden ${hasFlashcards ? "cursor-pointer bg-white shadow-xl shadow-slate-200/50 hover:shadow-2xl hover:shadow-slate-300/60" : "opacity-60 cursor-not-allowed bg-slate-50"}`}
                        >
                            <div className="size-16 rounded-2xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600 mb-10 transition-all group-hover:scale-110 group-hover:bg-emerald-100 group-hover:shadow-sm">
                                <BookOpen size={28} strokeWidth={1.5} />
                            </div>

                            <h2 className="text-2xl font-bold text-slate-900 mb-3 tracking-tight">Flashcards</h2>
                            <p className="text-sm text-slate-500 leading-relaxed mb-10">
                                Repetição espaçada para memorização eficiente do conteúdo.
                            </p>

                            <div className="mt-auto w-full">
                                {hasFlashcards && studyItem && (
                                    <div className="mb-8 p-5 rounded-2xl bg-emerald-50/50 border border-emerald-100/50">
                                        <div className="flex justify-between items-end mb-3">
                                            <span className="text-[10px] font-bold text-emerald-700 uppercase tracking-widest">Seu Progresso</span>
                                            <span className="text-xs font-bold text-emerald-700">{studyItem.viewed_cards} / {studyItem.flashcard_count}</span>
                                        </div>
                                        <div className="h-2 w-full bg-white rounded-full overflow-hidden border border-emerald-100">
                                            <motion.div
                                                initial={{ width: 0 }}
                                                animate={{ width: `${(studyItem.viewed_cards / studyItem.flashcard_count) * 100}%` }}
                                                className="h-full bg-emerald-500"
                                            />
                                        </div>
                                    </div>
                                )}

                                {hasFlashcards ? (
                                    <button
                                        className="w-full h-14 rounded-2xl bg-white border-2 border-slate-100 text-slate-900 font-bold text-base shadow-sm transition-all hover:border-slate-300 hover:bg-slate-50 active:scale-[0.98] flex items-center justify-center gap-3"
                                    >
                                        <span>Revisar Cards</span>
                                        <RotateCcw size={18} className="text-slate-400 group-hover:rotate-45 transition-transform" />
                                    </button>
                                ) : (
                                    <div className="text-[11px] font-bold uppercase tracking-widest text-slate-400 flex items-center gap-2">
                                        <Loader2 size={12} className="animate-spin" />
                                        Processando cards
                                    </div>
                                )}
                            </div>
                        </motion.div>
                    </div>

                    {!hasFlashcards && !hasQuiz && !isGenerating && !isLoading && (
                        <div className="py-24 px-10 text-center rounded-[3rem] bg-white border border-slate-100 shadow-xl shadow-slate-200/40 relative overflow-hidden group">
                            <div className="absolute inset-0 bg-gradient-to-b from-indigo-50/20 to-transparent opacity-50" />
                            <div className="max-w-md mx-auto relative z-10 flex flex-col items-center">
                                <div className="size-20 rounded-[2rem] bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 mb-10 shadow-sm transition-transform group-hover:rotate-12">
                                    <Sparkles size={32} strokeWidth={1.5} />
                                </div>
                                <h3 className="text-3xl font-bold text-slate-900 mb-4 tracking-tight">Gerar Plano de Estudos</h3>
                                <p className="text-base text-slate-500 mb-12 leading-relaxed">
                                    Nossa IA analisará este vídeo para criar automaticamente flashcards e um quiz personalizado para o seu aprendizado.
                                </p>
                                <button
                                    onClick={handleGenerate}
                                    disabled={isStartingGeneration}
                                    className="h-16 px-12 rounded-2xl bg-[linear-gradient(135deg,#1c1a48_0%,#2f2a84_100%)] text-white font-bold text-lg shadow-xl shadow-[#1c1a48]/30 transition-all hover:scale-[1.02] active:scale-[0.98] flex items-center justify-center gap-3"
                                >
                                    {isStartingGeneration ? <Loader2 size={24} className="animate-spin" /> : (
                                        <>
                                            <span>Começar agora</span>
                                            <Play size={20} className="fill-current" />
                                        </>
                                    )}
                                </button>
                            </div>
                        </div>
                    )}
                </motion.div>
            </div>
        </AuthGuard>
    );
}
