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
                showToast("Estudos (Flashcards e Quiz) já disponíveis.", "success");
            } else {
                showToast("Geração de estudos iniciada. Acompanhe o progresso em Estudos.", "info");
            }
            onClose();
            router.push(`/study`);
        } catch (error) {
            console.error("Failed to generate study:", error);
            showToast("Não foi possível iniciar a geração dos estudos.", "error");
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
            if (!targetEmail) showToast("Usuário não autenticado ou sem e-mail.", "error");
            return;
        }
        setIsSendingEmail(true);
        try {
            await VideoService.shareByEmail(video.id, targetEmail);
            showToast("Resumo enviado por e-mail com sucesso.", "success");
            setIsShareOpen(false);
        } catch (error) {
            console.error("Failed to share by email:", error);
            showToast("Não foi possível enviar o e-mail.", "error");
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
                        className="fixed inset-0 w-screen h-screen bg-black/30 backdrop-blur-sm z-50"
                    />

                    <motion.div
                        initial={{ opacity: 0, scale: 0.95, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95, y: 20 }}
                        className="fixed left-1/2 top-1/2 z-50 w-full max-w-[72rem] -translate-x-1/2 -translate-y-1/2 p-4 md:p-6"
                    >
                        <div className="overflow-hidden rounded-[2.5rem] bg-white border border-gray-100 shadow-2xl flex flex-col md:flex-row h-[90vh] md:h-[80vh]">
                            <div className="order-2 md:order-1 w-full md:w-[34%] bg-neutral-50 border-r border-border flex flex-col">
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
                                        className="absolute top-4 left-4 size-10 rounded-full bg-black/50 text-white backdrop-blur-md border border-white/10 flex items-center justify-center transition-all hover:bg-black/70 md:hidden"
                                    >
                                        <X className="size-5" />
                                    </button>
                                </div>

                                <div className="p-5 md:p-6 space-y-5 flex-1 overflow-y-auto">
                                    <div>
                                        <h2 className="text-xl font-semibold leading-tight mb-1.5">{video.title}</h2>
                                        <div className="flex items-center gap-4 text-xs font-bold text-muted-foreground uppercase tracking-widest">
                                            <span className="flex items-center gap-2">
                                                <Calendar className="size-3" />
                                                {new Date(video.created_at).toLocaleDateString('pt-BR')}
                                            </span>
                                            <span className="flex items-center gap-2">
                                                <Clock className="size-3" />
                                                Original: {Math.floor(video.duration / 60)} min
                                            </span>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-2 gap-2.5">
                                        <div className="p-3.5 rounded-xl bg-white border border-gray-100 shadow-sm">
                                            <div className="flex items-center gap-2 text-accent mb-2">
                                                <Zap className="size-4 fill-accent" />
                                                <span className="text-[10px] font-black uppercase tracking-widest">Economia</span>
                                            </div>
                                            <div className="text-xl font-semibold text-gray-900">{timeSavedMin} min</div>
                                            <p className="text-[10px] font-semibold text-gray-400 mt-1">Tempo de foco poupado</p>
                                        </div>
                                        <div className="p-3.5 rounded-xl bg-white border border-gray-100 shadow-sm">
                                            <div className="flex items-center gap-2 text-emerald-500 mb-2">
                                                <Target className="size-4" />
                                                <span className="text-[10px] font-black uppercase tracking-widest">Redução</span>
                                            </div>
                                            <div className="text-xl font-semibold text-gray-900">{compressionRatio}%</div>
                                            <p className="text-[10px] font-semibold text-gray-400 mt-1">De carga cognitiva</p>
                                        </div>
                                    </div>

                                    <div className="pt-2 relative">
                                        {/* Overlay Invisível para fechar ao clicar fora */}
                                        {isShareOpen && (
                                            <div
                                                className="fixed inset-0 z-20"
                                                onClick={() => setIsShareOpen(false)}
                                            />
                                        )}

                                        {/* Container de Botões - Layout Estático */}
                                        <div className="flex items-center gap-2 h-10 relative z-10">
                                            <Button
                                                onClick={handleGenerateStudy}
                                                disabled={isStartingStudy}
                                                variant="primary"
                                                className="flex-[2] h-full text-[11px] font-bold tracking-tight shadow-sm"
                                            >
                                                {isStartingStudy ? (
                                                    <Loader2 className="size-3 animate-spin mr-2" />
                                                ) : (
                                                    <Brain className="size-3.5 mr-2" />
                                                )}
                                                GERAR ESTUDOS
                                            </Button>

                                            <Button
                                                onClick={() => setIsShareOpen(!isShareOpen)}
                                                variant="outline"
                                                className="flex-1 h-full text-[11px] font-bold border-gray-200 bg-white hover:bg-gray-50 transition-all"
                                            >
                                                <Share2 className="size-3.5 mr-2" />
                                                EXPORTAR
                                            </Button>
                                        </div>

                                        {/* Menu de Exportação - Ajustado para subir (bottom para cima) */}
                                        <AnimatePresence>
                                            {isShareOpen && (
                                                <motion.div
                                                    initial={{ opacity: 0, y: 8, scale: 0.98 }} // Começa um pouco abaixo da posição final
                                                    animate={{ opacity: 1, y: 0, scale: 1 }}
                                                    exit={{ opacity: 0, y: 8, scale: 0.98 }}
                                                    // Troquei top-[calc(100%+8px)] por bottom-[calc(100%+12px)]
                                                    className="absolute right-0 bottom-[calc(100%+12px)] w-48 overflow-hidden rounded-xl border border-gray-100 bg-white shadow-[0_-10px_30px_rgba(0,0,0,0.1)] z-30"
                                                >
                                                    <div className="flex flex-col py-1">
                                                        <button
                                                            onClick={() => {
                                                                handleDownloadPdf();
                                                                setIsShareOpen(false);
                                                            }}
                                                            disabled={isDownloadingPdf}
                                                            className="flex items-center gap-3 px-4 py-2.5 text-left hover:bg-gray-50 transition-colors group"
                                                        >
                                                            <Download className="size-3.5 text-gray-400 group-hover:text-accent" />
                                                            <span className="text-[12px] font-medium text-gray-600">Baixar PDF</span>
                                                        </button>

                                                        <button
                                                            onClick={handleShareByEmail}
                                                            disabled={isSendingEmail}
                                                            className="flex items-center gap-3 px-4 py-2.5 text-left hover:bg-gray-50 transition-colors group border-t border-gray-50 disabled:opacity-50"
                                                        >
                                                            {isSendingEmail ? (
                                                                <Loader2 className="size-3.5 animate-spin text-gray-400" />
                                                            ) : (
                                                                <Mail className="size-3.5 text-gray-400 group-hover:text-blue-500" />
                                                            )}
                                                            <span className="text-[12px] font-medium text-gray-600">
                                                                {isSendingEmail ? "Enviando..." : "Enviar por e-mail"}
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
                                <div className="p-5 md:p-6 border-b border-gray-100 flex items-center justify-between sticky top-0 bg-white/95 backdrop-blur-md z-10">
                                    <div className="flex items-center gap-2">
                                        <div className="size-2 rounded-full bg-accent/70 animate-pulse" />
                                        <span className="text-[11px] font-black uppercase tracking-widest text-gray-900">Insights da IA</span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <button
                                            onClick={() => onDelete(video.id)}
                                            className="p-2 text-gray-400 hover:text-red-500 transition-colors"
                                            title="Excluir"
                                        >
                                            <Trash2 className="size-5" />
                                        </button>
                                        <button
                                            onClick={onClose}
                                            className="p-2 text-gray-400 hover:text-gray-900 transition-all hover:rotate-90 hidden md:block"
                                        >
                                            <X className="size-6" />
                                        </button>
                                    </div>
                                </div>

                                <div className="flex-1 overflow-y-auto p-6 md:p-10 custom-scrollbar">
                                    <article className="prose prose-sm max-w-[78ch] mx-auto">
                                        {isNumberedList ? (
                                            <ol className="list-none pl-7 space-y-4 text-gray-900 text-[15px] leading-[1.82] font-medium marker:font-semibold marker:text-gray-500">
                                                {summaryLines.map((line, idx) => (
                                                    <li key={`${idx}-${line}`} className="pl-1 py-0.5">
                                                        {line.replace(/^\d+[\.\)\-]\s+/, "")}
                                                    </li>
                                                ))}
                                            </ol>
                                        ) : (
                                            <div className="text-gray-900 text-[15px] leading-[1.82] whitespace-pre-wrap font-medium space-y-6">
                                                {video.summary}
                                            </div>
                                        )}
                                    </article>
                                </div>

                                <div className="p-6 border-t border-gray-100 bg-secondary">
                                    <p className="text-[10px] font-bold text-gray-400 text-center leading-relaxed italic">
                                        Os insights são gerados por modelos de linguagem avançados processando a transcrição completa do conteúdo original.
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
