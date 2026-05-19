import { motion } from "framer-motion";
import { Play, Heart, Trash2, Clock, Zap } from "lucide-react";
import Image from "next/image";
import { Video } from "@/services/api";
import { BaseCard } from "@/components/ui/BaseCard";

interface SummaryCardProps {
    video: Video;
    onClick: (video: Video) => void;
    onDelete?: (id: string, e: React.MouseEvent) => void;
}

export function SummaryCard({ video, onClick, onDelete }: SummaryCardProps) {
    const thumbnailUrl = `https://img.youtube.com/vi/${video.id}/hqdefault.jpg`;
    const economyPercent = 85;
    const timeSavedMin = Math.floor(video.duration / 60 * 0.85);

    return (
        <motion.div
            layout
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95 }}
            onClick={() => onClick(video)}
        >
            <BaseCard className="group cursor-pointer flex flex-col gap-3 p-4 relative overflow-hidden hover:border-accent/30">
            <div className="relative aspect-video w-full overflow-hidden rounded-2xl bg-secondary">
                <Image
                    src={thumbnailUrl}
                    alt={video.title}
                    fill
                    className="object-cover transition-transform duration-700 group-hover:scale-105"
                />

                <div className="absolute inset-0 bg-accent/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

                {/* Badges */}
                <div className="absolute top-3 left-3 flex gap-2">
                    <div className="px-2.5 py-1 rounded-lg bg-white/90 backdrop-blur-md border border-gray-100 text-[10px] font-bold text-gray-900 flex items-center gap-1.5 shadow-sm">
                        <Clock className="size-3 text-accent" />
                        {formatDuration(video.duration)}
                    </div>
                </div>

                <div className="absolute bottom-3 left-3 right-3 flex justify-between items-center translate-y-2 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-300">
                    <div className="px-2.5 py-1 rounded-lg bg-accent text-white text-[10px] font-bold flex items-center gap-1.5 shadow-lg shadow-accent/20">
                        <Zap className="size-3 fill-white" />
                        -{economyPercent}% TEMPO
                    </div>
                </div>

                {/* Play Button Overlay */}
                <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                    <div className="size-12 rounded-full bg-white text-accent flex items-center justify-center shadow-xl transform scale-75 group-hover:scale-100 transition-transform duration-300">
                        <Play className="size-5 fill-accent ml-0.5" />
                    </div>
                </div>
            </div>

            <div className="flex flex-col space-y-2 px-1">
                <h3 className="text-lg font-semibold text-gray-900 leading-tight line-clamp-1 group-hover:text-accent transition-colors">
                    {video.title}
                </h3>

                <div className="flex items-center justify-between">
                    <div className="flex flex-col">
                        <p className="text-[9px] font-bold text-gray-400 uppercase tracking-widest">Economia Estimada</p>
                        <p className="text-xs font-medium text-accent">~{timeSavedMin} min salvos</p>
                    </div>

                    <div className="flex items-center gap-1">
                        <button
                            className="p-2 rounded-xl text-gray-400 hover:bg-accent/5 hover:text-accent transition-all active:scale-90"
                            onClick={(e) => { e.stopPropagation(); /* Favoritar */ }}
                        >
                            <Heart className="size-4" />
                        </button>
                        <button
                            className="p-2 rounded-xl text-gray-400 hover:bg-red-50 hover:text-red-500 transition-all active:scale-90"
                            onClick={(e) => {
                                e.stopPropagation();
                                if (onDelete) onDelete(video.id, e);
                            }}
                        >
                            <Trash2 className="size-4" />
                        </button>
                    </div>
                </div>
            </div>
            </BaseCard>
        </motion.div>
    );
}

function formatDuration(seconds: number): string {
    const minutes = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${minutes}:${secs.toString().padStart(2, '0')}`;
}

