"use client";

import { useState } from "react";
import { CheckCircle2 } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";

type PricingProps = {
    compact?: boolean;
};

export function Pricing({ compact = false }: PricingProps) {
    const [isAnnual, setIsAnnual] = useState(true);

    const plans = [
        {
            name: "Gratuito",
            priceDisplay: "0",
            description: "Experimente o poder da IA sem compromisso.",
            features: [
                "3 resumos cortesia",
                "Flashcards básicos",
                "Acesso à plataforma",
            ],
            buttonText: "Começar Agora",
            highlight: false,
        },
        {
            name: "Student",
            monthlyPrice: 29,
            annualPrice: 249,
            equivalentMonthly: 20,
            discountLabel: "16% OFF",
            description: "O empurrão que faltava para suas notas decolarem.",
            features: [
                "120 resumos/mês (Economia de 30h+)",
                "Flashcards & Quizzes ilimitados",
                "Sistema de Revisão Espaçada (SRI)",
                "Histórico completo de estudos",
                "Estatísticas de aprendizado",
            ],
            buttonText: "Acelerar meus Estudos",
            highlight: true,
            badge: "Mais popular",
        },
        {
            name: "Pro",
            monthlyPrice: 59,
            annualPrice: 490,
            equivalentMonthly: 40,
            discountLabel: "30% OFF",
            description: "Máxima performance para profissionais e pesquisadores.",
            features: [
                "400 resumos/mês",
                "Prioridade máxima no processamento",
                "Exportação PDF e Notion",
                "Insights avançados da IA",
                "Suporte prioritário via chat",
            ],
            buttonText: "Seja Pro",
            highlight: false,
        },
    ];

    return (
        <section id="pricing" className={cn("w-full py-12 px-6 max-w-7xl mx-auto", compact ? "py-8" : "py-24")}>
            <div className="text-center mb-16">
                <h2 className="text-4xl font-black mb-4 text-gray-900">O investimento que se paga em tempo</h2>
                <p className="text-muted-foreground">Economize horas de vídeo e foque no que realmente importa.</p>
            </div>

            <div className="flex flex-col items-center mb-16">
                <div className="flex items-center gap-3 p-1 bg-gray-100 rounded-2xl border border-gray-200">
                    <button
                        onClick={() => setIsAnnual(false)}
                        className={cn("px-8 py-2.5 rounded-xl text-sm font-bold transition-all", !isAnnual ? "bg-white shadow-md text-brand-900" : "text-gray-500")}
                    >
                        Mensal
                    </button>
                    <button
                        onClick={() => setIsAnnual(true)}
                        className={cn("px-8 py-2.5 rounded-xl text-sm font-bold transition-all", isAnnual ? "bg-white shadow-md text-brand-900" : "text-gray-500")}
                    >
                        Anual
                    </button>
                </div>
            </div>

            {/* Grid com items-stretch garante que todos os cards tenham a mesma altura do maior */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-stretch">
                {plans.map((plan, i) => {
                    const displayPrice = plan.name === "Gratuito" ? "0" : (isAnnual ? plan.equivalentMonthly : plan.monthlyPrice);

                    return (
                        <div key={i} className={cn(
                            "flex flex-col p-8 rounded-[2.5rem] border transition-all duration-300 relative",
                            plan.highlight ? "bg-brand-gradient border-[#2f2a84]/50 shadow-2xl z-10 text-[#f3f1ff]" : "bg-white border-gray-100"
                        )}>
                            {plan.badge && (
                                <span className="absolute -top-4 left-1/2 -translate-x-1/2 bg-[#2f2a84] text-[#f3f1ff] text-[10px] font-black px-4 py-1.5 rounded-full uppercase tracking-tighter shadow-lg shadow-[#2f2a84]/20">
                                    {plan.badge}
                                </span>
                            )}

                            <div className="mb-8">
                                <div className="flex justify-between items-start h-8">
                                    <h3 className={cn("text-xl font-bold", plan.highlight ? "text-[#f3f1ff]" : "text-gray-900")}>{plan.name}</h3>
                                    {isAnnual && plan.discountLabel ? (
                                        <span className={cn("text-[10px] font-bold px-2 py-1 rounded-lg animate-in fade-in duration-300", plan.highlight ? "bg-white/10 text-white" : "bg-emerald-100 text-emerald-700")}>
                                            {plan.discountLabel}
                                        </span>
                                    ) : <div className="h-6" />}
                                </div>

                                <p className="text-sm text-gray-500 mt-2 min-h-[40px] leading-snug">
                                    {plan.description}
                                </p>

                                <div className="mt-6">
                                    <div className="flex items-baseline gap-1">
                                        <span className={cn("text-2xl font-bold", plan.highlight ? "text-[#f3f1ff]" : "text-gray-900")}>R$</span>
                                        <span className={cn("text-6xl font-black tracking-tighter leading-none", plan.highlight ? "text-[#f3f1ff]" : "text-gray-900")}>
                                            {displayPrice}
                                        </span>
                                        <span className={cn("font-medium", plan.highlight ? "text-[#d6d3ff]" : "text-gray-400")}>/mês</span>
                                    </div>

                                    {/* Altura fixa para o texto da cobrança anual para o card não pular */}
                                    <div className="h-6 mt-3">
                                        {isAnnual && plan.annualPrice ? (
                                            <p className={cn("text-[11px] font-bold uppercase tracking-tighter", plan.highlight ? "text-[#d6d3ff]" : "text-primary")}>
                                                R$ {plan.annualPrice} cobrados anualmente
                                            </p>
                                        ) : null}
                                    </div>
                                </div>
                            </div>

                            {/* min-h-60 ou similar ajuda a manter a lista de features equilibrada */}
                            <ul className="space-y-4 mb-10 flex-1 min-h-[240px]">
                                {plan.features.map((feat, j) => (
                                    <li key={j} className={cn("flex gap-3 text-sm font-medium leading-tight", plan.highlight ? "text-[#d6d3ff]" : "text-gray-600")}>
                                        <CheckCircle2 className={cn("size-5 shrink-0", plan.highlight ? "text-white" : "text-[#2f2a84]")} />
                                        {feat}
                                    </li>
                                ))}
                            </ul>

                            <Link href="/register" className={cn(
                                "w-full py-4 rounded-2xl font-black text-xs uppercase tracking-widest text-center transition-all active:scale-95",
                                plan.highlight ? "bg-white text-[#2f2a84] shadow-xl shadow-black/10 hover:bg-[#f3f1ff]" : "bg-brand-gradient text-[#f3f1ff] hover:brightness-105"
                            )}>
                                {plan.buttonText}
                            </Link>
                        </div>
                    );
                })}
            </div>
        </section>
    );
}