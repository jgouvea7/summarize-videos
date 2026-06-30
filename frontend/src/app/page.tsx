"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  Loader2,
  Video,
  Clock,
  Zap,
  Wand2,
  Target,
  Sparkles,
  TrendingUp,
  Info,
  Flame,
  Calendar,
  CheckCircle2,
  Trophy,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { VideoService } from "@/config/api";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { LandingPage } from "@/shared/components/landing/LandingPage";
import { Button } from "@/shared/components/ui";

const getDayName = (index: number) => {
  const days = ['SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SAB', 'DOM'];
  const mappedIndex = (index + 6) % 7;
  return days[mappedIndex];
};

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
  const displayFirstName =
    user?.first_name ||
    user?.full_name?.split(" ")[0] ||
    "USUARIO";

  useEffect(() => {
    if (isAuthenticated) {
      setStatsLoading(true);
      Promise.all([
        VideoService.stats(),
        VideoService.list(),
        VideoService.listStudies(),
      ])
        .then(([statsData]) => {
          setStats(statsData);
        })
        .catch(err => console.error("Failed to fetch dashboard context:", err))
        .finally(() => setStatsLoading(false));
    }
  }, [isAuthenticated]);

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
      setError("ERRO AO PROCESSAR O VIDEO. VERIFIQUE O LINK.");
    } finally {
      setIsLoading(false);
    }
  };

  if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-[70vh]">
        <Loader2 className="size-10 animate-spin text-[#1a1a2e]" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <LandingPage />;
  }

  const streak = stats ? calculateStreak(stats.activity) : 0;

  return (
    <div className="flex flex-col gap-10 w-full max-w-5xl mx-auto py-4">
      {/* Hero Input - COMMAND LINE */}
      <section className="text-center space-y-6 pt-10">
        <div className="space-y-2">
          <p className="font-['VT323'] text-xl text-[#888888]">&gt; CONECTADO: {displayFirstName}</p>
          <h1 className="font-['Press_Start_2P'] text-xl md:text-2xl text-[#1a1a2e] tracking-normal">SELECIONE A PROXIMA MISSAO</h1>
          <p className="font-['VT323'] text-xl text-[#888888]">
            INSIRA O URL DO CONTEUDO
          </p>
        </div>

        <form onSubmit={handleSummarize} className="max-w-2xl mx-auto">
          <div className="flex items-center bg-white border-3 border-[#1a1a2e] shadow-[3px_3px_0_#1a1a2e] overflow-hidden">
            <div className="pl-5 pr-3 text-[#888888]">
              <Search size={20} strokeWidth={2.5} />
            </div>
            <input
              type="text"
              required
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              className="flex-1 h-14 bg-transparent focus:outline-none font-['VT323'] text-xl text-[#1a1a2e] placeholder:text-[#cccccc]"
              placeholder="youtube.com/watch?v=..."
            />
            <div className="pr-2">
              <Button
                type="submit"
                disabled={isLoading || !url}
                variant="primary"
                icon={isLoading ? undefined : Wand2}
              >
                {isLoading ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : (
                  <>
                    <Zap size={16} strokeWidth={2.5} />
                    PROCESSAR
                  </>
                )}
              </Button>
            </div>
          </div>
        </form>
      </section>

      {/* Stats Row - SCORE DISPLAY */}
      <section>
        {statsLoading ? (
          <div className="flex justify-center">
            <Loader2 className="size-6 animate-spin text-[#888888]" />
          </div>
        ) : (
          <div className="flex flex-wrap gap-3 justify-center">
            <div className="pixel-stat">
              <Video size={14} className="text-[#0055ff]" strokeWidth={2.5} />
              <span className="font-['Press_Start_2P'] text-[8px] text-[#1a1a2e]">{stats?.total_videos ?? 0}</span>
              <span className="font-['Press_Start_2P'] text-[6px] text-[#888888]">CONTEUDOS</span>
            </div>
            <div className="pixel-stat">
              <Clock size={14} className="text-[#ffcc00]" strokeWidth={2.5} />
              <span className="font-['Press_Start_2P'] text-[8px] text-[#1a1a2e]">
                {Math.floor((stats?.total_time_saved || 0) / 3600) > 0 && `${Math.floor((stats?.total_time_saved || 0) / 3600)}h `}
                {Math.floor(((stats?.total_time_saved || 0) % 3600) / 60)}m
              </span>
              <span className="font-['Press_Start_2P'] text-[6px] text-[#888888]">POUPADO</span>
            </div>
            <div className="pixel-stat">
              <Target size={14} className="text-[#0066ff]" strokeWidth={2.5} />
              <span className="font-['Press_Start_2P'] text-[8px] text-[#1a1a2e]">{stats?.current_week_total ?? 0}</span>
              <span className="font-['Press_Start_2P'] text-[6px] text-[#888888]">MISSOES</span>
            </div>
            <div className="pixel-stat">
              <Trophy size={14} className="text-[#0055ff]" strokeWidth={2.5} />
              <span className="font-['Press_Start_2P'] text-[8px] text-[#1a1a2e]">{stats?.level ?? 1}</span>
              <span className="font-['Press_Start_2P'] text-[6px] text-[#888888]">NIVEL</span>
            </div>
            <div className="pixel-stat">
              <Flame size={14} className="text-[#0055ff]" strokeWidth={2.5} />
              <span className="font-['Press_Start_2P'] text-[8px] text-[#1a1a2e]">{streak}</span>
              <span className="font-['Press_Start_2P'] text-[6px] text-[#888888]">STREAK</span>
            </div>
          </div>
        )}
      </section>

      {/* Activity Card */}
      <section>
        <div className="bg-white border-3 border-[#1a1a2e] shadow-[4px_4px_0_#1a1a2e] p-8">
          <div className="flex items-center justify-between mb-6">
            <div>
              <div className="flex items-center gap-2 text-[#1a1a2e] mb-1">
                <Calendar size={16} strokeWidth={2.5} className="text-[#0055ff]" />
                <h3 className="font-['Press_Start_2P'] text-[9px] text-[#1a1a2e] tracking-normal">HISTORICO</h3>
              </div>
              <p className="font-['Press_Start_2P'] text-[6px] text-[#888888]">ULTIMOS 7 DIAS</p>
            </div>
            <div className="flex items-center gap-1.5 px-3 py-1 bg-[#ffcc00] border-2 border-[#1a1a2e]">
              <Flame size={10} className="text-[#1a1a2e]" strokeWidth={2.5} />
              <span className="font-['Press_Start_2P'] text-[6px] text-[#1a1a2e]">{streak} DIAS</span>
            </div>
          </div>

          {statsLoading ? (
            <div className="flex items-center justify-center min-h-[140px]">
              <Loader2 className="size-8 animate-spin text-[#888888]" />
            </div>
          ) : (
            <div className="space-y-8">
              {/* Heatmap Grid */}
              <div className="grid grid-cols-7 gap-2">
                {stats?.activity.slice(-7).map((point, i) => {
                  const date = new Date(point.date + 'T12:00:00');
                  const dayName = getDayName(date.getDay());
                  const isToday = i === 6;

                  return (
                    <div key={i} className="flex flex-col items-center gap-1.5">
                      <div
                        className={cn(
                          "size-full aspect-square border-2 border-[#1a1a2e] transition-all",
                          point.count === 0 && "bg-[#e8f4f8]",
                          point.count === 1 && "bg-[#ffcc00]",
                          point.count >= 2 && "bg-[#0055ff]",
                          isToday && "ring-2 ring-[#1a1a2e] ring-offset-2"
                        )}
                      />
                      <span className={cn(
                        "font-['Press_Start_2P'] text-[5px] tracking-normal",
                        isToday ? "text-[#0055ff]" : "text-[#888888]"
                      )}>
                        {dayName}
                      </span>
                    </div>
                  );
                })}
              </div>

              {/* Summary Stats */}
              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 bg-[#e8f4f8] border-2 border-[#1a1a2e] flex flex-col gap-1">
                  <div className="flex items-center gap-1.5 text-[#888888]">
                    <CheckCircle2 size={10} strokeWidth={2.5} />
                    <span className="font-['Press_Start_2P'] text-[6px]">DIAS ATIVOS</span>
                  </div>
                  <p className="font-['Press_Start_2P'] text-lg text-[#1a1a2e] leading-tight">
                    {stats?.activity.filter(p => p.count > 0).length} <span className="font-['Press_Start_2P'] text-[8px] text-[#888888]">/ 7</span>
                  </p>
                </div>
                <div className="p-4 bg-[#e8f4f8] border-2 border-[#1a1a2e] flex flex-col gap-1">
                  <div className="flex items-center gap-1.5 text-[#888888]">
                    <TrendingUp size={10} strokeWidth={2.5} />
                    <span className="font-['Press_Start_2P'] text-[6px]">RESUMOS</span>
                  </div>
                  <p className="font-['Press_Start_2P'] text-lg text-[#1a1a2e] leading-tight">
                    {stats?.current_week_total ?? 0}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* EXP Bar */}
          <div className="mt-6 pt-6 border-t-2 border-[#1a1a2e] space-y-4">
            <div className="flex items-center justify-between">
              <span className="font-['Press_Start_2P'] text-[6px] text-[#888888]">LV.{stats?.level ?? 1} — EXP</span>
              <span className="font-['Press_Start_2P'] text-[8px] text-[#1a1a2e]">
                {(stats?.xp ?? 0) - ((stats?.level ?? 1) - 1) * 100} <span className="text-[#888888]">/</span> {stats?.xp_to_next ?? 100}
              </span>
            </div>
            <div className="pixel-progress">
              <div
                className="pixel-progress-fill"
                style={{ width: `${Math.min(((stats?.xp ?? 0) - ((stats?.level ?? 1) - 1) * 100) / (stats?.xp_to_next ?? 100) * 100, 100)}%` }}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Expert Tips - QUESTS */}
      <section className="space-y-6">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 px-3 py-1 bg-[#ffcc00] border-2 border-[#1a1a2e]">
            <Sparkles size={10} className="text-[#1a1a2e]" strokeWidth={2.5} />
            <span className="font-['Press_Start_2P'] text-[6px] text-[#1a1a2e]">MISSOES DIARIAS</span>
          </div>
          <div className="h-1 flex-1 bg-[#1a1a2e]" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            { id: "01", title: "FOCO NA DENSIDADE", desc: "Comece pelo resumo estruturado e use o video completo apenas para validar nuancias." },
            { id: "02", title: "ACAO IMEDIATA", desc: "Ao final de cada resumo, registre uma acao pratica. Conhecimento sem aplicacao eh esquecido." },
            { id: "03", title: "CICLOS DE REVISAO", desc: "Sessoes de 10 min com flashcards geram retencao 3x superior." }
          ].map((tip) => (
            <div
              key={tip.id}
              className="p-6 bg-white border-3 border-[#1a1a2e] shadow-[4px_4px_0_#1a1a2e] hover:shadow-[6px_6px_0_#1a1a2e] hover:translate-x-[-1px] hover:translate-y-[-1px] transition-all group relative"
            >
              <div className="flex items-start gap-4">
                <div className="size-10 bg-[#e8f4f8] border-2 border-[#1a1a2e] flex items-center justify-center text-[#0055ff] font-['Press_Start_2P'] text-[10px] shrink-0">
                  {tip.id}
                </div>
                <div className="space-y-1.5 flex-1">
                  <h4 className="font-['Press_Start_2P'] text-[8px] text-[#1a1a2e] tracking-normal">{tip.title}</h4>
                  <p className="font-['VT323'] text-lg text-[#888888] leading-tight">{tip.desc}</p>
                </div>
              </div>
              <div className="absolute top-5 right-5 size-5 border-2 border-[#888888] flex items-center justify-center transition-all group-hover:bg-[#00cc44] group-hover:border-[#1a1a2e]">
                <CheckCircle2 size={12} className="text-white opacity-0 group-hover:opacity-100 transition-opacity" strokeWidth={3} />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Error */}
      {error && (
        <div className="p-4 bg-[#ff0044] border-2 border-[#1a1a2e] text-white font-['Press_Start_2P'] text-[7px] flex items-center gap-3">
          <Info size={14} strokeWidth={2.5} />
          {error}
        </div>
      )}
    </div>
  );
}