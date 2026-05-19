"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { MoveLeft, AlertCircle, Home } from "lucide-react";

export default function NotFound() {
    return (
        <div className="flex min-h-[80vh] flex-col items-center justify-center p-4 text-center">
            <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="relative mb-8"
            >
                <div className="text-[12rem] font-black leading-none text-accent opacity-5">404</div>
                <div className="absolute inset-0 flex items-center justify-center">
                    <div className="size-24 rounded-[2.5rem] bg-accent/10 border border-accent/20 flex items-center justify-center text-accent animate-pulse">
                        <AlertCircle className="size-12" />
                    </div>
                </div>
            </motion.div>

            <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
            >
                <h1 className="mb-4 text-4xl font-bold tracking-tight">Caminho Desconhecido</h1>
                <p className="mx-auto mb-10 max-w-md text-lg text-muted-foreground font-medium">
                    A inteligência artificial não encontrou nada por aqui. Talvez a página tenha sido movida para outra dimensão?
                </p>

                <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                    <Link
                        href="/"
                        className="flex h-12 items-center gap-2 rounded-2xl bg-neutral-900 px-8 text-sm font-black uppercase tracking-widest text-white shadow-xl hover:scale-105 transition-all"
                    >
                        <Home className="size-4" />
                        Voltar ao Início
                    </Link>
                    <button
                        onClick={() => window.history.back()}
                        className="flex h-12 items-center gap-2 rounded-2xl bg-white dark:bg-neutral-900 px-8 text-sm font-black uppercase tracking-widest border border-border hover:bg-neutral-50 dark:hover:bg-neutral-800 transition-all"
                    >
                        <MoveLeft className="size-4" />
                        Página Anterior
                    </button>
                </div>
            </motion.div>

            {/* Background Aesthetic */}
            <div className="fixed inset-0 -z-10 bg-[radial-gradient(circle_at_50%_50%,rgba(99,102,241,0.03),transparent)]" />
        </div>
    );
}
