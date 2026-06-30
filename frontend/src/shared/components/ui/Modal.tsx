"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { X, Calendar, Trash2, Clock, Zap, Share2, Target, Brain, Loader2, Mail, Download } from "lucide-react";
import { Video, VideoService } from "@/config/api";
import { useToast } from "@/shared/hooks/useToast";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { Button } from "@/shared/components/ui/Button";

interface ModalProps {
    isOpen: boolean;
    onClose: () => void;
    video: Video | null;
    onDelete: (id: string) => void;
}

export function Modal({ isOpen, onClose, video, onDelete }: ModalProps) {
    const router = useRouter();
    const { showToast } = useToast();
    const [isShareOpen, setIsShareOpen] = useState(false);
    const { user } = useAuth();
    const [isStartingStudy, setIsStartingStudy] = useState(false);
    const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);
    const [isSendingEmail, setIsSendingEmail] = useState(false);

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") onClose();
        };
        if (isOpen) window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [isOpen, onClose]);

    useEffect(() => {
        if (isOpen) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = 'unset';
        }
        return () => { document.body.style.overflow = 'unset'; }
    }, [isOpen]);

    useEffect(() => {
        if (!isOpen) {
            setIsShareOpen(false);
        }
    }, [isOpen]);


    if (!video) return null;

    const summaryWords = video.summary ? video.summary.split(/\s+/).length : 0;
    const readingTimeSeconds = (summaryWords / 200) * 60;
    const timeSavedSeconds = Math.max(0, video.duration - readingTimeSeconds);
    const timeSavedMin = Math.round(timeSavedSeconds / 60);
    const compressionRatio = video.duration > 0 ? Math.round(((video.duration - readingTimeSeconds) / video.duration) * 100) : 0;
    const summaryLines = video.summary
        .split("\n")
        .map((line) => line.trim())
        .filter((line) => line.length > 0);
    const isNumberedList =
        summaryLines.length > 1 &&
        summaryLines.every((line) => /^\d+[\.\)\-]\s+/.test(line));

    const handleGenerateStudy = async () => {
        if (!video || isStartingStudy) return;
        setIsStartingStudy(true);
        try {
            const result = await VideoService.generateStudy(video.id);
            if (result.status === "completed") {
                showToast("Estudos (Flashcards e Quiz) ja disponiveis.", "success");
            } else {
                showToast("Geracao de estudos iniciada. Acompanhe o progresso em Estudos.", "info");
            }
            onClose();
            router.push(`/study`);
        } catch (error) {
            console.error("Failed to generate study:", error);
            showToast("Nao foi possivel iniciar a geracao dos estudos.", "error");
        } finally {
            setIsStartingStudy(false);
        }
    };

    const handleDownloadPdf = async () => {
        if (!video || isDownloadingPdf) return;
        setIsDownloadingPdf(true);
        try {
            const blob = await VideoService.downloadPdf(video.id);
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = `resumo-${video.id}.pdf`;
            document.body.appendChild(a);
            a.click();
            a.remove();
            window.URL.revokeObjectURL(url);
            showToast("PDF baixado com sucesso.", "success");
        } catch (error) {
            console.error("Failed to download pdf:", error);
            showToast("Nao foi possivel baixar o PDF.", "error");
        } finally {
            setIsDownloadingPdf(false);
        }
    };

    const handleShareByEmail = async () => {
        const targetEmail = user?.email;
        if (!video || !targetEmail || isSendingEmail) {
            if (!targetEmail) showToast("Usuario nao autenticado ou sem e-mail.", "error");
            return;
        }
        setIsSendingEmail(true);
        try {
            await VideoService.shareByEmail(video.id, targetEmail);
            showToast("Resumo enviado por e-mail com sucesso.", "success");
            setIsShareOpen(false);
        } catch (error) {
            console.error("Failed to share by email:", error);
            showToast("Nao foi possivel enviar o e-mail.", "error");
        } finally {
            setIsSendingEmail(false);
        }
    };

    return (
        <AnimatePresence>
            {isOpen && (
                <>
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={onClose}
                        className="fixed inset-0 w-screen h-screen bg-black/40 z-50"
                    />

                    <motion.div
                        initial={{ opacity: 0, scale: 0.95, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95, y: 20 }}
                        className="fixed left-1/2 top-1/2 z-50 w-full max-w-[72rem] -translate-x-1/2 -translate-y-1/2 p-4 md:p-6"
                    >
                        <div className="overflow-hidden bg-white border-3 border-[#1a1a2e] shadow-[6px_6px_0_#1a1a2e] flex flex-col md:flex-row h-[90vh] md:h-[80vh]">
                            <div className="order-2 md:order-1 w-full md:w-[34%] bg-[#e8f4f8] border-r-3 border-[#1a1a2e] flex flex-col">
                                <div className="relative aspect-video w-full max-h-[210px] bg-black group overflow-hidden">
                                    <iframe
                                        src={`https://www.youtube.com/embed/${video.id}`}
                                        title={video.title}
                                        className="h-full w-full border-0"
                                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                        allowFullScreen
                                    />
                                    <button
                                        onClick={onClose}
                                        className="absolute top-4 left-4 size-10 bg-black/50 border-2 border-white/30 text-white flex items-center justify-center transition-all hover:bg-black/70 md:hidden"
                                    >
                                        <X className="size-5" strokeWidth={3} />
                                    </button>
                                </div>

                                <div className="p-5 md:p-6 space-y-5 flex-1 overflow-y-auto">
                                    <div>
                                        <h2 className="font-['Press_Start_2P'] text-[9px] leading-tight mb-1.5 text-[#1a1a2e] tracking-normal">{video.title}</h2>
                                        <div className="flex items-center gap-4 font-['Press_Start_2P'] text-[6px] text-[#888888] tracking-normal">
                                            <span className="flex items-center gap-1.5">
                                                <Calendar className="size-3" strokeWidth={2.5} />
                                                {new Date(video.created_at).toLocaleDateString('pt-BR')}
                                            </span>
                                            <span className="flex items-center gap-1.5">
                                                <Clock className="size-3" strokeWidth={2.5} />
                                                ORIGINAL: {Math.floor(video.duration / 60)} min
                                            </span>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-2 gap-2.5">
                                        <div className="p-3 bg-white border-2 border-[#1a1a2e]">
                                            <div className="flex items-center gap-2 text-[#0066ff] mb-2">
                                                <Zap className="size-4 fill-[#0066ff]" strokeWidth={2.5} />
                                                <span className="font-['Press_Start_2P'] text-[5px] tracking-normal">ECONOMIA</span>
                                            </div>
                                            <div className="font-['Press_Start_2P'] text-sm text-[#1a1a2e]">{timeSavedMin} min</div>
                                            <p className="font-['VT323'] text-base text-[#888888] mt-1">Tempo de foco poupado</p>
                                        </div>
                                        <div className="p-3 bg-white border-2 border-[#1a1a2e]">
                                            <div className="flex items-center gap-2 text-[#00cc44] mb-2">
                                                <Target className="size-4" strokeWidth={2.5} />
                                                <span className="font-['Press_Start_2P'] text-[5px] tracking-normal">REDUCAO</span>
                                            </div>
                                            <div className="font-['Press_Start_2P'] text-sm text-[#1a1a2e]">{compressionRatio}%</div>
                                            <p className="font-['VT323'] text-base text-[#888888] mt-1">De carga cognitiva</p>
                                        </div>
                                    </div>

                                    <div className="pt-2 relative">
                                        {isShareOpen && (
                                            <div
                                                className="fixed inset-0 z-20"
                                                onClick={() => setIsShareOpen(false)}
                                            />
                                        )}

                                        <div className="flex items-center gap-2 h-10 relative z-10">
                                            <Button
                                                onClick={handleGenerateStudy}
                                                disabled={isStartingStudy}
                                                variant="primary"
                                                className="flex-[2] h-full text-[8px]"
                                            >
                                                {isStartingStudy ? (
                                                    <Loader2 className="size-3 animate-spin mr-1" />
                                                ) : (
                                                    <Brain className="size-3.5 mr-1" strokeWidth={2.5} />
                                                )}
                                                GERAR ESTUDOS
                                            </Button>

                                            <Button
                                                onClick={() => setIsShareOpen(!isShareOpen)}
                                                variant="outline"
                                                className="flex-1 h-full text-[8px]"
                                            >
                                                <Share2 className="size-3.5 mr-1" strokeWidth={2.5} />
                                                EXPORTAR
                                            </Button>
                                        </div>

                                        <AnimatePresence>
                                            {isShareOpen && (
                                                <motion.div
                                                    initial={{ opacity: 0, y: 8, scale: 0.98 }}
                                                    animate={{ opacity: 1, y: 0, scale: 1 }}
                                                    exit={{ opacity: 0, y: 8, scale: 0.98 }}
                                                    className="absolute right-0 bottom-[calc(100%+12px)] w-48 bg-white border-2 border-[#1a1a2e] shadow-[3px_3px_0_#1a1a2e] z-30"
                                                >
                                                    <div className="flex flex-col">
                                                        <button
                                                            onClick={() => {
                                                                handleDownloadPdf();
                                                                setIsShareOpen(false);
                                                            }}
                                                            disabled={isDownloadingPdf}
                                                            className="flex items-center gap-3 px-4 py-2.5 text-left hover:bg-[#e8f4f8] transition-colors border-b border-[#1a1a2e]"
                                                        >
                                                            <Download className="size-3.5 text-[#888888]" strokeWidth={2.5} />
                                                            <span className="font-['Press_Start_2P'] text-[6px] text-[#1a1a2e] tracking-normal">BAIXAR PDF</span>
                                                        </button>

                                                        <button
                                                            onClick={handleShareByEmail}
                                                            disabled={isSendingEmail}
                                                            className="flex items-center gap-3 px-4 py-2.5 text-left hover:bg-[#e8f4f8] transition-colors disabled:opacity-50"
                                                        >
                                                            {isSendingEmail ? (
                                                                <Loader2 className="size-3.5 animate-spin text-[#888888]" />
                                                            ) : (
                                                                <Mail className="size-3.5 text-[#888888]" strokeWidth={2.5} />
                                                            )}
                                                            <span className="font-['Press_Start_2P'] text-[6px] text-[#1a1a2e] tracking-normal">
                                                                {isSendingEmail ? "ENVIANDO..." : "ENVIAR POR E-MAIL"}
                                                            </span>
                                                        </button>
                                                    </div>
                                                </motion.div>
                                            )}
                                        </AnimatePresence>
                                    </div>
                                </div>
                            </div>
                            <div className="order-1 md:order-2 w-full md:w-[66%] flex flex-col bg-white relative">
                                <div className="p-5 md:p-6 border-b-3 border-[#1a1a2e] flex items-center justify-between sticky top-0 bg-white z-10">
                                    <div className="flex items-center gap-2">
                                        <div className="size-2 bg-[#0055ff] animate-pixel-pulse" />
                                        <span className="font-['Press_Start_2P'] text-[7px] text-[#1a1a2e] tracking-normal">INSIGHTS DA IA</span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <button
                                            onClick={() => onDelete(video.id)}
                                            className="p-2 text-[#888888] hover:text-[#ff0044] transition-colors"
                                            title="Excluir"
                                        >
                                            <Trash2 className="size-5" strokeWidth={2.5} />
                                        </button>
                                        <button
                                            onClick={onClose}
                                            className="p-2 text-[#888888] hover:text-[#1a1a2e] transition-colors hidden md:block"
                                        >
                                            <X className="size-6" strokeWidth={3} />
                                        </button>
                                    </div>
                                </div>
                                <div className="flex-1 overflow-y-auto p-6 md:p-10 custom-scrollbar">
                                    <div className="max-w-[78ch] mx-auto">
                                        {isNumberedList ? (
                                            <ol className="list-none pl-7 space-y-4 text-[#1a1a2e] font-['VT323'] text-xl leading-tight">
                                                {summaryLines.map((line, idx) => (
                                                    <li key={`${idx}-${line}`} className="pl-1 py-0.5">
                                                        {line.replace(/^\d+[\.\)\-]\s+/, "")}
                                                    </li>
                                                ))}
                                            </ol>
                                        ) : (
                                            <div className="text-[#1a1a2e] font-['VT323'] text-xl leading-tight whitespace-pre-wrap space-y-4">
                                                {video.summary}
                                            </div>
                                        )}
                                    </div>
                                </div>
                                <div className="p-6 border-t-3 border-[#1a1a2e] bg-[#e8f4f8]">
                                    <p className="font-['VT323'] text-lg text-[#888888] text-center">
                                        Os insights sao gerados por modelos de linguagem avancados processando a transcricao completa do conteudo original.
                                    </p>
                                </div>
                            </div>
                        </div>
                    </motion.div>
                </>
            )}
        </AnimatePresence>
    );
}