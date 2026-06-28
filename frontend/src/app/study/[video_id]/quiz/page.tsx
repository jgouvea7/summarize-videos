"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { AlertCircle, ChevronLeft, Loader2, RefreshCw, Award, Trophy, Frown, Check, X } from "lucide-react";
import { AuthGuard } from "@/features/auth";
import { QuizAnswerItem, QuizQuestion, QuizSubmitResponse, Video, VideoService } from "@/config/api";
import { useToast } from "@/shared/hooks/useToast";
import { Button } from "@/shared/components/ui";

type QuizState = "loading" | "playing" | "submitting" | "finished";

export default function QuizPlayerPage() {
    const params = useParams<{ video_id: string }>();
    const videoId = params.video_id;
    const router = useRouter();
    const { showToast } = useToast();

    const [state, setState] = useState<QuizState>("loading");
    const [video, setVideo] = useState<Video | null>(null);
    const [questions, setQuestions] = useState<QuizQuestion[]>([]);
    const [attemptId, setAttemptId] = useState<number | null>(null);
    const [currentIndex, setCurrentIndex] = useState(0);
    const [answers, setAnswers] = useState<QuizAnswerItem[]>([]);
    const [result, setResult] = useState<QuizSubmitResponse | null>(null);

    const safeVideoId = typeof videoId === "string" ? videoId.trim() : "";

    const startQuiz = useCallback(async () => {
        if (!safeVideoId) return;
        setState("loading");
        try {
            const [videoData, attemptData] = await Promise.all([
                VideoService.get(safeVideoId),
                VideoService.startQuizAttempt(safeVideoId)
            ]);
            setVideo(videoData);
            setQuestions(attemptData.questions);
            setAttemptId(attemptData.attempt_id);
            setCurrentIndex(0);
            setAnswers([]);
            setState("playing");
        } catch (error) {
            console.error("Failed to start quiz:", error);
            showToast("Não foi possível carregar o quiz.", "error");
            setState("finished"); // To show retry option if needed
        }
    }, [safeVideoId, showToast]);

    useEffect(() => {
        if (!safeVideoId) return;

        let mounted = true;
        (async () => {
            try {
                const [videoData, attemptData] = await Promise.all([
                    VideoService.get(safeVideoId),
                    VideoService.startQuizAttempt(safeVideoId)
                ]);
                if (!mounted) return;
                setVideo(videoData);
                setQuestions(attemptData.questions);
                setAttemptId(attemptData.attempt_id);
                setCurrentIndex(0);
                setAnswers([]);
                setState("playing");
            } catch (error) {
                if (!mounted) return;
                console.error("Failed to start quiz:", error);
                showToast("Não foi possível carregar o quiz.", "error");
                setState("finished");
            }
        })();

        return () => { mounted = false; };
    }, [safeVideoId, showToast]);

    const handleAnswer = (userAnswer: boolean) => {
        if (state !== "playing") return;

        const currentQuestion = questions[currentIndex];
        const newAnswers = [...answers, { question_id: currentQuestion.id, user_answer: userAnswer }];
        setAnswers(newAnswers);

        if (currentIndex < questions.length - 1) {
            setCurrentIndex(prev => prev + 1);
        } else {
            submitQuiz(newAnswers);
        }
    };

    const submitQuiz = async (finalAnswers: QuizAnswerItem[]) => {
        if (!safeVideoId || !attemptId) return;
        setState("submitting");
        try {
            const resultData = await VideoService.submitQuizAttempt(safeVideoId, attemptId, finalAnswers);
            setResult(resultData);
            setState("finished");
        } catch (error) {
            console.error("Failed to submit quiz:", error);
            showToast("Erro ao processar suas respostas.", "error");
            setState("playing"); // Go back so user can try again or something
        }
    };

    const getResultIcon = () => {
        if (!result) return null;
        if (result.result === "excellent") return <Trophy className="size-16 text-yellow-500 mb-4" />;
        if (result.result === "approved") return <Award className="size-16 text-emerald-500 mb-4" />;
        return <Frown className="size-16 text-red-500 mb-4" />;
    };

    const getResultTitle = () => {
        if (!result) return "";
        if (result.result === "excellent") return "Excelente!";
        if (result.result === "approved") return "Aprovado!";
        return "Precisa melhorar";
    };

    if (state === "loading") {
        return (
            <AuthGuard>
                <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
                    <Loader2 className="size-10 animate-spin text-accent" />
                    <p className="text-sm font-bold text-gray-500 uppercase tracking-widest">Preparando seu quiz...</p>
                </div>
            </AuthGuard>
        );
    }

    if (state === "submitting") {
        return (
            <AuthGuard>
                <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
                    <Loader2 className="size-10 animate-spin text-emerald-500" />
                    <p className="text-sm font-bold text-gray-500 uppercase tracking-widest">Calculando seu resultado...</p>
                </div>
            </AuthGuard>
        );
    }

    const currentQuestion = questions[currentIndex];
    const progressPercent = ((currentIndex) / questions.length) * 100;

    return (
        <AuthGuard>
            <div className="min-h-screen bg-white py-12">
                <div className="max-w-4xl mx-auto px-6">
                    <div className="flex items-center justify-between mb-16">
                        <div className="flex items-center gap-5">
                            <button
                                onClick={() => router.push(`/study/${safeVideoId}`)}
                                className="p-2 rounded-xl text-slate-400 hover:text-slate-900 hover:bg-slate-50 transition-all group"
                            >
                                <ChevronLeft size={20} strokeWidth={1.5} className="group-hover:-translate-x-0.5 transition-transform" />
                            </button>
                            <div>
                                <h1 className="text-xl font-bold tracking-tight text-slate-900 line-clamp-1">{video?.title}</h1>
                                <p className="text-sm text-slate-500 mt-0.5">Quiz de Avaliação</p>
                            </div>
                        </div>
                    </div>

                    <AnimatePresence mode="wait">
                        {state === "playing" ? (
                            <motion.div
                                key={`question-${currentIndex}`}
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -10 }}
                                transition={{ duration: 0.5, ease: [0.2, 0, 0, 1] }}
                                className="max-w-2xl mx-auto"
                            >
                                <div className="mb-12 space-y-4">
                                    <div className="flex items-center justify-between text-[11px] font-semibold text-slate-400 uppercase tracking-wider px-1">
                                        <span>Questão {currentIndex + 1} de {questions.length}</span>
                                        <span>{Math.round(progressPercent)}% completado</span>
                                    </div>
                                    <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                                        <motion.div
                                            className="h-full bg-brand-gradient origin-left"
                                            initial={{ scaleX: 0 }}
                                            animate={{ scaleX: progressPercent / 100 }}
                                            transition={{ duration: 0.4 }}
                                        />
                                    </div>
                                </div>

                                <div className="mb-12 min-h-[220px] flex flex-col items-center justify-center text-center px-4">
                                    <h2 className="text-2xl md:text-3xl font-bold text-slate-900 leading-tight tracking-tight">
                                        {currentQuestion?.statement_text}
                                    </h2>
                                </div>

                                <div className="grid grid-cols-2 gap-5">
                                    <Button
                                        variant="outline"
                                        size="lg"
                                        onClick={() => handleAnswer(false)}
                                        className="h-20 rounded-2xl group border-slate-200 hover:border-rose-200 hover:bg-rose-50/30"
                                    >
                                        <div className="flex flex-col items-center gap-1">
                                            <span className="text-slate-900 group-hover:text-rose-600 transition-colors">Falso</span>
                                            <span className="text-[10px] uppercase tracking-widest text-slate-400 group-hover:text-rose-400 transition-colors">Pressione X</span>
                                        </div>
                                    </Button>

                                    <Button
                                        variant="primary"
                                        size="lg"
                                        onClick={() => handleAnswer(true)}
                                        className="h-20 rounded-2xl group shadow-lg shadow-[#1c1a48]/20"
                                    >
                                        <div className="flex flex-col items-center gap-1">
                                            <span className="text-[#f3f1ff]">Verdadeiro</span>
                                            <span className="text-[10px] uppercase tracking-widest text-[#d6d3ff]/50">Pressione V</span>
                                        </div>
                                    </Button>
                                </div>
                            </motion.div>
                        ) : state === "finished" && result ? (
                            <motion.div
                                key="finished"
                                initial={{ opacity: 0, scale: 0.98 }}
                                animate={{ opacity: 1, scale: 1 }}
                                className="space-y-12 pb-20"
                            >
                                <div className="text-center max-w-xl mx-auto">
                                    <div className="inline-flex items-center justify-center mb-6">
                                        {getResultIcon()}
                                    </div>
                                    <h2 className="text-4xl font-bold tracking-tight text-slate-900 mb-3">
                                        {getResultTitle()}
                                    </h2>
                                    <p className="text-slate-500 text-lg mb-8">
                                        Você completou o quiz com <span className="text-slate-900 font-semibold">{result.score_percentage}%</span> de aproveitamento.
                                    </p>

                                    <div className="flex items-center justify-center gap-4">
                                        <Button onClick={startQuiz} variant="primary" size="lg" className="rounded-2xl px-8 shadow-xl shadow-[#1c1a48]/20">
                                            <RefreshCw size={16} className="mr-2" /> Refazer Quiz
                                        </Button>
                                        <Button onClick={() => router.push(`/study/${safeVideoId}`)} variant="outline" size="lg" className="rounded-2xl px-8 border-slate-200">
                                            Voltar ao Hub
                                        </Button>
                                    </div>
                                </div>

                                <div className="grid grid-cols-3 gap-6 max-w-2xl mx-auto">
                                    <div className="p-6 rounded-2xl bg-slate-50 border border-slate-100 flex flex-col items-center text-center">
                                        <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2">Total</span>
                                        <span className="text-2xl font-bold text-slate-900">{questions.length}</span>
                                    </div>
                                    <div className="p-6 rounded-2xl bg-emerald-50/50 border border-emerald-100 flex flex-col items-center text-center">
                                        <span className="text-[11px] font-bold text-emerald-600 uppercase tracking-wider mb-2">Corretas</span>
                                        <span className="text-2xl font-bold text-emerald-600">{result.correct_count}</span>
                                    </div>
                                    <div className="p-6 rounded-2xl bg-rose-50/50 border border-rose-100 flex flex-col items-center text-center">
                                        <span className="text-[11px] font-bold text-rose-600 uppercase tracking-wider mb-2">Incorretas</span>
                                        <span className="text-2xl font-bold text-rose-600">{result.incorrect_count}</span>
                                    </div>
                                </div>

                                <div className="space-y-6 max-w-2xl mx-auto pt-12 border-t border-slate-100">
                                    <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest text-center mb-8">Revisão Detalhada</h3>
                                    {result.details.map((item, idx) => (
                                        <div key={idx} className="group">
                                            <div className="flex items-start gap-5 mb-4">
                                                <div className={`mt-1.5 shrink-0 size-6 rounded-full flex items-center justify-center ${item.is_correct ? "bg-emerald-100 text-emerald-600" : "bg-rose-100 text-rose-600"}`}>
                                                    {item.is_correct ? <Check size={14} strokeWidth={2.5} /> : <X size={14} strokeWidth={2.5} />}
                                                </div>
                                                <div className="space-y-4 flex-1">
                                                    <p className="text-lg font-bold text-slate-900 leading-tight">{item.statement_text}</p>

                                                    <div className="flex gap-3">
                                                        <div className={`px-3 py-1.5 rounded-lg text-[11px] font-bold uppercase tracking-wider border ${item.user_answer === item.correct_answer ? "bg-emerald-50 border-emerald-100 text-emerald-600" : "bg-rose-50 border-rose-100 text-rose-600"}`}>
                                                            Sua Resposta: {item.user_answer ? "V" : "F"}
                                                        </div>
                                                        {!item.is_correct && (
                                                            <div className="px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-100 text-slate-500 text-[11px] font-bold uppercase tracking-wider">
                                                                Correto: {item.correct_answer ? "V" : "F"}
                                                            </div>
                                                        )}
                                                    </div>

                                                    <div className="p-5 rounded-2xl bg-slate-50/50 border border-slate-100/50 text-slate-600 text-[14px] leading-relaxed relative">
                                                        <span className="block text-[10px] font-black text-slate-300 uppercase tracking-widest mb-2">Análise</span>
                                                        {item.explanation}
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </motion.div>
                        ) : (
                            <div className="text-center py-12">
                                <AlertCircle className="size-10 text-red-500 mx-auto mb-4" />
                                <h3 className="text-xl font-bold text-gray-900 mb-2">Ops! Algo deu errado.</h3>
                                <p className="text-gray-500 mb-6">Não conseguimos carregar o quiz para este vídeo.</p>
                                <button
                                    onClick={startQuiz}
                                    className="h-10 px-6 rounded-xl bg-accent text-white font-bold text-xs uppercase tracking-widest inline-flex items-center gap-2"
                                >
                                    <RefreshCw className="size-4" /> Tentar Novamente
                                </button>
                            </div>
                        )}
                    </AnimatePresence>
                </div>
            </div>
        </AuthGuard>
    );
}
