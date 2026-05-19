"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Trash2, RotateCcw, AlertTriangle, Calendar, ShieldAlert, Clock, Play, Zap, Search } from "lucide-react";
import { Video, VideoService } from "@/config/api";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { AuthGuard } from "@/features/auth";
import Image from "next/image";
import { BaseCard, ConfirmModal } from "@/shared/components/ui";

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
            setError("Não foi possível acessar a lixeira. Tente novamente mais tarde.");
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
            setError("Erro ao restaurar vídeo. Tente novamente.");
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
            setError("Erro ao excluir definitivamente. Tente novamente.");
        }
    };

    const getRetentionStyle = (daysRemaining: number) => {
        if (daysRemaining <= 1) {
            return {
                badge: "bg-red-500 text-white",
                label: "Expira em breve",
                bar: "bg-red-500",
            };
        }
        if (daysRemaining <= 3) {
            return {
                badge: "bg-amber-500 text-white",
                label: "Prazo moderado",
                bar: "bg-amber-500",
            };
        }
        return {
            badge: "bg-emerald-500 text-white",
            label: "Dentro da janela",
            bar: "bg-emerald-500",
        };
    };

    const filteredItems = items.filter(item =>
        item.title.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <AuthGuard>
            <div className="space-y-12 py-4">
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-slate-100">
                    <div className="space-y-1">
                        <h1 className="text-3xl font-bold tracking-tight text-slate-900">Lixeira</h1>
                        <p className="text-sm text-slate-500">Itens deletados são removidos permanentemente após 5 dias.</p>
                    </div>

                    <div className="flex flex-col sm:flex-row items-center gap-4 w-full md:w-auto">
                        <div className="relative group w-full sm:w-72">
                            <Search className="size-4 absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-slate-900 transition-colors" />
                            <input
                                type="text"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                placeholder="Buscar na lixeira..."
                                className="h-11 w-full pl-11 pr-4 rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-slate-300 focus:outline-none transition-all text-sm font-medium"
                            />
                        </div>
                        <div className="h-11 px-5 rounded-xl bg-slate-100 border border-slate-200 text-slate-900 text-[10px] font-bold uppercase tracking-widest flex items-center gap-2">
                            TOTAL: {items.length}
                        </div>
                    </div>
                </div>

                {error && (
                    <motion.div
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="p-4 bg-destructive/10 border border-destructive/20 text-destructive text-sm font-medium rounded-2xl"
                    >
                        {error}
                    </motion.div>
                )}

                {isLoading ? (
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                        {[1, 2, 3].map(i => (
                            <div key={i} className="h-48 rounded-2xl bg-gray-100 animate-pulse" />
                        ))}
                    </div>
                ) : filteredItems.length === 0 ? (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="py-24 text-center"
                    >
                        <Trash2 className="size-10 text-amber-400/70 mx-auto mb-4" />
                        <h3 className="text-xl font-semibold text-gray-900 mb-2">Sem itens por aqui</h3>
                        <p className="text-gray-500 max-w-sm mx-auto font-medium">
                            {searchTerm ? "Nenhum item corresponde à sua busca." : "Você não possui nenhum resumo deletado recentemente. Sua coleção está organizada."}
                        </p>
                    </motion.div>
                ) : (
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                        <AnimatePresence mode="popLayout">
                            {filteredItems.map((item) => (
                                (() => {
                                    const daysRemaining = item.days_remaining ?? 5;
                                    const retention = getRetentionStyle(daysRemaining);
                                    const retentionProgress = Math.max(0, Math.min(100, (daysRemaining / 5) * 100));
                                    return (
                                        <motion.div
                                            key={item.id}
                                            layout
                                            initial={{ opacity: 0, y: 20 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            exit={{ opacity: 0, scale: 0.95 }}
                                            className="group"
                                        >
                                            <BaseCard className="group cursor-pointer flex flex-col gap-3 p-4 relative overflow-hidden hover:border-amber-300/60">
                                                <div className="relative aspect-video w-full overflow-hidden rounded-2xl bg-secondary">
                                                    <Image
                                                        src={`https://img.youtube.com/vi/${item.id}/hqdefault.jpg`}
                                                        alt={item.title}
                                                        fill
                                                        className="object-cover opacity-40 grayscale transition-all duration-700 group-hover:scale-105 group-hover:opacity-60 group-hover:grayscale-[0.5]"
                                                    />

                                                    <div className="absolute inset-0 bg-amber-500/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

                                                    <div className="absolute top-3 left-3 flex gap-2">
                                                        <div className="px-2.5 py-1 rounded-lg bg-white/90 backdrop-blur-md border border-gray-100 text-[10px] font-bold text-gray-900 flex items-center gap-1.5 shadow-sm">
                                                            <Clock className="size-3 text-amber-500" />
                                                            {daysRemaining}d
                                                        </div>
                                                    </div>

                                                    <div className="absolute bottom-3 left-3 right-3 flex justify-between items-center translate-y-2 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-300">
                                                        <div className={`px-2.5 py-1 rounded-lg text-white text-[10px] font-bold flex items-center gap-1.5 shadow-lg ${retention.badge} ${retention.bar === "bg-red-500" ? "shadow-red-500/20" : retention.bar === "bg-amber-500" ? "shadow-amber-500/20" : "shadow-emerald-500/20"}`}>
                                                            <Zap className="size-3 fill-white" />
                                                            {retention.label}
                                                        </div>
                                                    </div>

                                                    <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                                                        <div className="size-12 rounded-full bg-white text-amber-600 flex items-center justify-center shadow-xl transform scale-75 group-hover:scale-100 transition-transform duration-300">
                                                            <Play className="size-5 fill-amber-600 ml-0.5" />
                                                        </div>
                                                    </div>
                                                </div>

                                                <div className="flex flex-col space-y-2 px-1">
                                                    <h3 className="text-lg font-semibold text-gray-900 leading-tight line-clamp-1 group-hover:text-amber-600 transition-colors">
                                                        {item.title}
                                                    </h3>

                                                    <div className="flex items-center justify-between">
                                                        <div className="flex flex-col">
                                                            <p className="text-[9px] font-bold text-gray-400 uppercase tracking-widest">Excluido em</p>
                                                            <p className="text-xs font-medium text-amber-600">{format(new Date(item.created_at), "dd 'de' MMM", { locale: ptBR })}</p>
                                                        </div>

                                                        <div className="flex items-center gap-1">
                                                            <button
                                                                onClick={() => setVideoToRestore(item.id)}
                                                                className="p-2 rounded-xl text-gray-400 hover:bg-emerald-50 hover:text-emerald-600 transition-all active:scale-90"
                                                            >
                                                                <RotateCcw className="size-4" />
                                                            </button>
                                                            <button
                                                                onClick={() => setVideoToDeletePermanent(item.id)}
                                                                className="p-2 rounded-xl text-gray-400 hover:bg-red-50 hover:text-red-500 transition-all active:scale-90"
                                                            >
                                                                <ShieldAlert className="size-4" />
                                                            </button>
                                                        </div>
                                                    </div>

                                                    <div className="flex items-center gap-3 text-[11px] text-gray-400 font-medium uppercase tracking-widest">
                                                        <span className="flex items-center gap-1"><Calendar className="size-3" />{retentionProgress}% janela</span>
                                                    </div>
                                                </div>
                                            </BaseCard>
                                        </motion.div>
                                    );
                                })()
                            ))}
                        </AnimatePresence>
                    </div>
                )}

                <ConfirmModal
                    isOpen={!!videoToRestore}
                    onClose={() => setVideoToRestore(null)}
                    onConfirm={() => videoToRestore && handleRestore(videoToRestore)}
                    title="Restaurar Insight?"
                    message="Deseja mover este resumo de volta para sua biblioteca principal agora?"
                    confirmText="Sim, Restaurar"
                    variant="primary"
                />

                <ConfirmModal
                    isOpen={!!videoToDeletePermanent}
                    onClose={() => setVideoToDeletePermanent(null)}
                    onConfirm={() => videoToDeletePermanent && handlePermanentDelete(videoToDeletePermanent)}
                    title="Excluir Permanentemente?"
                    message="Esta ação não pode ser desfeita. O item será removido definitivamente da lixeira."
                    confirmText="Excluir Agora"
                    variant="danger"
                />
            </div>
        </AuthGuard>
    );
}
