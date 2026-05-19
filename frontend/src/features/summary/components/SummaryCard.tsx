import { motion } from "framer-motion";
import { Play, Heart, Trash2, Clock, Zap } from "lucide-react";
import Image from "next/image";
import { Video } from "@/config/api";
import { BaseCard } from "@/shared/components/ui";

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
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.5, ease: [0.2, 0, 0, 1] }}
            onClick={() => onClick(video)}
        >
            <BaseCard className="group cursor-pointer flex flex-col gap-4 p-4 relative overflow-hidden transition-all duration-300 hover:border-slate-300 hover:shadow-lg hover:shadow-slate-100/50">
                <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-slate-100 border border-slate-100">
                    <Image
                        src={thumbnailUrl}
                        alt={video.title}
                        fill
                        className="object-cover transition-transform duration-700 group-hover:scale-105"
                    />

                    {/* Duration Badge */}
                    <div className="absolute top-3 left-3">
                        <div className="px-2 py-1 rounded-lg bg-white/90 backdrop-blur-md border border-slate-200 text-[10px] font-bold text-slate-900 shadow-sm flex items-center gap-1.5">
                            <Clock size={12} strokeWidth={1.5} className="text-slate-500" />
                            {formatDuration(video.duration)}
                        </div>
                    </div>

                    {/* Play Button Overlay */}
                    <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300 bg-[#1c1a48]/10">
                        <div className="size-12 rounded-full bg-white text-[#2f2a84] flex items-center justify-center shadow-xl transform scale-90 group-hover:scale-100 transition-transform duration-300">
                            <Play size={18} fill="currentColor" className="ml-0.5" />
                        </div>
                    </div>
                </div>

                <div className="flex flex-col space-y-3 px-1">
                    <div className="space-y-1">
                        <h3 className="text-[15px] font-bold text-slate-900 leading-snug line-clamp-2 min-h-[2.5rem] group-hover:text-slate-600 transition-colors">
                            {video.title}
                        </h3>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-slate-50">
                        <div className="flex flex-col">
                            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Economia</span>
                            <div className="flex items-center gap-1.5 mt-0.5">
                                <Zap size={10} className="text-amber-500 fill-amber-500" />
                                <span className="text-xs font-bold text-slate-900">{timeSavedMin} min</span>
                            </div>
                        </div>

                        <div className="flex items-center gap-1">
                            <button
                                className="p-2 rounded-xl text-slate-400 hover:bg-slate-50 hover:text-slate-900 transition-all"
                                onClick={(e) => { e.stopPropagation(); }}
                            >
                                <Heart size={16} strokeWidth={1.5} />
                            </button>
                            <button
                                className="p-2 rounded-xl text-slate-400 hover:bg-rose-50 hover:text-rose-500 transition-all"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    if (onDelete) onDelete(video.id, e);
                                }}
                            >
                                <Trash2 size={16} strokeWidth={1.5} />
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
