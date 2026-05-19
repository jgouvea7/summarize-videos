import { motion } from "framer-motion";
import { ArrowRight, Video, Clock, Zap, Globe, Sparkles, Layout, Shield, Search, TrendingUp } from "lucide-react";
import { Pricing } from "@/shared/components/landing/Pricing";
import { FAQ } from "@/shared/components/landing/FAQ";
import Link from "next/link";
import { Button } from "@/shared/components/ui";

export function LandingPage() {
    return (
        <div className="flex flex-col items-center w-full bg-slate-50/30 selection:bg-slate-900 selection:text-white">
            {/* Nav */}
            <nav className="w-full max-w-7xl px-6 py-8 flex justify-between items-center z-50">
                <div className="flex items-center gap-2.5">
                    <div className="size-9 bg-[#2f2a84] rounded-xl flex items-center justify-center shadow-lg shadow-[#2f2a84]/10">
                        <Video size={20} className="text-white" strokeWidth={1.5} />
                    </div>
                    <span className="text-xl font-bold tracking-tight text-slate-900 italic">Summarize.</span>
                </div>
                <div className="hidden md:flex items-center gap-10">
                    <div className="flex items-center gap-8 text-[13px] font-bold uppercase tracking-widest text-slate-400">
                        <a href="#features" className="hover:text-slate-900 transition-colors">Funcionalidades</a>
                        <a href="#how-it-works" className="hover:text-slate-900 transition-colors">Como Funciona</a>
                        <a href="#pricing" className="hover:text-slate-900 transition-colors">Preços</a>
                    </div>
                    <div className="flex items-center gap-4">
                        <Link href="/login" className="text-[13px] font-bold uppercase tracking-widest text-slate-900 hover:opacity-70 transition-opacity px-4">
                            Entrar
                        </Link>
                        <Button
                            onClick={() => window.location.href = "/register"}
                            className="rounded-xl px-8 shadow-xl shadow-slate-900/10"
                        >
                            Começar Agora
                        </Button>
                    </div>
                </div>
            </nav>

            {/* Hero Section */}
            <section className="w-full pt-16 pb-24 md:pt-28 md:pb-40 flex flex-col items-center text-center px-6 relative overflow-hidden">
                <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-[600px] -z-10 bg-[radial-gradient(circle_at_center,#2f2a84_0%,transparent_70%)] opacity-10" />

                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }}
                    className="max-w-4xl"
                >
                    <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white text-slate-900 text-[10px] font-bold uppercase tracking-[0.2em] mb-10 border border-slate-200 shadow-sm">
                        <Sparkles size={12} className="text-amber-500 fill-amber-500" />
                        <span>Inteligência para o seu estudo</span>
                    </div>

                    <h1 className="text-5xl md:text-[80px] font-bold tracking-[-0.04em] mb-10 leading-[1] text-slate-900">
                        Aprenda em minutos o que{" "}
                        <span className="text-brand-900">
                            levaria horas de vídeo.
                        </span>
                    </h1>

                    <p className="text-lg md:text-xl text-slate-500 mb-14 max-w-2xl mx-auto leading-relaxed font-medium">
                        Transforme qualquer vídeo do YouTube em material de estudo de alto nível:
                        resumos técnicos, insights-chave e flashcards automáticos.
                    </p>

                    <div className="flex flex-col sm:flex-row gap-5 justify-center items-center">
                        <Button
                            onClick={() => window.location.href = "/register"}
                            size="lg"
                            className="w-full sm:w-auto px-12 h-16 rounded-2xl text-[13px] uppercase tracking-widest"
                        >
                            Criar Meu Plano de Estudo <ArrowRight size={18} className="ml-2" />
                        </Button>
                        <Button
                            variant="outline"
                            onClick={() => window.location.href = "/login"}
                            size="lg"
                            className="w-full sm:w-auto px-12 h-16 rounded-2xl text-[13px] uppercase tracking-widest shadow-sm"
                        >
                            Já tenho conta
                        </Button>
                    </div>

                    <div className="mt-28 relative w-full aspect-[16/9.5] rounded-[2.5rem] border border-slate-200 bg-white shadow-[0_40px_100px_-20px_rgba(0,0,0,0.08)] overflow-hidden p-1.5 grayscale-[0.2] hover:grayscale-0 transition-all duration-700">
                        <div className="h-full w-full rounded-[2.2rem] bg-slate-50 border border-slate-100 flex flex-col overflow-hidden">
                            <div className="h-12 border-b border-slate-100 flex items-center px-8 gap-2 bg-white">
                                <div className="size-2.5 rounded-full bg-slate-200" />
                                <div className="size-2.5 rounded-full bg-slate-200" />
                                <div className="size-2.5 rounded-full bg-slate-200" />
                            </div>
                            <div className="flex-1 flex items-center justify-center p-12 bg-gradient-to-br from-white to-slate-50">
                                <div className="w-full max-w-xl p-10 rounded-[2rem] bg-white border border-slate-100 shadow-[0_20px_50px_rgba(0,0,0,0.04)] relative overflow-hidden">
                                    <div className="h-14 w-full bg-slate-50 rounded-xl border border-slate-200 flex items-center px-5 gap-3 text-sm text-slate-400 font-medium">
                                        <Search size={18} strokeWidth={1.5} />
                                        youtube.com/watch?v=...
                                    </div>
                                    <div className="mt-10 flex gap-4">
                                        <div className="h-12 flex-1 bg-[#2f2a84] rounded-xl shadow-lg ring-4 ring-[#2f2a84]/5" />
                                        <div className="size-12 bg-slate-100 rounded-xl border border-slate-200" />
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </motion.div>
            </section>

            {/* Value Props */}
            <section className="w-full py-20 border-y border-slate-100 bg-white">
                <div className="max-w-6xl mx-auto px-6 grid grid-cols-2 lg:grid-cols-4 gap-12 text-center">
                    {[
                        { label: "Velocidade", value: "Minutos", sub: "Insights entregues rápido" },
                        { label: "Scope", value: "Universal", sub: "Qualquer link do YouTube" },
                        { label: "Precisão", value: "Clareza", sub: "Notas e pontos práticos" },
                        { label: "Retenção", value: "Flashcards", sub: "Fixação via memória ativa" }
                    ].map((item, i) => (
                        <div key={i} className="space-y-1">
                            <div className="text-[10px] text-slate-400 font-bold uppercase tracking-[0.2em]">{item.label}</div>
                            <div className="text-3xl font-bold tracking-tight text-brand-900">{item.value}</div>
                            <div className="text-[11px] text-slate-500 font-medium">{item.sub}</div>
                        </div>
                    ))}
                </div>
            </section>

            {/* How it Works Section */}
            <section id="how-it-works" className="w-full py-32 px-6 max-w-6xl mx-auto">
                <div className="text-center mb-24 space-y-4">
                    <h2 className="text-4xl font-bold tracking-tight text-slate-900">Do link ao estudo em 3 passos</h2>
                    <p className="text-slate-500 font-medium max-w-lg mx-auto">Um fluxo pensado para alta performance cognitiva.</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                    {[
                        { step: "01", title: "Cole o link", desc: "Adicione a URL do conteúdo que você quer dominar." },
                        { step: "02", title: "Processamento IA", desc: "Nossa tecnologia isola o conhecimento e estrutura a explicação." },
                        { step: "03", title: "Retenção Total", desc: "Estude resumos técnicos e pratique com flashcards personalizados." }
                    ].map((step, i) => (
                        <div key={i} className="relative p-10 rounded-[2rem] bg-white border border-slate-100 hover:border-slate-300 transition-all group overflow-hidden shadow-sm">
                            <div className="text-8xl font-black text-slate-50 absolute -top-4 -right-4 select-none group-hover:text-slate-100 transition-colors pointer-events-none">{step.step}</div>
                            <h3 className="text-xl font-bold mb-4 text-brand-900 relative z-10">{step.title}</h3>
                            <p className="text-slate-500 leading-relaxed font-medium relative z-10">{step.desc}</p>
                        </div>
                    ))}
                </div>
            </section>

            {/* Features Section */}
            <section id="features" className="w-full py-32 px-6 bg-brand-gradient text-white rounded-[4rem] my-10 max-w-[calc(100%-2rem)] md:max-w-7xl mx-auto overflow-hidden relative border border-[#2f2a84]/50">
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(214,211,255,0.05),transparent_50%)]" />

                <div className="max-w-6xl mx-auto relative z-10">
                    <div className="mb-24 text-center md:text-left">
                        <h2 className="text-4xl md:text-5xl font-bold tracking-tight mb-6 text-[#f3f1ff]">Aprendizagem estruturada, <br />não apenas resumos.</h2>
                        <p className="text-[#d6d3ff] font-medium max-w-lg leading-relaxed">Ferramentas desenhadas para profissionais e estudantes que levam seu tempo a sério.</p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                        {[
                            {
                                icon: <Clock size={24} />,
                                title: "Eficiência Pura",
                                description: "Foque nos 20% do conteúdo que geram 80% do resultado prático."
                            },
                            {
                                icon: <Globe size={24} />,
                                title: "Suporte Universal",
                                description: "Compatível com aulas, vlogs técnicos, palestras e entrevistas densas."
                            },
                            {
                                icon: <Zap size={24} />,
                                title: "Velocidade Real",
                                description: "Processamento paralelo que entrega resultados em fração do tempo do vídeo."
                            },
                            {
                                icon: <Layout size={24} />,
                                title: "Formato Editorial",
                                description: "Conteúdo organizado como um artigo técnico, facilitando a leitura e busca."
                            },
                            {
                                icon: <Shield size={24} />,
                                title: "Privacidade Superior",
                                description: "Seus resumos e notas são sua propriedade intelectual, protegidos e acessíveis."
                            },
                            {
                                icon: <TrendingUp size={24} />,
                                title: "Track de Progresso",
                                description: "Acompanhe quanto tempo você salvou e o volume de conhecimento absorvido."
                            }
                        ].map((feature, i) => (
                            <div key={i} className="p-10 rounded-[2rem] bg-white/5 border border-white/10 hover:bg-white/10 hover:border-white/20 transition-all">
                                <div className="mb-8 p-3.5 bg-white/10 text-[#d6d3ff] rounded-2xl w-fit border border-white/10">{feature.icon}</div>
                                <h3 className="text-lg font-bold mb-3 text-[#f3f1ff]">{feature.title}</h3>
                                <p className="text-[#d6d3ff] text-sm leading-relaxed font-medium">{feature.description}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            <Pricing />

            <FAQ />

            <footer className="w-full py-20 px-6 border-t border-slate-100 bg-white">
                <div className="max-w-7xl mx-auto flex flex-col items-center justify-center gap-10">
                    <div className="flex items-center gap-2.5 grayscale opacity-50">
                        <div className="size-8 bg-[#2f2a84] rounded-lg flex items-center justify-center">
                            <Video size={16} className="text-white" />
                        </div>
                        <span className="text-lg font-bold tracking-tight italic">Summarize.</span>
                    </div>

                    <div className="flex flex-wrap items-center justify-center gap-x-12 gap-y-4">
                        <Link href="/terms" className="text-[11px] font-bold uppercase tracking-widest text-slate-400 hover:text-slate-900 transition-all">
                            Termos de Uso
                        </Link>
                        <Link href="/privacy" className="text-[11px] font-bold uppercase tracking-widest text-slate-400 hover:text-slate-900 transition-all">
                            Política de Privacidade
                        </Link>
                        <a href="mailto:contato@seudominio.com" className="text-[11px] font-bold uppercase tracking-widest text-slate-400 hover:text-slate-900 transition-all">
                            Contato
                        </a>
                    </div>

                    <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-slate-300">
                        &copy; {new Date().getFullYear()} Summarize. Todos os direitos reservados.
                    </p>
                </div>
            </footer>
        </div>
    );
}
