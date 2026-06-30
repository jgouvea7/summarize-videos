"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Mail, Lock, ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { Button } from "@/shared/components/ui";

export default function LoginPage() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const { login } = useAuth();
    const router = useRouter();

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);
        setError(null);
        try {
            await login(email, password);
            router.push("/");
        } catch (err: unknown) {
            const error = err as { response?: { data?: { detail?: string } } };
            console.error("Login failed:", error);
            const detail = error.response?.data?.detail;
            const message = detail === "Incorrect email or password"
                ? "E-MAIL OU SENHA INCORRETOS."
                : detail || "FALHA NO LOGIN.";
            setError(message);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="flex flex-col items-center justify-center min-h-screen w-full px-4 bg-[#e8f4f8] pixel-grid-bg">
            <div className="w-full max-w-md bg-white border-3 border-[#1a1a2e] shadow-[5px_5px_0_#1a1a2e] p-8">
                <Link
                    href="/"
                    className="inline-flex items-center gap-2 mb-6 font-['Press_Start_2P'] text-[7px] text-[#888888] hover:text-[#0055ff] transition-colors tracking-normal"
                >
                    <ArrowLeft size={14} strokeWidth={2.5} />
                    VOLTAR
                </Link>
                <div className="text-center mb-8">
                    <h1 className="font-['Press_Start_2P'] text-sm text-[#1a1a2e] mb-3 tracking-normal">ACESSO</h1>
                    <p className="font-['Press_Start_2P'] text-[7px] text-[#888888] tracking-normal">ENTRAR NO SISTEMA</p>
                </div>

                {error && (
                    <div className="mb-6 p-4 bg-[#ff0044] border-2 border-[#1a1a2e] text-white font-['Press_Start_2P'] text-[7px] text-center tracking-normal">
                        {error}
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-5">
                    <div className="space-y-1.5">
                        <label className="font-['Press_Start_2P'] text-[6px] text-[#888888] ml-1 tracking-normal">E-MAIL</label>
                        <div className="relative">
                            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-[#888888]">
                                <Mail className="size-4" strokeWidth={2.5} />
                            </div>
                            <input
                                type="email"
                                required
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                className="w-full h-12 bg-white border-2 border-[#1a1a2e] pl-12 pr-4 focus:outline-none focus:border-[#0055ff] font-['VT323'] text-lg text-[#1a1a2e]"
                                placeholder="seu@email.com"
                            />
                        </div>
                    </div>

                    <div className="space-y-1.5">
                        <label className="font-['Press_Start_2P'] text-[6px] text-[#888888] ml-1 tracking-normal">SENHA</label>
                        <div className="relative">
                            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-[#888888]">
                                <Lock className="size-4" strokeWidth={2.5} />
                            </div>
                            <input
                                type="password"
                                required
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className="w-full h-12 bg-white border-2 border-[#1a1a2e] pl-12 pr-4 focus:outline-none focus:border-[#0055ff] font-['VT323'] text-lg text-[#1a1a2e]"
                                placeholder="********"
                            />
                        </div>
                    </div>

                    <Button
                        type="submit"
                        disabled={isLoading}
                        variant="primary"
                        className="w-full h-12"
                    >
                        {isLoading ? (
                            <Loader2 className="size-5 animate-spin" />
                        ) : (
                            "ENTRAR"
                        )}
                    </Button>
                </form>

                <div className="mt-8 text-center">
                    <span className="font-['Press_Start_2P'] text-[7px] text-[#888888] tracking-normal">NOVO JOGADOR? </span>
                    <Link href="/register" className="font-['Press_Start_2P'] text-[7px] text-[#0055ff] hover:underline tracking-normal">
                        CRIAR PERSONAGEM
                    </Link>
                </div>
            </div>
        </div>
    );
}