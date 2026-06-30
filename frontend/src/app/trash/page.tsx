"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Trash2, RotateCcw, Calendar, ShieldAlert, Clock, Play, Zap, Search, Timer, AlertTriangle } from "lucide-react";
import { Video, VideoService } from "@/config/api";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { AuthGuard } from "@/features/auth";
import Image from "next/image";
import { BaseCard, ConfirmModal } from "@/shared/components/ui";
import { Button } from "@/shared/components/ui";

export default function LixeiraPage() {
    const [items, setItems] = useState<Video[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [videoToRestore, setVideoToRestore] = useState<string | null>(null);
    const [videoToDeletePermanent, setVideoToDeletePermanent] = useState<string | null>(null);
    const [searchTerm, setSearchTerm] = useState("");
    const { isAuthenticated } = useAuth();

    useEffect(() => {
        if (isAuthenticated) {
            loadTrash();
        }
    }, [isAuthenticated]);

    const loadTrash = async () => {
        setIsLoading(true);
        setError(null);
        try {
            const data = await VideoService.trash();
            setItems(data.videos);
        } catch (error) {
            console.error("Failed to load trash:", error);
            setError("NAO FOI POSSIVEL ACESSAR O ABISMO.");
        } finally {
            setIsLoading(false);
        }
    };

    const handleRestore = async (id: string) => {
        setError(null);
        try {
            await VideoService.restore(id);
            setItems((prev) => prev.filter(item => item.id !== id));
            setVideoToRestore(null);
        } catch (error) {
            console.error("Failed to restore video:", error);
            setError("ERRO AO RESTAURAR VIDEO.");
        }
    };

    const handlePermanentDelete = async (id: string) => {
        setError(null);
        try {
            await VideoService.deletePermanently(id);
            setItems((prev) => prev.filter(item => item.id !== id));
            setVideoToDeletePermanent(null);
        } catch (error) {
            console.error("Failed to permanently delete video:", error);
            setError("ERRO AO EXCLUIR DEFINITIVAMENTE.");
        }
    };

    const getRetentionStyle = (daysRemaining: number) => {
        if (daysRemaining <= 1) {
            return { bg: "#ff0044", label: "EXPIRA EM BREVE", bar: "bg-[#ff0044]" };
        }
        if (daysRemaining <= 3) {
            return { bg: "#ffcc00", label: "PRAZO MODERADO", bar: "bg-[#ffcc00]" };
        }
        return { bg: "#00cc44", label: "DENTRO DA JANELA", bar: "bg-[#00cc44]" };
    };

    const filteredItems = items.filter(item =>
        item.title.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <AuthGuard>
            <div className="space-y-8 py-4">
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-6 border-b-3 border-[#1a1a2e]">
                    <div className="space-y-1">
                        <h1 className="font-['Press_Start_2P'] text-lg text-[#1a1a2e] tracking-normal">ABISMO</h1>
                        <p className="font-['VT323'] text-xl text-[#888888]">Itens no abismo expiram em 5 dias.</p>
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
                            TOTAL: {items.length}
                        </div>
                    </div>
                </div>

                {error && (
                    <div className="flex items-center gap-2 p-4 bg-[#ff0044] border-2 border-[#1a1a2e] text-white font-['Press_Start_2P'] text-[7px]">
                        <AlertTriangle className="size-4 shrink-0" strokeWidth={2.5} />
                        {error}
                    </div>
                )}

                {isLoading ? (
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                        {[1, 2, 3].map(i => (
                            <div key={i} className="flex flex-col gap-4">
                                <div className="aspect-video w-full border-2 border-[#1a1a2e] bg-[#e8f4f8] animate-pixel-shimmer" />
                                <div className="h-5 w-3/4 bg-[#e8f4f8] border-2 border-[#1a1a2e] animate-pixel-shimmer" />
                            </div>
                        ))}
                    </div>
                ) : filteredItems.length === 0 ? (
                    <div className="py-24 text-center">
                        <Trash2 className="size-10 text-[#888888] mx-auto mb-4" strokeWidth={2} />
                        <h3 className="font-['Press_Start_2P'] text-[10px] text-[#1a1a2e] mb-2 tracking-normal">SEM ITENS POR AQUI</h3>
                        <p className="font-['VT323'] text-xl text-[#888888] max-w-sm mx-auto">
                            {searchTerm ? "Nenhum item corresponde a sua busca." : "Voce nao possui nenhum resumo deletado recentemente."}
                        </p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                        <AnimatePresence mode="popLayout">
                            {filteredItems.map((item) => {
                                const daysRemaining = item.days_remaining ?? 5;
                                const retention = getRetentionStyle(daysRemaining);
                                const retentionProgress = Math.max(0, Math.min(100, (daysRemaining / 5) * 100));

                                return (
                                    <motion.div
                                        key={item.id}
                                        layout
                                        initial={{ opacity: 0, y: 15 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        exit={{ opacity: 0, scale: 0.98 }}
                                    >
                                    <BaseCard className="flex flex-col gap-4 p-4 overflow-hidden group">
                                        <div className="relative aspect-video w-full overflow-hidden bg-[#e8f4f8] border-2 border-[#1a1a2e] pixel-thumbnail-wrapper">
                                            <Image
                                                src={`https://img.youtube.com/vi/${item.id}/hqdefault.jpg`}
                                                alt={item.title}
                                                fill
                                                className="object-cover opacity-40 grayscale transition-all pixel-image"
                                            />

                                            <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-all">
                                                <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                                                    <div className="size-14 bg-white border-3 border-[#1a1a2e] shadow-[3px_3px_0_#1a1a2e] flex items-center justify-center">
                                                        <Play className="size-6 text-[#0055ff] ml-1" strokeWidth={2.5} />
                                                    </div>
                                                </div>

                                                <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between opacity-0 group-hover:opacity-100 transition-all translate-y-2 group-hover:translate-y-0">
                                                    <div className={`px-2 py-1 text-white font-['Press_Start_2P'] text-[6px] border-2 border-[#1a1a2e]`} style={{ backgroundColor: retention.bg }}>
                                                        <Zap className="size-3 fill-white inline mr-1 -mt-0.5" strokeWidth={2.5} />
                                                        {retention.label}
                                                    </div>
                                                    <div className="flex gap-1">
                                                        <button
                                                            onClick={() => setVideoToRestore(item.id)}
                                                            className="p-2 bg-white border-2 border-[#1a1a2e] text-[#00cc44] hover:bg-[#e8f4f8] transition-all"
                                                            title="Restaurar"
                                                        >
                                                            <RotateCcw className="size-4" strokeWidth={2.5} />
                                                        </button>
                                                        <button
                                                            onClick={() => setVideoToDeletePermanent(item.id)}
                                                            className="p-2 bg-white border-2 border-[#1a1a2e] text-[#ff0044] hover:bg-[#e8f4f8] transition-all"
                                                            title="Excluir permanentemente"
                                                        >
                                                            <ShieldAlert className="size-4" strokeWidth={2.5} />
                                                        </button>
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="absolute top-3 left-3">
                                                <div className="px-2 py-1 bg-white border-2 border-[#1a1a2e] font-['Press_Start_2P'] text-[6px] text-[#1a1a2e] flex items-center gap-1.5">
                                                    <Clock className="size-3" strokeWidth={2.5} />
                                                    {daysRemaining}d
                                                </div>
                                            </div>
                                        </div>

                                        <div className="flex flex-col space-y-3">
                                            <h3 className="font-['Press_Start_2P'] text-[8px] text-[#1a1a2e] line-clamp-2 min-h-[2.5rem] tracking-normal">
                                                {item.title}
                                            </h3>

                                            <div className="flex items-center gap-1.5">
                                                <Calendar className="size-3 text-[#888888]" strokeWidth={2.5} />
                                                <span className="font-['VT323'] text-lg text-[#888888]">
                                                    Excluido em {format(new Date(item.created_at), "dd 'de' MMM", { locale: ptBR })}
                                                </span>
                                            </div>

                                            <div className="space-y-1.5 pt-1">
                                                <div className="flex justify-between items-center">
                                                    <span className="font-['Press_Start_2P'] text-[6px] text-[#888888]">RETENCAO</span>
                                                    <span className="font-['Press_Start_2P'] text-[6px] text-[#1a1a2e] flex items-center gap-1">
                                                        <Timer className="size-3" strokeWidth={2.5} />
                                                        {Math.round(retentionProgress)}%
                                                    </span>
                                                </div>
                                                <div className="pixel-progress">
                                                    <div
                                                        className={`pixel-progress-fill ${retention.bar}`}
                                                        style={{ width: `${retentionProgress}%` }}
                                                    />
                                                </div>
                                            </div>
                                        </div>
                                    </BaseCard>
                                    </motion.div>
                                );
                            })}
                        </AnimatePresence>
                    </div>
                )}

                <ConfirmModal
                    isOpen={!!videoToRestore}
                    onClose={() => setVideoToRestore(null)}
                    onConfirm={() => videoToRestore && handleRestore(videoToRestore)}
                    title="RESTAURAR?"
                    message="Deseja mover este resumo de volta para sua biblioteca principal agora?"
                    confirmText="RESTAURAR"
                    variant="primary"
                />

                <ConfirmModal
                    isOpen={!!videoToDeletePermanent}
                    onClose={() => setVideoToDeletePermanent(null)}
                    onConfirm={() => videoToDeletePermanent && handlePermanentDelete(videoToDeletePermanent)}
                    title="EXCLUIR PERMANENTEMENTE?"
                    message="Esta acao nao pode ser desfeita. O item sera removido definitivamente."
                    confirmText="EXCLUIR"
                    variant="danger"
                />
            </div>
        </AuthGuard>
    );
}