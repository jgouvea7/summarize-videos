"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Video, VideoService } from "@/config/api";
import { SummaryCard, ProcessingCard } from "@/features/summary";
import { Modal, ConfirmModal } from "@/shared/components/ui";
import { AuthGuard } from "@/features/auth";
import { FileVideo, Search, Plus } from "lucide-react";
import { Button } from "@/shared/components/ui";

export default function ResumosPage() {
    const [videos, setVideos] = useState<Video[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [selectedVideo, setSelectedVideo] = useState<Video | null>(null);
    const [searchTerm, setSearchTerm] = useState("");
    const [videoToDelete, setVideoToDelete] = useState<string | null>(null);
    const videosRef = useRef<Video[]>([]);
    const inFlightProgressRef = useRef(new Set<string>());
    const pollInProgressRef = useRef(false);
    const isUnmountedRef = useRef(false);

    const fetchVideos = useCallback(async () => {
        setError(null);
        try {
            const data = await VideoService.list();
            if (isUnmountedRef.current) return;
            setVideos(data.videos);
        } catch (error) {
            console.error("Failed to fetch videos:", error);
            if (isUnmountedRef.current) return;
            setError("Não foi possível carregar seus resumos. Tente atualizar a página.");
        } finally {
            if (isUnmountedRef.current) return;
            setIsLoading(false);
        }
    }, []);

    const fetchProgress = useCallback(async (videoId: string) => {
        if (inFlightProgressRef.current.has(videoId)) return;

        inFlightProgressRef.current.add(videoId);
        try {
            const progressData = await VideoService.status(videoId);
            if (isUnmountedRef.current) return;

            setVideos((prevVideos) =>
                prevVideos.map((video) => {
                    if (video.id !== videoId) return video;

                    const isTerminalStage =
                        progressData.stage === "completed" ||
                        progressData.stage === "error" ||
                        progressData.stage === "failed";

                    const nextStatus =
                        progressData.stage === "completed"
                            ? "completed"
                            : isTerminalStage
                                ? "failed"
                                : video.status;

                    return {
                        ...video,
                        status: nextStatus,
                        progress: progressData.progress,
                        processing_stage: progressData.stage,
                        processing_message: progressData.message,
                    };
                })
            );

            if (
                progressData.stage === "completed" ||
                progressData.stage === "failed" ||
                progressData.stage === "error"
            ) {
                const refreshedVideo = await VideoService.get(videoId).catch(() => null);
                if (!refreshedVideo || isUnmountedRef.current) return;

                setVideos((prevVideos) =>
                    prevVideos.map((video) =>
                        video.id === videoId
                            ? {
                                ...video,
                                ...refreshedVideo,
                                processing_stage: progressData.stage,
                                processing_message: progressData.message,
                            }
                            : video
                    )
                );
            }
        } catch (error) {
            console.error(`Failed to fetch progress for video ${videoId}:`, error);
        } finally {
            inFlightProgressRef.current.delete(videoId);
        }
    }, []);

    useEffect(() => {
        isUnmountedRef.current = false;
        fetchVideos();

        const pollProcessingVideos = async () => {
            if (pollInProgressRef.current) return;

            const processingIds = videosRef.current
                .filter((video) => video.status === "processing")
                .map((video) => video.id);

            if (!processingIds.length) return;

            pollInProgressRef.current = true;
            try {
                await Promise.allSettled(processingIds.map((id) => fetchProgress(id)));
            } finally {
                pollInProgressRef.current = false;
            }
        };

        const interval = setInterval(pollProcessingVideos, 3000);

        return () => {
            isUnmountedRef.current = true;
            clearInterval(interval);
        };
    }, [fetchProgress, fetchVideos]);

    useEffect(() => {
        videosRef.current = videos;
    }, [videos]);

    const handleDelete = async (id: string) => {
        setError(null);
        try {
            await VideoService.delete(id);
            setVideos((prev) => prev.filter((v) => v.id !== id));
            setSelectedVideo(null);
            setVideoToDelete(null);
        } catch (error) {
            console.error("Failed to delete video:", error);
            setError("Erro ao excluir vídeo. Ele pode já ter sido removido.");
        }
    };

    const filteredVideos = videos.filter(v =>
        v.title.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <AuthGuard>
            <div className="space-y-12 py-4">
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-slate-100">
                    <div className="space-y-1">
                        <h1 className="text-3xl font-bold tracking-tight text-slate-900">Meus Resumos</h1>
                        <p className="text-sm text-slate-500">Sua biblioteca de inteligência e insights salvos.</p>
                    </div>

                    <div className="flex flex-col sm:flex-row items-center gap-4 w-full md:w-auto">
                        <div className="relative group w-full sm:w-72">
                            <Search className="size-4 absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-slate-900 transition-colors" />
                            <input
                                type="text"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                placeholder="Buscar resumos..."
                                className="h-11 w-full pl-11 pr-4 rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-slate-300 focus:outline-none transition-all text-sm font-medium"
                            />
                        </div>
                        <div className="h-11 px-5 rounded-xl bg-slate-100 border border-slate-200 text-slate-900 text-[10px] font-bold uppercase tracking-widest flex items-center gap-2">
                            TOTAL: {videos.length}
                        </div>
                    </div>
                </div>

                {error && (
                    <motion.div
                        initial={{ opacity: 0, scale: 0.98 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="p-4 bg-rose-50 border border-rose-100 text-rose-600 text-sm font-semibold rounded-2xl flex items-center gap-3"
                    >
                        <div className="size-1.5 rounded-full bg-rose-500" />
                        {error}
                    </motion.div>
                )}

                {isLoading ? (
                    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                        {[1, 2, 3, 4].map(i => (
                            <div key={i} className="h-64 rounded-2xl bg-slate-50 animate-pulse border border-slate-100" />
                        ))}
                    </div>
                ) : filteredVideos.length === 0 ? (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="py-24 text-center rounded-3xl bg-slate-50/30 border border-slate-100 border-dashed"
                    >
                        <div className="size-16 rounded-2xl bg-white border border-slate-100 flex items-center justify-center text-slate-300 mx-auto mb-6 shadow-sm">
                            <FileVideo size={24} strokeWidth={1.5} />
                        </div>
                        <h3 className="text-xl font-bold text-slate-900 mb-2">Nenhum insight por aqui</h3>
                        <p className="text-sm text-slate-500 max-w-sm mx-auto mb-8">
                            Sua galeria está pronta para seu próximo vídeo. Comece colando um link do YouTube.
                        </p>
                        <Button
                            onClick={() => window.location.href = "/"}
                            size="lg"
                            className="rounded-xl px-8"
                        >
                            <Plus size={16} className="mr-2" />
                            Criar Primeiro Resumo
                        </Button>
                    </motion.div>
                ) : (
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                        <AnimatePresence mode="popLayout">
                            {filteredVideos.map((video) => (
                                video.status === 'processing' ? (
                                    <ProcessingCard key={video.id} video={video} />
                                ) : (
                                    <SummaryCard
                                        key={video.id}
                                        video={video}
                                        onClick={setSelectedVideo}
                                        onDelete={(id) => setVideoToDelete(id)}
                                    />
                                )
                            ))}
                        </AnimatePresence>
                    </div>
                )}

                <Modal
                    isOpen={!!selectedVideo}
                    onClose={() => setSelectedVideo(null)}
                    video={selectedVideo}
                    onDelete={(id) => setVideoToDelete(id)}
                />

                <ConfirmModal
                    isOpen={!!videoToDelete}
                    onClose={() => setVideoToDelete(null)}
                    onConfirm={() => videoToDelete && handleDelete(videoToDelete)}
                    title="Excluir Resumo?"
                    message="Deseja mover este resumo para a lixeira? Ele poderá ser restaurado em até 5 dias."
                    confirmText="Mover para Lixeira"
                    variant="danger"
                />
            </div>
        </AuthGuard>
    );
}
