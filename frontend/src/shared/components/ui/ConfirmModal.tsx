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
    cancelText = "Cancelar",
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
                        className="fixed inset-0 w-screen h-screen bg-black/30 backdrop-blur-sm z-50"
                    />

                    <motion.div
                        initial={{ opacity: 0, scale: 0.95, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95, y: 20 }}
                        className="fixed left-1/2 top-1/2 z-[110] w-full max-w-md -translate-x-1/2 -translate-y-1/2 p-4"
                    >
                        <div className="relative overflow-hidden max-w-md w-full rounded-2xl bg-white border border-gray-200 shadow-xl p-6 space-y-4">
                            <div className="flex items-center justify-between">
                                <div className={cn(
                                    "size-12 rounded-2xl flex items-center justify-center shadow-sm",
                                    variant === "danger"
                                        ? "bg-red-50 text-red-500 shadow-red-500/10"
                                        : "bg-accent/10 text-accent shadow-accent/10"
                                )}>
                                    {variant === "danger" ? <AlertCircle className="size-6" /> : <RotateCcw className="size-6" />}
                                </div>
                                <button
                                    onClick={onClose}
                                    className="p-2 text-gray-400 hover:text-gray-900 transition-colors duration-150 ease-out"
                                >
                                    <X className="size-6" />
                                </button>
                            </div>

                            <div className="space-y-2">
                                <h3 className="text-xl font-bold tracking-tight text-gray-900">
                                    {title}
                                </h3>
                                <p className="text-gray-500 text-sm leading-relaxed font-medium">
                                    {message}
                                </p>
                            </div>

                            <div className="flex items-center gap-3 mt-6 justify-start">
                                <button
                                    onClick={onConfirm}
                                    className={cn(
                                        "h-10 px-5 rounded-xl font-black uppercase tracking-widest text-[11px] transition-colors duration-150 ease-out whitespace-nowrap",
                                        variant === "danger"
                                            ? "bg-red-500 text-white hover:bg-red-600"
                                            : "bg-accent text-white hover:bg-indigo-600"
                                    )}
                                >
                                    {confirmText}
                                </button>
                                <button
                                    onClick={onClose}
                                    className="h-10 px-5 rounded-xl font-black uppercase tracking-widest text-[11px] bg-gray-50 text-gray-600 border border-gray-200 hover:bg-gray-100 transition-colors duration-150 ease-out whitespace-nowrap"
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
