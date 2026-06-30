import { motion, AnimatePresence } from "framer-motion";
import { RotateCcw, X, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";

interface ConfirmModalProps {
    isOpen: boolean;
    onClose: () => void;
    onConfirm: () => void;
    title: string;
    message: string;
    confirmText: string;
    cancelText?: string;
    variant?: "danger" | "primary";
}

export function ConfirmModal({
    isOpen,
    onClose,
    onConfirm,
    title,
    message,
    confirmText,
    cancelText = "CANCELAR",
    variant = "primary"
}: ConfirmModalProps) {
    return (
        <AnimatePresence>
            {isOpen && (
                <>
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={onClose}
                        className="fixed inset-0 w-screen h-screen bg-black/40 z-50"
                    />

                    <motion.div
                        initial={{ opacity: 0, scale: 0.95, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95, y: 20 }}
                        className="fixed left-1/2 top-1/2 z-[110] w-full max-w-md -translate-x-1/2 -translate-y-1/2 p-4"
                    >
                        <div className="bg-white border-3 border-[#1a1a2e] shadow-[5px_5px_0_#1a1a2e] p-6 space-y-5">
                            <div className="flex items-center justify-between">
                                <div className={cn(
                                    "size-12 border-2 border-[#1a1a2e] flex items-center justify-center",
                                    variant === "danger"
                                        ? "bg-[#ff0044] text-white"
                                        : "bg-[#0066ff] text-white"
                                )}>
                                    {variant === "danger" ? <AlertCircle className="size-6" strokeWidth={2.5} /> : <RotateCcw className="size-6" strokeWidth={2.5} />}
                                </div>
                                <button
                                    onClick={onClose}
                                    className="p-2 text-[#888888] hover:text-[#1a1a2e] transition-colors"
                                >
                                    <X className="size-6" strokeWidth={3} />
                                </button>
                            </div>

                            <div className="space-y-2">
                                <h3 className="font-['Press_Start_2P'] text-[9px] text-[#1a1a2e] tracking-normal">
                                    {title}
                                </h3>
                                <p className="font-['VT323'] text-xl text-[#888888] leading-tight">
                                    {message}
                                </p>
                            </div>

                            <div className="flex items-center gap-3 mt-6 justify-start">
                                <button
                                    onClick={onConfirm}
                                    className={cn(
                                        "h-10 px-5 font-['Press_Start_2P'] text-[8px] tracking-normal transition-all border-2 border-[#1a1a2e] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none",
                                        variant === "danger"
                                            ? "bg-[#ff0044] text-white shadow-[2px_2px_0_#1a1a2e] hover:bg-[#ff0044]/90"
                                            : "bg-[#0066ff] text-white shadow-[2px_2px_0_#1a1a2e] hover:bg-[#0066ff]/90"
                                    )}
                                >
                                    {confirmText}
                                </button>
                                <button
                                    onClick={onClose}
                                    className="h-10 px-5 font-['Press_Start_2P'] text-[8px] tracking-normal bg-white text-[#1a1a2e] border-2 border-[#1a1a2e] hover:bg-[#e8f4f8] transition-all"
                                >
                                    {cancelText}
                                </button>
                            </div>
                        </div>
                    </motion.div>
                </>
            )}
        </AnimatePresence>
    );
}