"use client";

import React, { createContext, useContext, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle, AlertCircle, Info, X } from 'lucide-react';

type ToastType = 'success' | 'error' | 'info';

interface Toast {
    id: string;
    message: string;
    type: ToastType;
}

interface ToastContextType {
    showToast: (message: string, type?: ToastType) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export function ToastProvider({ children }: { children: React.ReactNode }) {
    const [toasts, setToasts] = useState<Toast[]>([]);

    const showToast = useCallback((message: string, type: ToastType = 'success') => {
        const id = Math.random().toString(36).substr(2, 9);
        setToasts((prev) => [...prev, { id, message, type }]);
        setTimeout(() => {
            setToasts((prev) => prev.filter((t) => t.id !== id));
        }, 5000);
    }, []);

    const removeToast = (id: string) => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
    };

    return (
        <ToastContext.Provider value={{ showToast }}>
            {children}
            <div className="fixed bottom-6 right-6 z-[100] flex flex-col gap-3 pointer-events-none">
                <AnimatePresence>
                    {toasts.map((toast) => (
                        <motion.div
                            key={toast.id}
                            initial={{ opacity: 0, x: 50, scale: 0.9 }}
                            animate={{ opacity: 1, x: 0, scale: 1 }}
                            exit={{ opacity: 0, x: 20, scale: 0.9 }}
                            className="pointer-events-auto"
                        >
                            <div className={`
                flex items-center gap-4 px-5 py-4 rounded-2xl shadow-2xl border backdrop-blur-md min-w-[320px]
                ${toast.type === 'success' ? 'bg-white/90 border-emerald-500/20 text-emerald-600' : ''}
                ${toast.type === 'error' ? 'bg-white/90 border-destructive/20 text-destructive' : ''}
                ${toast.type === 'info' ? 'bg-white/90 border-accent/20 text-accent' : ''}
              `}>
                                <div className={`
                  size-10 rounded-xl flex items-center justify-center shrink-0
                  ${toast.type === 'success' ? 'bg-emerald-500/10 text-emerald-500' : ''}
                  ${toast.type === 'error' ? 'bg-destructive/10 text-destructive' : ''}
                  ${toast.type === 'info' ? 'bg-accent/10 text-accent' : ''}
                `}>
                                    {toast.type === 'success' && <CheckCircle className="size-5" />}
                                    {toast.type === 'error' && <AlertCircle className="size-5" />}
                                    {toast.type === 'info' && <Info className="size-5" />}
                                </div>

                                <p className="flex-1 text-sm font-bold leading-tight text-gray-900">
                                    {toast.message}
                                </p>

                                <button
                                    onClick={() => removeToast(toast.id)}
                                    className="p-1.5 rounded-lg hover:bg-black/5 transition-colors"
                                >
                                    <X className="size-4 opacity-50" />
                                </button>
                            </div>
                        </motion.div>
                    ))}
                </AnimatePresence>
            </div>
        </ToastContext.Provider>
    );
}

export function useToast() {
    const context = useContext(ToastContext);
    if (!context) throw new Error('useToast must be used within ToastProvider');
    return context;
}
