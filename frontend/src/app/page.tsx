"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  Search,
  Loader2,
  ArrowRight,
  Video,
  Clock,
  Zap,
  Target,
  Sparkles,
  TrendingUp,
  Info,
  GraduationCap,
  RefreshCw,
  Plus,
  Flame,
  Calendar,
  CheckCircle2
} from "lucide-react";
import { cn } from "@/lib/utils";
import { VideoService } from "@/config/api";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { LandingPage } from "@/shared/components/landing/LandingPage";
import { Button } from "@/shared/components/ui";

const getDayName = (index: number) => {
  const days = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];
  const mappedIndex = (index + 6) % 7;
  return days[mappedIndex];
};

// Helper for streak calculation
const calculateStreak = (activity: { count: number }[]) => {
  let streak = 0;
  for (let i = activity.length - 1; i >= 0; i--) {
    if (activity[i].count > 0) {
      streak++;
    } else if (i < activity.length - 1) {
      break;
    }
  }
  return streak;
};

export default function Home() {
  const router = useRouter();
  const [url, setUrl] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { isAuthenticated, loading: authLoading, user } = useAuth();
  const [stats, setStats] = useState<import("@/config/api").UserStats | null>(null);
  const [statsLoading, setStatsLoading] = useState(true);
  const [assistantCard, setAssistantCard] = useState<{
    icon: "study" | "progress" | "create";
    title: string;
    subtitle: string;
    cta: string;
    action: () => void;
  }>({
    icon: "create",
    title: "Criar Novo Resumo",
    subtitle: "Transforme um vídeo em insights",
    cta: "Começar agora",
    action: () => undefined,
  });
  const displayFirstName =
    user?.first_name ||
    user?.full_name?.split(" ")[0] ||
    "Usuário";

  useEffect(() => {
    if (isAuthenticated) {
      setStatsLoading(true);
      Promise.all([
        VideoService.stats(),
        VideoService.list(),
        VideoService.listStudies(),
      ])
        .then(([statsData, videosData, studiesData]) => {
          setStats(statsData);

          const processingVideo = videosData.videos.find((v) => v.status === "processing");
          const totalPendingCards = studiesData.studies.reduce((acc, s) => acc + s.pending_cards, 0);
          const hasCompletedStudy = studiesData.studies.some((s) => s.completed);

          if (totalPendingCards > 0) {
            setAssistantCard({
              icon: "study",
              title: "Continuar Estudo",
              subtitle: `${totalPendingCards} cards pendentes`,
              cta: "Retomar agora",
              action: () => router.push("/study"),
            });
            return;
          }

          if (hasCompletedStudy) {
            setAssistantCard({
              icon: "study",
              title: "Reforçar Memória",
              subtitle: "Sessão concluída. Continue revisando.",
              cta: "Reiniciar Sessão",
              action: () => router.push("/study"),
            });
            return;
          }

          if (processingVideo) {
            VideoService.status(processingVideo.id)
              .then((statusData) => {
                setAssistantCard({
                  icon: "progress",
                  title: "Acompanhar Progresso",
                  subtitle: `${statusData.message || "Processando"} ${statusData.progress}%`,
                  cta: "Ver andamento",
                  action: () => router.push("/resume"),
                });
              })
              .catch(() => {
                setAssistantCard({
                  icon: "progress",
                  title: "Acompanhar Progresso",
                  subtitle: "Processamento em andamento",
                  cta: "Ver andamento",
                  action: () => router.push("/resume"),
                });
              });
            return;
          }

          setAssistantCard({
            icon: "create",
            title: "Criar Novo Resumo",
            subtitle: "Transforme um vídeo em insights",
            cta: "Começar agora",
            action: () => router.push("/"),
          });
        })
        .catch(err => console.error("Failed to fetch dashboard context:", err))
        .finally(() => setStatsLoading(false));
    }
  }, [isAuthenticated, router]);

  const handleSummarize = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url || isLoading) return;

    setIsLoading(true);
    setError(null);
    try {
      await VideoService.summarize(url);
      router.push("/resume");
    } catch (err: unknown) {
      const error = err as { response?: { data?: { detail?: string } } };
      console.error("Failed to summarize:", error);
      setError("Erro ao processar o vídeo. Verifique o link e tente novamente.");
    } finally {
      setIsLoading(false);
    }
  };

  if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-[70vh]">
        <Loader2 className="size-10 animate-spin text-slate-200" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <LandingPage />;
  }

  return (
    <div className="flex flex-col gap-10 w-full max-w-5xl mx-auto py-4">
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-slate-100">
        <div className="space-y-1">
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">
            Olá, {displayFirstName}
          </h1>
          <p className="text-sm text-slate-500">Seu hub de inteligência visual está pronto.</p>
        </div>
        <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-[#2f2a84] text-[#f3f1ff] shadow-lg shadow-[#2f2a84]/10">
          <Sparkles size={12} className="fill-[#f3f1ff]" />
          <span className="text-[10px] font-bold uppercase tracking-widest">Motor Pro Ativo</span>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 grid grid-cols-1 md:grid-cols-2 gap-4">
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            className="p-6 rounded-3xl bg-white border border-slate-100 shadow-sm flex flex-col justify-between group transition-all duration-300 hover:border-slate-200 hover:shadow-md"
          >
            <div className="flex items-center justify-between mb-8">
              <div className="size-12 rounded-2xl bg-slate-50 flex items-center justify-center text-slate-900 border border-slate-100">
                <Video size={24} strokeWidth={1.5} />
              </div>
              <div className="text-[10px] font-bold uppercase tracking-widest px-2.5 py-1 bg-slate-100 rounded-lg text-slate-500">Analytics</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-slate-900 tracking-tight">
                {statsLoading ? <Loader2 className="size-6 animate-spin text-slate-100" /> : stats?.total_videos || 0}
              </div>
              <p className="text-[11px] font-bold text-slate-400 mt-1 uppercase tracking-widest">Vídeos processados</p>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="p-6 rounded-3xl bg-white border border-slate-100 shadow-sm flex flex-col justify-between group transition-all duration-300 hover:border-slate-200 hover:shadow-md"
          >
            <div className="flex items-center justify-between mb-8">
              <div className="size-12 rounded-2xl bg-amber-50 flex items-center justify-center text-amber-600 border border-amber-100">
                <Clock size={24} strokeWidth={1.5} />
              </div>
              <div className="text-[10px] font-bold uppercase tracking-widest px-2.5 py-1 bg-amber-50 rounded-lg text-amber-600">Eficiência</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-slate-900 tracking-tight">
                {statsLoading ? (
                  <Loader2 className="size-6 animate-spin text-slate-100" />
                ) : (
                  <>
                    {Math.floor((stats?.total_time_saved || 0) / 3600) > 0 && `${Math.floor((stats?.total_time_saved || 0) / 3600)}h `}
                    {Math.floor(((stats?.total_time_saved || 0) % 3600) / 60)}m
                  </>
                )}
              </div>
              <p className="text-[11px] font-bold text-slate-400 mt-1 uppercase tracking-widest">Tempo economizado</p>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="p-6 rounded-3xl bg-white border border-slate-100 shadow-sm flex flex-col justify-between group transition-all duration-300 hover:border-slate-200 hover:shadow-md"
          >
            <div className="flex items-center justify-between mb-8">
              <div className="size-12 rounded-2xl bg-slate-50 flex items-center justify-center text-slate-900 border border-slate-100">
                <Target size={24} strokeWidth={1.5} />
              </div>
              <div className="text-[10px] font-bold uppercase tracking-widest px-2.5 py-1 bg-slate-50 rounded-lg text-slate-500">Histórico</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-slate-900 tracking-tight">
                {statsLoading ? (
                  <Loader2 className="size-6 animate-spin text-slate-100" />
                ) : (
                  <>
                    {Math.floor((stats?.total_duration || 0) / 3600) > 0 && `${Math.floor((stats?.total_duration || 0) / 3600)}h `}
                    {Math.floor(((stats?.total_duration || 0) % 3600) / 60)}m
                  </>
                )}
              </div>
              <p className="text-[11px] font-bold text-slate-400 mt-1 uppercase tracking-widest">Conteúdo analisado</p>
            </div>
          </motion.div>

          <motion.button
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            onClick={assistantCard.action}
            className="text-left p-6 rounded-3xl bg-brand-gradient text-[#f3f1ff] flex flex-col justify-between relative overflow-hidden group shadow-xl shadow-[#2f2a84]/10 hover:shadow-2xl hover:shadow-[#2f2a84]/15 hover:scale-[1.01] transition-all"
          >
            <div className="relative z-10 space-y-4">
              <div className="size-12 rounded-2xl bg-white/10 backdrop-blur-md flex items-center justify-center border border-white/20">
                {assistantCard.icon === "study" && <GraduationCap size={24} strokeWidth={1.5} />}
                {assistantCard.icon === "progress" && <RefreshCw size={24} strokeWidth={1.5} />}
                {assistantCard.icon === "create" && <Zap size={24} strokeWidth={1.5} />}
              </div>
              <div className="space-y-1">
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] opacity-50 text-[#d6d3ff]">Quick Action</p>
                <h3 className="text-xl font-bold tracking-tight text-[#f3f1ff]">{assistantCard.title}</h3>
                <p className="text-sm font-medium opacity-60 text-[#d6d3ff]">{assistantCard.subtitle}</p>
              </div>
              <div className="inline-flex text-[11px] font-bold uppercase tracking-widest bg-white text-[#2f2a84] rounded-xl px-4 py-2 mt-2 shadow-sm group-hover:bg-[#f3f1ff] transition-colors">
                {assistantCard.cta}
              </div>
            </div>
            <div className="absolute -bottom-10 -right-10 size-40 bg-white/10 blur-[40px] rounded-full group-hover:scale-150 transition-all duration-1000" />
          </motion.button>
        </div>

        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          className="lg:col-span-4 p-8 rounded-[2rem] bg-white border border-slate-100 shadow-sm overflow-hidden relative group"
        >
          <div className="relative z-10 flex flex-col h-full">
            <div className="mb-8 flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2 text-slate-900 mb-1">
                  <Calendar size={18} strokeWidth={2} className="text-[#2f2a84]" />
                  <h3 className="font-bold tracking-tight">Atividade Semanal</h3>
                </div>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Últimos 7 dias</p>
              </div>
              <div className="flex items-center gap-1.5 px-3 py-1 bg-amber-50 rounded-full border border-amber-100">
                <Flame size={12} className="text-amber-600 fill-amber-600" />
                <span className="text-[10px] font-bold text-amber-700 uppercase tracking-widest">
                  {stats ? calculateStreak(stats.activity) : 0} dias
                </span>
              </div>
            </div>

            <div className="flex-1 min-h-[140px]">
              {statsLoading ? (
                <div className="h-full flex items-center justify-center">
                  <Loader2 className="size-8 animate-spin text-slate-50" />
                </div>
              ) : (
                <div className="space-y-8">
                  {/* Heatmap Grid */}
                  <div className="grid grid-cols-7 gap-2.5">
                    {stats?.activity.slice(-7).map((point, i) => {
                      // Usar T12:00:00 para evitar que o parsing local retroceda o dia (UTC midnight problem)
                      const date = new Date(point.date + 'T12:00:00');
                      const dayName = getDayName(date.getDay());
                      const isToday = i === 6; // Assiming last is today

                      return (
                        <div key={i} className="flex flex-col items-center gap-2">
                          <div
                            className={cn(
                              "size-full aspect-square rounded-lg border transition-all duration-500",
                              point.count === 0 && "bg-slate-50 border-slate-100",
                              point.count === 1 && "bg-[#d6d3ff] border-[#b4b0ff] shadow-sm",
                              point.count >= 2 && "bg-[#2f2a84] border-[#1c1a48] shadow-md shadow-[#2f2a84]/10",
                              isToday && "ring-2 ring-slate-200 ring-offset-2"
                            )}
                          />
                          <span className={cn(
                            "text-[10px] font-bold uppercase tracking-tight",
                            isToday ? "text-[#2f2a84]" : "text-slate-400"
                          )}>
                            {dayName}
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  {/* Summary Stats */}
                  <div className="grid grid-cols-2 gap-4">
                    <div className="p-4 rounded-2xl bg-slate-50/50 border border-slate-100 flex flex-col gap-1">
                      <div className="flex items-center gap-1.5 text-slate-500">
                        <CheckCircle2 size={12} />
                        <span className="text-[9px] font-bold uppercase tracking-widest">Dias Ativos</span>
                      </div>
                      <p className="text-xl font-black text-slate-900 leading-tight">
                        {stats?.activity.filter(p => p.count > 0).length} <span className="text-xs font-bold text-slate-400">/ 7</span>
                      </p>
                    </div>
                    <div className="p-4 rounded-2xl bg-slate-50/50 border border-slate-100 flex flex-col gap-1">
                      <div className="flex items-center gap-1.5 text-slate-500">
                        <TrendingUp size={12} />
                        <span className="text-[9px] font-bold uppercase tracking-widest">Resumos</span>
                      </div>
                      <p className="text-xl font-black text-slate-900 leading-tight">
                        {stats?.current_week_total ?? 0}
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="mt-8 pt-8 border-t border-slate-50 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Meta de Estudo</span>
                <span className="text-[11px] font-bold text-slate-900">
                  {stats?.current_week_total ?? 0} <span className="text-slate-200">de</span> {stats?.weekly_goal ?? 12}
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-slate-50 overflow-hidden border border-slate-100 p-[2px]">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${Math.min(stats?.weekly_progress_pct ?? 0, 100)}%` }}
                  transition={{ duration: 1, ease: "easeOut" }}
                  className="h-full rounded-full bg-brand-gradient shadow-sm"
                />
              </div>
            </div>
          </div>
        </motion.div>
      </div>

      <section className="relative mt-4">
        <div className="p-8 md:p-12 rounded-[2.5rem] bg-brand-gradient text-[#f3f1ff] shadow-2xl shadow-[#1c1a48]/20 relative overflow-hidden border border-[#2f2a84]/50">
          <div className="absolute top-0 right-0 size-80 bg-white/5 blur-[80px] rounded-full -mr-40 -mt-40" />

          <div className="max-w-xl mx-auto space-y-8 relative z-10 text-center">
            <div className="space-y-2">
              <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-[#f3f1ff]">O que vamos resumir agora?</h2>
              <p className="text-sm font-medium text-[#d6d3ff]">Cole o link do YouTube para extrair o conhecimento.</p>
            </div>

            <form onSubmit={handleSummarize} className="relative group">
              <div className="absolute inset-y-0 left-0 pl-6 flex items-center pointer-events-none text-slate-500 group-focus-within:text-white transition-colors">
                <Search size={20} strokeWidth={1.5} />
              </div>
              <input
                type="text"
                required
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                className="w-full h-16 bg-white/10 border border-white/10 rounded-2xl py-3 pl-16 pr-44 focus:outline-none focus:ring-4 focus:ring-white/5 focus:border-white/20 focus:bg-white/15 transition-all text-sm font-medium text-white placeholder:text-slate-500"
                placeholder="youtube.com/watch?v=..."
              />
              <div className="absolute right-2 top-2">
                <Button
                  type="submit"
                  disabled={isLoading}
                  className="h-12 bg-white text-[#2f2a84] hover:bg-[#f3f1ff] shadow-sm"
                >
                  {isLoading ? (
                    <Loader2 size={16} className="animate-spin" />
                  ) : (
                    <>
                      Analisar <ArrowRight size={16} className="ml-2" />
                    </>
                  )}
                </Button>
              </div>
            </form>
          </div>
        </div>
      </section>

      {error && (
        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          className="p-4 bg-rose-50 border border-rose-100 text-rose-600 text-sm font-bold rounded-2xl flex items-center gap-3"
        >
          <Info size={16} />
          {error}
        </motion.div>
      )}

      <section className="space-y-8 pt-6">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-amber-50 text-amber-600 border border-amber-100">
            <Sparkles size={12} className="fill-amber-600" />
            <span className="text-[10px] font-bold uppercase tracking-widest">Dicas de Especialista</span>
          </div>
          <div className="h-[1px] flex-1 bg-slate-100" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            { id: "01", title: "Foco na Densidade", desc: "Comece pelo resumo estruturado e use o vídeo completo apenas para validar nuances críticas de cada tópico." },
            { id: "02", title: "Ação Imediata", desc: "Ao final de cada resumo, registre uma ação prática. Conhecimento sem aplicação é esquecido em 48 horas." },
            { id: "03", title: "Ciclos de Revisão", desc: "Sessões de 10 minutos com flashcards geram retenção 3x superior a revisões longas e passivas." }
          ].map((tip) => (
            <div key={tip.id} className="p-8 rounded-[2rem] bg-white border border-slate-100 shadow-sm transition-all hover:bg-slate-50/50 group">
              <div className="space-y-6">
                <div className="text-[11px] font-bold text-slate-400 group-hover:text-slate-900 transition-colors uppercase tracking-[0.3em]">{tip.id}</div>
                <div className="space-y-2">
                  <h4 className="font-bold text-slate-900 tracking-tight">{tip.title}</h4>
                  <p className="text-[13px] font-medium text-slate-500 leading-relaxed">{tip.desc}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
