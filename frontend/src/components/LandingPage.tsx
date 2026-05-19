"use client";

import { motion } from "framer-motion";
import { ArrowRight, Video, Clock, Zap, CheckCircle2, Globe, Sparkles, Layout, Shield, Search } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";

export function LandingPage() {
    return (
        <div className="flex flex-col items-center w-full bg-white selection:bg-accent/30 selection:text-accent">
            {/* Nav (Simple SaaS) */}
            <nav className="w-full max-w-7xl px-6 py-6 flex justify-between items-center z-50">
                <div className="flex items-center gap-2">
                    <div className="size-8 bg-accent rounded-lg flex items-center justify-center">
                        <Video className="size-5 text-white" />
                    </div>
                    <span className="text-xl font-bold tracking-tight">Summarize.</span>
                </div>
                <div className="hidden md:flex items-center gap-8 text-sm font-medium text-muted-foreground">
                    <a href="#features" className="hover:text-foreground transition-colors">Funcionalidades</a>
                    <a href="#how-it-works" className="hover:text-foreground transition-colors">Como Funciona</a>
                    <a href="#pricing" className="hover:text-foreground transition-colors">Preços</a>
                    <Link href="/login" className="hover:text-foreground transition-colors">Entrar</Link>
                    <Link href="/register" className="bg-primary text-primary-foreground px-6 py-2.5 rounded-full font-bold hover:opacity-90 transition-opacity shadow-lg shadow-primary/10">
                        Começar Agora
                    </Link>
                </div>
            </nav>

            {/* Hero Section */}
            <section className="w-full pt-20 pb-20 md:pt-32 md:pb-40 flex flex-col items-center text-center px-6 relative overflow-hidden">
                <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-full -z-10 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-from)_0%,_transparent_100%)] from-accent/5 via-transparent to-transparent" />

                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.8, ease: "easeOut" }}
                    className="max-w-4xl"
                >
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-accent/10 text-accent text-[11px] font-bold uppercase tracking-wider mb-8 border border-accent/20">
                        <Sparkles className="size-3" />
                        <span>Sistema de estudo para vídeos longos</span>
                    </div>
                    <h1 className="text-5xl md:text-7xl font-extrabold tracking-tight mb-8 leading-[1.1]">
                        Aprenda em minutos o que{" "}
                        <span className="text-accent underline decoration-accent/20 decoration-4 underline-offset-8">
                            levaria horas de vídeo.
                        </span>
                    </h1>
                    <p className="text-xl text-muted-foreground mb-12 max-w-2xl mx-auto leading-relaxed">
                        Transforme qualquer vídeo do YouTube em material de estudo completo:
                        resumo estruturado, insights-chave, notas acionáveis e flashcards para revisar com retenção.
                    </p>
                    <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
                        <Link
                            href="/register"
                            className="w-full sm:w-auto px-10 py-5 bg-primary text-primary-foreground rounded-2xl font-black text-[11px] uppercase tracking-widest flex items-center justify-center gap-2 hover:scale-[1.02] active:scale-[0.98] transition-all shadow-xl shadow-primary/20"
                        >
                            Criar Meu Plano de Estudo <ArrowRight className="size-5" />
                        </Link>
                        <Link
                            href="/login"
                            className="w-full sm:w-auto px-10 py-5 bg-white border border-border rounded-2xl font-bold text-[11px] uppercase tracking-widest hover:bg-neutral-50 transition-all text-foreground"
                        >
                            Já tenho conta
                        </Link>
                    </div>

                    <div className="mt-20 relative w-full aspect-video rounded-[3rem] border border-gray-100 bg-white shadow-2xl overflow-hidden p-1 group">
                        <div className="h-full w-full rounded-[2.5rem] bg-gray-50 border border-gray-100 flex flex-col">
                            <div className="h-10 border-b border-gray-100 flex items-center px-6 gap-2 bg-white/50">
                                <div className="size-2 rounded-full bg-red-400" />
                                <div className="size-2 rounded-full bg-amber-400" />
                                <div className="size-2 rounded-full bg-emerald-400" />
                            </div>
                            <div className="flex-1 flex items-center justify-center flex-col p-12">
                                <div className="w-full max-w-xl p-8 rounded-[2.5rem] bg-white border border-gray-100 shadow-2xl relative overflow-hidden ai-glow">
                                    <div className="h-12 w-full bg-gray-50 rounded-xl border border-gray-100 flex items-center px-4 gap-3 text-xs text-gray-400">
                                        <Search className="size-4" />
                                        youtube.com/watch?v=...
                                    </div>
                                    <div className="mt-8 flex gap-4">
                                        <div className="h-10 flex-1 bg-accent/10 rounded-xl border border-accent/20" />
                                        <div className="size-10 bg-gray-100 rounded-xl" />
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </motion.div>
            </section>

            {/* Stats / Value Props */}
            <section className="w-full py-16 border-y border-border/40 bg-gray-50/50">
                <div className="max-w-6xl mx-auto px-6 grid grid-cols-2 lg:grid-cols-4 gap-12 text-center">
                    <div>
                        <div className="text-3xl font-extrabold mb-1 tracking-tight text-accent">Minutos</div>
                        <div className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">Receba seu resumo rápido</div>
                    </div>
                    <div>
                        <div className="text-3xl font-extrabold mb-1 tracking-tight text-accent">Any Video</div>
                        <div className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">Funciona com qualquer link do YouTube</div>
                    </div>
                    <div>
                        <div className="text-3xl font-extrabold mb-1 tracking-tight text-accent">Clareza</div>
                        <div className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">Notas e pontos práticos</div>
                    </div>
                    <div>
                        <div className="text-3xl font-extrabold mb-1 tracking-tight text-accent">Revisão</div>
                        <div className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">Flashcards para fixar conteúdo</div>
                    </div>
                </div>
            </section>

            {/* How it Works Section */}
            <section id="how-it-works" className="w-full py-24 px-6 max-w-6xl mx-auto">
                <div className="text-center mb-20">
                    <h2 className="text-3xl font-bold tracking-tight mb-4">Do link ao estudo em 3 passos</h2>
                    <p className="text-muted-foreground font-medium max-w-lg mx-auto">Fluxo direto, sem fricção, para transformar vídeo em aprendizado estruturado.</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-12">
                    {[
                        { step: "01", title: "Cole o link", desc: "Adicione a URL do vídeo que você quer dominar." },
                        { step: "02", title: "Estruturamos o conteúdo", desc: "O sistema identifica conceitos, organiza tópicos e extrai o essencial." },
                        { step: "03", title: "Estude com foco", desc: "Revise resumo, notas acionáveis e flashcards em uma rotina curta." }
                    ].map((step, i) => (
                        <div key={i} className="relative p-8 rounded-3xl bg-neutral-50/50 border border-border group hover:border-accent/30 transition-colors">
                            <div className="text-5xl font-black text-accent/10 absolute top-4 right-8 select-none group-hover:text-accent/20 transition-colors">{step.step}</div>
                            <h3 className="text-xl font-bold mb-4">{step.title}</h3>
                            <p className="text-muted-foreground leading-relaxed font-medium">{step.desc}</p>
                        </div>
                    ))}
                </div>
            </section>

            {/* Features Section */}
            <section id="features" className="w-full py-24 px-6 bg-neutral-950 text-white">
                <div className="max-w-6xl mx-auto">
                    <div className="mb-20">
                        <h2 className="text-4xl font-bold tracking-tight mb-4">Mais que resumo: um fluxo completo de aprendizagem</h2>
                        <p className="text-neutral-400 font-medium max-w-lg">Para quem precisa aprender rápido sem perder profundidade.</p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                        {[
                            {
                                icon: <Clock className="size-6" />,
                                title: "Economize horas por semana",
                                description: "Vá direto ao conteúdo que importa sem assistir tudo do início ao fim."
                            },
                            {
                                icon: <Globe className="size-6" />,
                                title: "Use com qualquer vídeo do YouTube",
                                description: "Aplique o mesmo fluxo em aulas, palestras, entrevistas e conteúdos técnicos."
                            },
                            {
                                icon: <Zap className="size-6" />,
                                title: "Receba material de estudo em segundos",
                                description: "Gere um pacote pronto para revisar assim que o vídeo for processado."
                            },
                            {
                                icon: <Layout className="size-6" />,
                                title: "Resumo realmente estruturado",
                                description: "Tópicos organizados, pontos-chave e notas acionáveis para consulta rápida."
                            },
                            {
                                icon: <Shield className="size-6" />,
                                title: "Histórico privado e seguro",
                                description: "Seu material fica na sua conta, pronto para revisão quando você precisar."
                            },
                            {
                                icon: <Sparkles className="size-6" />,
                                title: "Flashcards para retenção",
                                description: "Transforme conteúdo passivo em revisão ativa, com progresso de estudo."
                            }
                        ].map((feature, i) => (
                            <div key={i} className="p-8 rounded-3xl bg-white/5 border border-white/10 hover:bg-accent/10 hover:border-accent/30 transition-all">
                                <div className="mb-6 p-3 bg-accent/20 text-accent rounded-2xl w-fit">{feature.icon}</div>
                                <h3 className="text-lg font-bold mb-2">{feature.title}</h3>
                                <p className="text-neutral-400 text-sm leading-relaxed font-medium">{feature.description}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Pricing Section */}
            <section id="pricing" className="w-full py-32 px-6 max-w-7xl mx-auto">
                <div className="text-center mb-20">
                    <h2 className="text-4xl font-bold tracking-tight mb-4">Preços simples e transparentes</h2>
                    <p className="text-muted-foreground font-medium">Escolha o ritmo do seu estudo. Faça upgrade quando quiser escala e velocidade.</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                    {[
                        {
                            name: "Gratuito",
                            price: "0",
                            description: "Para testar o método e validar resultados.",
                            features: [
                                "3 resumos por mês",
                                "Vídeos de até 10 minutos",
                                "Resumo estruturado e pontos-chave",
                                "Ideal para uso ocasional",
                            ],
                        },
                        {
                            name: "Pro",
                            price: "29",
                            description: "Para quem estuda toda semana e precisa consistência.",
                            features: [
                                "50 resumos por mês",
                                "Vídeos de até 1 hora",
                                "Flashcards e revisão ativa",
                                "Fila prioritária + exportação PDF",
                            ],
                            popular: true,
                        },
                        {
                            name: "Ultimate",
                            price: "59",
                            description: "Para volume alto, times e fluxos avançados.",
                            features: [
                                "Resumos ilimitados",
                                "Vídeos de até 4 horas",
                                "Templates personalizados",
                                "Acesso API para automações",
                            ],
                        }
                    ].map((plan, i) => (
                        <div key={i} className={cn(
                            "flex flex-col p-10 rounded-[2.5rem] border transition-all duration-300",
                            plan.popular
                                ? "bg-white text-foreground border-accent shadow-2xl scale-105 ring-4 ring-accent/10"
                                : "bg-white border-border hover:border-accent/40"
                        )}>
                            <div className="mb-8">
                                <div className="text-lg font-bold mb-2 flex items-center gap-2">
                                    {plan.name}
                                    {plan.popular && <span className="text-[10px] bg-accent text-white px-2 py-0.5 rounded-full font-black uppercase tracking-widest">Popular</span>}
                                </div>
                                <p className="text-sm text-muted-foreground font-medium mb-4">{plan.description}</p>
                                <div className="flex items-baseline gap-1">
                                    <span className="text-sm font-bold opacity-60">R$</span>
                                    <span className="text-5xl font-black tracking-tighter">{plan.price}</span>
                                    <span className="text-sm font-bold opacity-60">/mês</span>
                                </div>
                            </div>
                            <ul className="space-y-4 mb-10 flex-1">
                                {plan.features.map((feature, j) => (
                                    <li key={j} className="flex items-center gap-3 text-sm font-medium">
                                        <CheckCircle2 className={cn("size-5 shrink-0", "text-accent")} />
                                        <span>{feature}</span>
                                    </li>
                                ))}
                            </ul>
                            <Link
                                href="/register"
                                className={cn(
                                    "w-full py-5 rounded-2xl font-black text-xs uppercase tracking-widest text-center transition-all",
                                    plan.popular
                                        ? "bg-accent text-white shadow-xl shadow-accent/20 hover:scale-[1.02]"
                                        : "bg-neutral-900 text-white hover:opacity-90 shadow-lg shadow-black/10"
                                )}
                            >
                                {plan.popular ? "Começar no Pro" : "Selecionar Plano"}
                            </Link>
                        </div>
                    ))}
                </div>
            </section>

            {/* CTA Final */}
            <section className="w-full py-32 px-6 flex flex-col items-center text-center">
                <div className="max-w-4xl p-12 md:p-20 rounded-[4rem] bg-accent text-white relative overflow-hidden shadow-2xl shadow-accent/30">
                    <div className="absolute top-0 right-0 size-64 bg-white/10 blur-3xl rounded-full -translate-y-1/2 translate-x-1/2" />
                    <h2 className="text-4xl md:text-5xl font-black mb-8 leading-tight">Pronto para salvar seu tempo?</h2>
                    <p className="text-white/80 text-xl mb-12 max-w-lg mx-auto font-medium">
                        Otimize seu aprendizado e foque no que realmente importa.
                    </p>
                    <Link href="/register" className="bg-white text-accent px-12 py-6 rounded-[2rem] font-black text-xl hover:scale-105 transition-transform shadow-2xl inline-block">
                        Criar Minha Conta Grátis
                    </Link>
                </div>
            </section>
        </div>
    );
}

