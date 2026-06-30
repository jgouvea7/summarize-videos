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
            showToast("Nao foi possivel carregar o quiz.", "error");
            setState("finished");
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
                showToast("Nao foi possivel carregar o quiz.", "error");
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
            setState("playing");
        }
    };

    const getResultIcon = () => {
        if (!result) return null;
        if (result.result === "excellent") return <Trophy className="size-16 text-[#ffcc00] mb-4" strokeWidth={2.5} />;
        if (result.result === "approved") return <Award className="size-16 text-[#00cc44] mb-4" strokeWidth={2.5} />;
        return <Frown className="size-16 text-[#ff0044] mb-4" strokeWidth={2.5} />;
    };

    const getResultTitle = () => {
        if (!result) return "";
        if (result.result === "excellent") return "EXCELENTE!";
        if (result.result === "approved") return "APROVADO!";
        return "PRECISA MELHORAR";
    };

    if (state === "loading") {
        return (
            <AuthGuard>
                <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4 bg-[#e8f4f8]">
                    <Loader2 className="size-10 animate-spin text-[#0066ff]" strokeWidth={2.5} />
                    <p className="font-['Press_Start_2P'] text-[8px] text-[#888888] tracking-normal">PREPARANDO BATALHA...</p>
                </div>
            </AuthGuard>
        );
    }

    if (state === "submitting") {
        return (
            <AuthGuard>
                <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4 bg-[#e8f4f8]">
                    <Loader2 className="size-10 animate-spin text-[#00cc44]" strokeWidth={2.5} />
                    <p className="font-['Press_Start_2P'] text-[8px] text-[#888888] tracking-normal">CALCULANDO SCORE...</p>
                </div>
            </AuthGuard>
        );
    }

    const currentQuestion = questions[currentIndex];
    const progressPercent = questions.length > 0 ? ((currentIndex) / questions.length) * 100 : 0;

    return (
        <AuthGuard>
            <div className="min-h-screen bg-[#e8f4f8] py-12 pixel-grid-bg">
                <div className="max-w-4xl mx-auto px-6">
                    <div className="flex items-center justify-between mb-12">
                        <div className="flex items-center gap-5">
                            <button
                                onClick={() => router.push(`/study/${safeVideoId}`)}
                                className="p-2.5 bg-white border-2 border-[#1a1a2e] text-[#888888] hover:text-[#1a1a2e] transition-all hover:bg-[#e8f4f8]"
                            >
                                <ChevronLeft size={16} strokeWidth={2.5} />
                            </button>
                            <div>
                                <h1 className="font-['Press_Start_2P'] text-sm text-[#1a1a2e] line-clamp-1 tracking-normal">{video?.title}</h1>
                                <p className="font-['Press_Start_2P'] text-[7px] text-[#888888] mt-0.5 tracking-normal">BATALHA</p>
                            </div>
                        </div>
                    </div>

                    <AnimatePresence mode="wait">
                        {state === "playing" ? (
                            <div
                                key={`question-${currentIndex}`}
                                className="max-w-2xl mx-auto"
                            >
                                <div className="mb-10 space-y-4">
                                    <div className="flex items-center justify-between font-['Press_Start_2P'] text-[7px] text-[#888888] tracking-normal px-1">
                                        <span>PERGUNTA {currentIndex + 1} DE {questions.length}</span>
                                        <span>{Math.round(progressPercent)}% RESPONDIDO</span>
                                    </div>
                                    <div className="pixel-progress">
                                        <div className="pixel-progress-fill pixel-progress-blue" style={{ width: `${progressPercent}%` }} />
                                    </div>
                                </div>

                                <div className="mb-10 min-h-[200px] flex flex-col items-center justify-center text-center px-4">
                                    <h2 className="font-['Press_Start_2P'] text-lg md:text-xl text-[#1a1a2e] leading-tight tracking-normal">
                                        {currentQuestion?.statement_text}
                                    </h2>
                                </div>

                                <div className="grid grid-cols-2 gap-5">
                                    <Button
                                        variant="outline"
                                        size="lg"
                                        onClick={() => handleAnswer(false)}
                                    >
                                        <div className="flex flex-col items-center gap-1">
                                            <span className="font-['Press_Start_2P'] text-[10px]">FALSO</span>
                                            <span className="font-['Press_Start_2P'] text-[6px] text-[#888888]">[X]</span>
                                        </div>
                                    </Button>

                                    <Button
                                        variant="primary"
                                        size="lg"
                                        onClick={() => handleAnswer(true)}
                                    >
                                        <div className="flex flex-col items-center gap-1">
                                            <span className="font-['Press_Start_2P'] text-[10px]">VERDADEIRO</span>
                                            <span className="font-['Press_Start_2P'] text-[6px] text-white/70">[V]</span>
                                        </div>
                                    </Button>
                                </div>
                            </div>
                        ) : state === "finished" && result ? (
                            <div key="finished" className="space-y-10 pb-20">
                                <div className="text-center max-w-xl mx-auto">
                                    <div className="inline-flex items-center justify-center mb-6">
                                        {getResultIcon()}
                                    </div>
                                    <h2 className="font-['Press_Start_2P'] text-2xl text-[#1a1a2e] mb-3 tracking-normal">
                                        {getResultTitle()}
                                    </h2>
                                    <p className="font-['VT323'] text-2xl text-[#888888] mb-8">
                                        BATALHA FINALIZADA <span className="text-[#1a1a2e] font-['Press_Start_2P'] text-sm">{result.score_percentage}%</span>
                                    </p>

                                    <div className="flex items-center justify-center gap-4">
                                        <Button onClick={startQuiz} variant="primary" size="lg">
                                            <RefreshCw size={14} strokeWidth={2.5} /> REVANCHE
                                        </Button>
                                        <Button onClick={() => router.push(`/study/${safeVideoId}`)} variant="outline" size="lg">
                                            VOLTAR
                                        </Button>
                                    </div>
                                </div>

                                <div className="grid grid-cols-3 gap-4 max-w-2xl mx-auto">
                                    <div className="p-5 bg-white border-2 border-[#1a1a2e] flex flex-col items-center text-center">
                                        <span className="font-['Press_Start_2P'] text-[6px] text-[#888888] mb-1 tracking-normal">TOTAL</span>
                                        <span className="font-['Press_Start_2P'] text-lg text-[#1a1a2e]">{questions.length}</span>
                                    </div>
                                    <div className="p-5 bg-white border-2 border-[#00cc44] flex flex-col items-center text-center">
                                        <span className="font-['Press_Start_2P'] text-[6px] text-[#00cc44] mb-1 tracking-normal">ACERTOS</span>
                                        <span className="font-['Press_Start_2P'] text-lg text-[#00cc44]">{result.correct_count}</span>
                                    </div>
                                    <div className="p-5 bg-white border-2 border-[#ff0044] flex flex-col items-center text-center">
                                        <span className="font-['Press_Start_2P'] text-[6px] text-[#ff0044] mb-1 tracking-normal">ERROS</span>
                                        <span className="font-['Press_Start_2P'] text-lg text-[#ff0044]">{result.incorrect_count}</span>
                                    </div>
                                </div>

                                <div className="space-y-6 max-w-2xl mx-auto pt-8 border-t-2 border-[#1a1a2e]">
                                    <h3 className="font-['Press_Start_2P'] text-[8px] text-[#888888] text-center mb-6 tracking-normal">RELATORIO DE BATALHA</h3>
                                    {result.details.map((item, idx) => (
                                        <div key={idx} className="group">
                                            <div className="flex items-start gap-4 mb-4">
                                                <div className={`mt-1 shrink-0 size-7 flex items-center justify-center border-2 border-[#1a1a2e] ${item.is_correct ? "bg-[#00cc44] text-white" : "bg-[#ff0044] text-white"}`}>
                                                    {item.is_correct ? <Check size={14} strokeWidth={3} /> : <X size={14} strokeWidth={3} />}
                                                </div>
                                                <div className="space-y-3 flex-1">
                                                    <p className="font-['Press_Start_2P'] text-[9px] text-[#1a1a2e] leading-tight tracking-normal">{item.statement_text}</p>

                                                    <div className="flex gap-2">
                                                        <div className={`px-3 py-1.5 font-['Press_Start_2P'] text-[6px] tracking-normal border-2 border-[#1a1a2e] ${item.user_answer === item.correct_answer ? "bg-[#00cc44] text-white" : "bg-[#ff0044] text-white"}`}>
                                                            SUA RESPOSTA: {item.user_answer ? "V" : "F"}
                                                        </div>
                                                        {!item.is_correct && (
                                                            <div className="px-3 py-1.5 font-['Press_Start_2P'] text-[6px] tracking-normal bg-white border-2 border-[#1a1a2e] text-[#1a1a2e]">
                                                                CORRETO: {item.correct_answer ? "V" : "F"}
                                                            </div>
                                                        )}
                                                    </div>

                                                    <div className="p-4 bg-white border-2 border-[#1a1a2e] text-[#888888] font-['VT323'] text-lg leading-tight relative">
                                                        <span className="block font-['Press_Start_2P'] text-[6px] text-[#888888] mb-1 tracking-normal">EXPLICACAO</span>
                                                        {item.explanation}
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        ) : (
                            <div className="text-center py-12">
                                <AlertCircle className="size-10 text-[#ff0044] mx-auto mb-4" strokeWidth={2.5} />
                                <h3 className="font-['Press_Start_2P'] text-[10px] text-[#1a1a2e] mb-2 tracking-normal">ERRO NO SISTEMA</h3>
                                <p className="font-['VT323'] text-xl text-[#888888] mb-6">Nao conseguimos carregar o quiz para este video.</p>
                                <button
                                    onClick={startQuiz}
                                    className="h-10 px-6 bg-[#0066ff] border-2 border-[#1a1a2e] text-white font-['Press_Start_2P'] text-[7px] tracking-normal hover:bg-[#0066ff]/90 transition-all"
                                >
                                    <RefreshCw className="size-4 inline mr-2" strokeWidth={2.5} /> RETRY
                                </button>
                            </div>
                        )}
                    </AnimatePresence>
                </div>
            </div>
        </AuthGuard>
    );
}