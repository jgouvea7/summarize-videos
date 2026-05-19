"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Loader2, Mail, Lock, User, ArrowRight } from "lucide-react";
import Link from "next/link";
import { useAuth } from "@/features/auth/hooks/useAuth";

export default function RegisterPage() {
    const [email, setEmail] = useState("");
    const [fullName, setFullName] = useState("");
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [acceptedTerms, setAcceptedTerms] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const { register } = useAuth();
    const router = useRouter();

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);

        if (!acceptedTerms) {
            setError("Você precisa aceitar os Termos de Uso e a Política de Privacidade.");
            return;
        }

        if (password !== confirmPassword) {
            setError("As senhas não coincidem.");
            return;
        }

        if (password.length < 6) {
            setError("A senha deve ter no mínimo 6 caracteres.");
            return;
        }

        const alphanumericRegex = /^[a-zA-Z0-9]+$/;
        if (!alphanumericRegex.test(password)) {
            setError("A senha deve conter apenas letras e números.");
            return;
        }

        setIsLoading(true);
        try {
            await register(email, fullName, password);
            router.push("/");
        } catch (err: unknown) {
            const error = err as { response?: { data?: { detail?: string } } };
            console.error("Registration failed:", error);
            const detail = error.response?.data?.detail;
            const message = detail === "Email already registered"
                ? "Este e-mail já está cadastrado. Tente fazer login."
                : detail || "Falha ao registrar. Tente novamente mais tarde.";
            setError(message);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="flex flex-col items-center justify-center min-h-screen w-full px-4">
            <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="w-full max-w-md bg-white p-10 rounded-[2.5rem] border border-gray-100 shadow-2xl shadow-[#1c1a48]/5"
            >
                <div className="text-center mb-8">
                    <h1 className="text-3xl font-bold mb-3 text-gray-900 tracking-tight">Criar Conta</h1>
                    <p className="text-sm font-bold text-gray-400 uppercase tracking-widest">Sua jornada começa aqui</p>
                </div>

                {error && (
                    <motion.div
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="mb-6 p-4 bg-destructive/10 border border-destructive/20 text-destructive text-sm font-medium rounded-2xl text-center"
                    >
                        {error}
                    </motion.div>
                )}

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="space-y-1.5">
                        <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 ml-1">Nome Completo</label>
                        <div className="relative group">
                            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-gray-400 group-focus-within:text-[#2f2a84] transition-colors">
                                <User className="size-5" />
                            </div>
                            <input
                                type="text"
                                required
                                value={fullName}
                                onChange={(e) => setFullName(e.target.value)}
                                className="w-full h-14 bg-gray-50 border border-gray-100 rounded-2xl py-3 pl-12 pr-4 focus:outline-none focus:ring-4 focus:ring-[#2f2a84]/5 focus:border-[#2f2a84] focus:bg-white transition-all text-gray-900"
                                placeholder="Seu nome"
                            />
                        </div>
                    </div>

                    <div className="space-y-1.5">
                        <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 ml-1">E-mail Corporativo</label>
                        <div className="relative group">
                            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-gray-400 group-focus-within:text-[#2f2a84] transition-colors">
                                <Mail className="size-5" />
                            </div>
                            <input
                                type="email"
                                required
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                className="w-full h-14 bg-gray-50 border border-gray-100 rounded-2xl py-3 pl-12 pr-4 focus:outline-none focus:ring-4 focus:ring-[#2f2a84]/5 focus:border-[#2f2a84] focus:bg-white transition-all text-gray-900"
                                placeholder="seu@email.com"
                            />
                        </div>
                    </div>

                    <div className="space-y-1.5">
                        <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 ml-1">Senha de Acesso</label>
                        <div className="relative group">
                            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-gray-400 group-focus-within:text-[#2f2a84] transition-colors">
                                <Lock className="size-5" />
                            </div>
                            <input
                                type="password"
                                required
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className="w-full h-14 bg-gray-50 border border-gray-100 rounded-2xl py-3 pl-12 pr-4 focus:outline-none focus:ring-4 focus:ring-[#2f2a84]/5 focus:border-[#2f2a84] focus:bg-white transition-all text-gray-900"
                                placeholder="••••••••"
                            />
                        </div>
                        <p className="text-[9px] font-bold text-gray-400 ml-1 uppercase tracking-widest italic">Mínimo 6 caracteres (letras/números)</p>
                    </div>

                    <div className="space-y-1.5">
                        <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 ml-1">Confirmar Senha</label>
                        <div className="relative group">
                            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-gray-400 group-focus-within:text-[#2f2a84] transition-colors">
                                <Lock className="size-5" />
                            </div>
                            <input
                                type="password"
                                required
                                value={confirmPassword}
                                onChange={(e) => setConfirmPassword(e.target.value)}
                                className="w-full h-14 bg-gray-50 border border-gray-100 rounded-2xl py-3 pl-12 pr-4 focus:outline-none focus:ring-4 focus:ring-[#2f2a84]/5 focus:border-[#2f2a84] focus:bg-white transition-all text-gray-900"
                                placeholder="••••••••"
                            />
                        </div>
                    </div>

                    <div className="flex items-start gap-3 mt-4 mb-2">
                        <input
                            type="checkbox"
                            checked={acceptedTerms}
                            onChange={(e) => setAcceptedTerms(e.target.checked)}
                            className="mt-1 size-4 rounded border-gray-300 text-[#2f2a84] focus:ring-[#2f2a84]"
                        />
                        <p className="text-xs font-medium text-gray-600 leading-tight">
                            Eu li e concordo com os{" "}
                            <Link href="/terms" target="_blank" className="text-[#2f2a84] hover:underline">Termos de Uso</Link>
                            {" "}e{" "}
                            <Link href="/privacy" target="_blank" className="text-[#2f2a84] hover:underline">Política de Privacidade</Link>.
                        </p>
                    </div>

                    <button
                        type="submit"
                        disabled={isLoading || !acceptedTerms}
                        className="w-full h-14 bg-brand-gradient text-[#f3f1ff] rounded-2xl font-black uppercase tracking-widest text-xs flex items-center justify-center gap-3 hover:brightness-105 hover:scale-[1.02] transition-all active:scale-[0.98] disabled:opacity-50 disabled:active:scale-100 shadow-lg shadow-[#1c1a48]/20"
                    >
                        {isLoading ? (
                            <Loader2 className="size-6 animate-spin" />
                        ) : (
                            <>
                                Criar Minha Conta <ArrowRight className="size-5" />
                            </>
                        )}
                    </button>
                </form>

                <div className="mt-10 text-center text-xs font-bold">
                    <span className="text-gray-400 uppercase tracking-widest">Já possui conta? </span>
                    <Link href="/login" className="text-[#2f2a84] hover:underline decoration-2 underline-offset-4">
                        FAZER LOGIN
                    </Link>
                </div>
            </motion.div>
        </div>
    );
}
