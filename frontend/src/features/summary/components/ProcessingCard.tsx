import { motion } from "framer-motion";
import { Loader2, Sparkles } from "lucide-react";
import { Video } from "@/config/api";
import { BaseCard } from "@/shared/components/ui";

interface ProcessingCardProps {
    video: Video;
}

export function ProcessingCard({ video }: ProcessingCardProps) {
    const progress = video.progress ?? 0;
    const stage = video.processing_stage ?? "waiting";
    const message = video.processing_message;

    const getStageText = (currentStage: string) => {
        if (currentStage === "waiting" || currentStage === "queued") return "AGUARDANDO...";
        if (currentStage === "downloading") return "BAIXANDO...";
        if (currentStage === "transcribing") return "TRANSCREVENDO...";
        if (currentStage === "summarizing") return "EXTRAINDO INSIGHTS...";
        if (currentStage === "generating_flashcards") return "CRIANDO FLASHCARDS...";
        if (currentStage === "completed") return "CONCLUIDO";
        if (currentStage === "error" || currentStage === "failed") return "FALHA";
        return "INICIANDO...";
    };

    const getStageProgress = (currentStage: string) => {
        if (currentStage === "waiting" || currentStage === "queued") return 10;
        if (currentStage === "downloading") return 25;
        if (currentStage === "transcribing") return 50;
        if (currentStage === "summarizing") return 75;
        if (currentStage === "generating_flashcards") return 90;
        if (currentStage === "completed") return 100;
        return 5;
    };

    const displayProgress = Math.max(progress, getStageProgress(stage));
    const isError = stage === "error" || stage === "failed";

    return (
        <motion.div
            layout
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.3 }}
        >
            <BaseCard className="flex flex-col gap-4 p-4 group relative overflow-hidden">
                <div className="relative aspect-video w-full overflow-hidden bg-[#e8f4f8] border-2 border-[#1a1a2e] flex flex-col items-center justify-center gap-4 p-6">
                    <div className="relative z-10 flex flex-col items-center gap-4 w-full">
                        <div className="flex items-center gap-2 px-3 py-1 bg-[#1a1a2e] text-white font-['Press_Start_2P'] text-[6px] tracking-normal">
                            <Sparkles size={8} className="fill-white" strokeWidth={2.5} />
                            IA ATIVA
                        </div>

                        <div className="flex flex-col items-center gap-1">
                            <span className="font-['Press_Start_2P'] text-2xl text-[#1a1a2e] tabular-nums tracking-normal">
                                {displayProgress}<span className="text-[#888888] text-sm">%</span>
                            </span>
                        </div>

                        <div className="w-full max-w-[140px] space-y-3">
                            <div className="pixel-progress pixel-progress-blue">
                                <div
                                    className="pixel-progress-fill"
                                    style={{ width: `${Math.min(displayProgress, 100)}%` }}
                                />
                            </div>
                        </div>

                        <div className="flex items-center gap-2 font-['Press_Start_2P'] text-[6px] text-[#888888] tracking-normal">
                            {!isError ? (
                                <Loader2 size={10} className="text-[#0066ff] animate-spin" strokeWidth={2.5} />
                            ) : null}
                            <span>{message || getStageText(stage)}</span>
                        </div>
                    </div>
                </div>

                <div className="px-1 space-y-1">
                    <h3 className="font-['Press_Start_2P'] text-[8px] text-[#1a1a2e] leading-snug line-clamp-1 opacity-50 tracking-normal">
                        {video.title || "PROCESSANDO..."}
                    </h3>
                    <div className="flex items-center gap-2">
                        <span className="font-['Press_Start_2P'] text-[5px] text-[#888888] tracking-normal">
                            {stage === 'waiting' || stage === 'downloading' ? '1/3' : stage === 'transcribing' ? '2/3' : '3/3'}
                        </span>
                    </div>
                </div>
            </BaseCard>
        </motion.div>
    );
}