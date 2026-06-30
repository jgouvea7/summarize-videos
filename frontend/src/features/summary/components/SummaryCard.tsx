import { motion } from "framer-motion";
import { Play, Trash2, Clock, Zap } from "lucide-react";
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
    const timeSavedMin = Math.floor(video.duration / 60 * 0.85);

    return (
        <motion.div
            layout
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.3 }}
            onClick={() => onClick(video)}
        >
            <BaseCard className="group cursor-pointer flex flex-col gap-4 p-4 relative overflow-hidden">
                <div className="relative aspect-video w-full overflow-hidden bg-[#e8f4f8] border-2 border-[#1a1a2e] pixel-thumbnail-wrapper">
                    <Image
                        src={thumbnailUrl}
                        alt={video.title}
                        fill
                        className="object-cover transition-transform duration-300 group-hover:scale-105 pixel-image"
                    />

                    <div className="absolute top-3 left-3">
                        <div className="px-2 py-1 bg-white border-2 border-[#1a1a2e] font-['Press_Start_2P'] text-[6px] text-[#1a1a2e] flex items-center gap-1.5">
                            <Clock size={8} strokeWidth={2.5} />
                            {formatDuration(video.duration)}
                        </div>
                    </div>

                    <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity bg-[#0055ff]/10">
                        <div className="size-12 bg-white border-3 border-[#1a1a2e] shadow-[3px_3px_0_#1a1a2e] flex items-center justify-center transform scale-90 group-hover:scale-100 transition-transform">
                            <Play size={18} fill="currentColor" className="ml-0.5 text-[#0055ff]" strokeWidth={2.5} />
                        </div>
                    </div>
                </div>

                <div className="flex flex-col space-y-3 px-1">
                    <div className="space-y-1">
                        <h3 className="font-['Press_Start_2P'] text-[8px] text-[#1a1a2e] leading-snug line-clamp-2 min-h-[2.5rem] tracking-normal group-hover:text-[#0055ff] transition-colors">
                            {video.title}
                        </h3>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t-2 border-[#e8f4f8]">
                        <div className="flex flex-col">
                            <span className="font-['Press_Start_2P'] text-[5px] text-[#888888] tracking-normal">POUPADO</span>
                            <div className="flex items-center gap-1.5 mt-0.5">
                                <Zap size={8} className="text-[#ffcc00] fill-[#ffcc00]" strokeWidth={2.5} />
                                <span className="font-['Press_Start_2P'] text-[7px] text-[#1a1a2e]">{timeSavedMin} min</span>
                            </div>
                        </div>

                        <div className="flex items-center gap-1">
                            <button
                                className="p-2 border-2 border-transparent text-[#888888] hover:border-[#1a1a2e] hover:bg-[#e8f4f8] transition-all"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    if (onDelete) onDelete(video.id, e);
                                }}
                            >
                                <Trash2 size={14} strokeWidth={2.5} />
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