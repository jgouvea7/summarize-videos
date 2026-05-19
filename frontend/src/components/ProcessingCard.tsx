import { motion } from "framer-motion";
import { Loader2, Sparkles } from "lucide-react";
import { Video } from "@/services/api";
import { BaseCard } from "@/components/ui/BaseCard";

interface ProcessingCardProps {
    video: Video;
}

export function ProcessingCard({ video }: ProcessingCardProps) {
    const progress = video.progress ?? 0;
    const stage = video.processing_stage ?? "waiting";
    const message = video.processing_message;

    const getStageText = (currentStage: string) => {
        if (currentStage === "downloading") return "Baixando áudio...";
        if (currentStage === "transcribing") return "Transcrevendo conteúdo...";
        if (currentStage === "summarizing") return "Extraindo insights...";
        if (currentStage === "generating_flashcards") return "Gerando flashcards...";
        if (currentStage === "completed") return "Concluído";
        if (currentStage === "error" || currentStage === "failed") return "Erro no processamento";
        return "Aguardando processamento...";
    };

    return (
        <motion.div
            layout
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
        >
            <BaseCard className="flex flex-col gap-3 p-4 group relative overflow-hidden">
                <div className="relative aspect-video w-full overflow-hidden rounded-2xl bg-secondary border border-accent/10 flex flex-col items-center justify-center gap-3 p-6">
                    {/* Subtle AI Glow */}
                    <div className="absolute inset-0 bg-ai-radial opacity-50" />

                    <div className="relative z-10 flex flex-col items-center gap-3 w-full">
                        <div className="flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-accent text-white text-[9px] font-bold uppercase tracking-widest shadow-lg shadow-accent/20">
                            <Sparkles className="size-2.5 fill-white" />
                            Analítica Ativa
                        </div>

                        <div className="text-2xl font-bold text-slate-900 tabular-nums tracking-tighter">
                            {progress}%
                        </div>

                        <div className="w-full max-w-[140px]">
                            <div className="h-1.5 w-full overflow-hidden rounded-full bg-gray-200">
                                <motion.div
                                    className="h-full bg-accent origin-left"
                                    initial={{ scaleX: 0 }}
                                    animate={{ scaleX: Math.max(0, Math.min(100, progress)) / 100 }}
                                    transition={{ duration: 0.2, ease: "easeOut" }}
                                />
                            </div>
                        </div>

                        <div className="flex items-center gap-2 text-[9px] font-semibold text-gray-400 uppercase tracking-widest">
                            <Loader2 className="size-3 text-accent animate-spin" />
                            <span>{message || getStageText(stage)}</span>
                        </div>
                    </div>
                </div>

                <div className="px-2 space-y-0.5">
                    <h3 className="text-lg font-semibold text-gray-900 leading-tight line-clamp-1">
                        {video.title || "Processando novo vídeo..."}
                    </h3>
                    <div className="flex items-center gap-2">
                        <div className="size-1 rounded-full bg-accent animate-pulse" />
                        <p className="text-[9px] font-bold text-accent uppercase tracking-widest">
                            Extraindo insights
                        </p>
                    </div>
                </div>
            </BaseCard>
        </motion.div>
    );
};
