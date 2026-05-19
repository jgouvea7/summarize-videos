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
        if (currentStage === "downloading") return "Baixando conteúdo...";
        if (currentStage === "transcribing") return "Transcrevendo vídeo...";
        if (currentStage === "summarizing") return "Extraindo insights...";
        if (currentStage === "generating_flashcards") return "Criando flashcards...";
        if (currentStage === "completed") return "Concluído";
        if (currentStage === "error" || currentStage === "failed") return "Falha no processamento";
        return "Iniciando análise...";
    };

    return (
        <motion.div
            layout
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.4, ease: [0.2, 0, 0, 1] }}
        >
            <BaseCard className="flex flex-col gap-4 p-4 group relative overflow-hidden bg-slate-50/50 border-slate-100 shadow-sm">
                <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-white border border-slate-100 flex flex-col items-center justify-center gap-4 p-6 shadow-inner">
                    <div className="relative z-10 flex flex-col items-center gap-4 w-full">
                        <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-[#2f2a84] text-[#f3f1ff] text-[9px] font-bold uppercase tracking-widest">
                            <Sparkles size={10} className="fill-[#f3f1ff]" />
                            Inteligência Ativa
                        </div>

                        <div className="flex flex-col items-center gap-1">
                            <span className="text-3xl font-bold text-slate-900 tabular-nums tracking-tight">
                                {progress}<span className="text-slate-300 text-xl font-medium">%</span>
                            </span>
                        </div>

                        <div className="w-full max-w-[140px] space-y-3">
                            <div className="h-1 w-full overflow-hidden rounded-full bg-slate-100">
                                <motion.div
                                    className="h-full bg-[#2f2a84] origin-left"
                                    initial={{ scaleX: 0 }}
                                    animate={{ scaleX: Math.max(0, Math.min(100, progress)) / 100 }}
                                    transition={{ duration: 0.3, ease: "easeOut" }}
                                />
                            </div>
                        </div>

                        <div className="flex items-center gap-2 text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                            <Loader2 size={12} strokeWidth={2} className="text-[#2f2a84] animate-spin" />
                            <span>{message || getStageText(stage)}</span>
                        </div>
                    </div>
                </div>

                <div className="px-1 space-y-1">
                    <h3 className="text-[15px] font-bold text-slate-900 leading-snug line-clamp-1 opacity-50">
                        {video.title || "Processando novo vídeo..."}
                    </h3>
                    <div className="flex items-center gap-2">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                            {stage === 'downloading' ? 'Estágio 1/3' : stage === 'transcribing' ? 'Estágio 2/3' : 'Estágio 3/3'}
                        </span>
                    </div>
                </div>
            </BaseCard>
        </motion.div>
    );
}
