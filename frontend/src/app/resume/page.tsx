"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Video, VideoService } from "@/config/api";
import { SummaryCard, ProcessingCard } from "@/features/summary";
import { Modal, ConfirmModal } from "@/shared/components/ui";
import { AuthGuard, useAuth } from "@/features/auth";
import { FileVideo, Search, Plus } from "lucide-react";
import { Button } from "@/shared/components/ui";

export default function ResumosPage() {
    const [videos, setVideos] = useState<Video[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [selectedVideo, setSelectedVideo] = useState<Video | null>(null);
    const [searchTerm, setSearchTerm] = useState("");
    const [videoToDelete, setVideoToDelete] = useState<string | null>(null);
    const { refreshUser } = useAuth();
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
            setError("NAO FOI POSSIVEL CARREGAR SEU INVENTARIO.");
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
                                : progressData.status || video.status;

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
                refreshUser();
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
                .filter((video) => video.status === "processing" || video.status === "queued")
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
            setError("ERRO AO EXCLUIR VIDEO.");
        }
    };

    const filteredVideos = videos.filter(v =>
        v.title.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <AuthGuard>
            <div className="space-y-8 py-4">
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-6 border-b-3 border-[#1a1a2e]">
                    <div className="space-y-1">
                        <h1 className="font-['Press_Start_2P'] text-lg text-[#1a1a2e] tracking-normal">INVENTARIO</h1>
                        <p className="font-['VT323'] text-xl text-[#888888]">Seu arsenal de conhecimento.</p>
                    </div>

                    <div className="flex flex-col sm:flex-row items-center gap-4 w-full md:w-auto">
                        <div className="relative group w-full sm:w-72">
                            <Search className="size-4 absolute left-4 top-1/2 -translate-y-1/2 text-[#888888]" strokeWidth={2.5} />
                            <input
                                type="text"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                placeholder="BUSCAR..."
                                className="h-11 w-full pl-11 pr-4 bg-[#e8f4f8] border-2 border-[#1a1a2e] focus:bg-white focus:outline-none transition-all font-['VT323'] text-lg"
                            />
                        </div>
                        <div className="h-11 px-5 bg-[#e8f4f8] border-2 border-[#1a1a2e] text-[#1a1a2e] font-['Press_Start_2P'] text-[7px] flex items-center gap-2">
                            TOTAL: {videos.length}
                        </div>
                    </div>
                </div>

                {error && (
                    <div className="p-4 bg-[#ff0044] border-2 border-[#1a1a2e] text-white font-['Press_Start_2P'] text-[7px]">
                        {error}
                    </div>
                )}

                {isLoading ? (
                    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                        {[1, 2, 3, 4].map(i => (
                            <div key={i} className="h-64 bg-white border-3 border-[#1a1a2e] animate-pixel-shimmer" />
                        ))}
                    </div>
                ) : filteredVideos.length === 0 ? (
                    <div className="py-24 text-center">
                        <div className="size-16 bg-white border-3 border-[#1a1a2e] flex items-center justify-center text-[#888888] mx-auto mb-6 shadow-[3px_3px_0_#1a1a2e]">
                            <FileVideo size={24} strokeWidth={2} />
                        </div>
                        <h3 className="font-['Press_Start_2P'] text-[10px] text-[#1a1a2e] mb-2 tracking-normal">INVENTARIO VAZIO</h3>
                        <p className="font-['VT323'] text-xl text-[#888888] max-w-sm mx-auto mb-8">
                            Processe um video para gerar conteudo.
                        </p>
                        <Button
                            onClick={() => window.location.href = "/"}
                            size="lg"
                            variant="primary"
                        >
                            <Plus size={14} strokeWidth={2.5} />
                            NOVO CONTEUDO
                        </Button>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                        <AnimatePresence mode="popLayout">
                            {filteredVideos.map((video) => (
                                video.status === 'processing' || video.status === 'queued' ? (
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
                    title="EXCLUIR CONTEUDO?"
                    message="Deseja mover este item para o abismo? Ele expirara em ate 5 dias."
                    confirmText="ENVIAR AO ABISMO"
                    variant="danger"
                />
            </div>
        </AuthGuard>
    );
}