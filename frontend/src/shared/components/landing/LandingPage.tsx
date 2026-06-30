import { BookOpen, Zap, Trophy, Users, BadgeCheck, Wand2, Brain, Gamepad2, Share2, Shield, Sparkles, ScrollText, Crown, Rocket } from "lucide-react";
import Link from "next/link";
import { Button } from "@/shared/components/ui";

export function LandingPage() {
  return (
    <div className="flex flex-col items-center w-full bg-[#e8f4f8] selection:bg-[#0055ff] selection:text-white overflow-hidden pixel-grid-bg">
      <nav className="w-full max-w-7xl px-6 py-5 flex justify-between items-center z-50 relative">
        <div className="flex items-center gap-3">
            <div className="size-9 bg-[#0055ff] border-2 border-[#1a1a2e] flex items-center justify-center">
              <BookOpen size={18} className="text-white" strokeWidth={2.5} />
            </div>
            <span className="font-['Press_Start_2P'] text-[10px] tracking-normal text-[#1a1a2e]">
              GRIMOIRE<span className="text-[#0055ff]">*</span>
            </span>
        </div>
        <div className="hidden md:flex items-center gap-8">
          <div className="flex items-center gap-6">
            <a href="#features" className="font-['Press_Start_2P'] text-[8px] text-[#888888] hover:text-[#0055ff] transition-colors tracking-normal">POWER-UPS</a>
            <a href="#how-it-works" className="font-['Press_Start_2P'] text-[8px] text-[#888888] hover:text-[#0055ff] transition-colors tracking-normal">COMO JOGAR</a>
          </div>
          <div className="flex items-center gap-4">
            <Link href="/login" className="font-['Press_Start_2P'] text-[8px] text-[#1a1a2e] hover:text-[#0055ff] transition-colors px-4 tracking-normal">
              ENTRAR
            </Link>
            <Button onClick={() => window.location.href = "/register"} variant="primary" size="sm">
              COMECAR
            </Button>
          </div>
        </div>
      </nav>

      <section className="w-full pt-16 pb-24 md:pt-24 md:pb-40 flex flex-col items-center text-center px-6 relative overflow-hidden">
        <div className="absolute inset-0 -z-10">
          <div className="absolute top-10 left-[5%] size-2 bg-[#0055ff] animate-pixel-float" />
          <div className="absolute top-20 right-[10%] size-3 bg-[#0066ff] animate-pixel-float" style={{ animationDelay: "0.3s" }} />
          <div className="absolute bottom-40 left-[8%] size-2 bg-[#ffcc00] animate-pixel-float" style={{ animationDelay: "0.6s" }} />
          <div className="absolute bottom-60 right-[12%] size-2.5 bg-[#00cc44] animate-pixel-float" style={{ animationDelay: "0.9s" }} />
          <div className="absolute top-1/3 left-1/4 size-1.5 bg-[#0055ff] animate-pixel-float" style={{ animationDelay: "0.4s" }} />
          <div className="absolute top-2/3 right-1/3 size-1.5 bg-[#0066ff] animate-pixel-float" style={{ animationDelay: "0.7s" }} />
        </div>

        <div className="max-w-4xl relative">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-white border-2 border-[#1a1a2e] mb-10">
            <Rocket size={10} className="text-[#0055ff]" strokeWidth={2.5} />
            <span className="font-['Press_Start_2P'] text-[7px] text-[#1a1a2e] tracking-normal">
              SISTEMA IA DE APRENDIZAGEM
            </span>
            <Sparkles size={8} className="text-[#ffcc00]" strokeWidth={2.5} />
          </div>

          <h1 className="font-['Press_Start_2P'] text-3xl md:text-6xl mb-8 leading-[1.3] text-[#1a1a2e] tracking-normal">
            TRANSFORME
            <br />
            VIDEOS EM
            <br />
            <span className="text-[#0055ff]">PODER</span>
          </h1>

          <p className="font-['VT323'] text-2xl md:text-3xl text-[#888888] mb-12 max-w-2xl mx-auto leading-tight">
            Cole qualquer link do YouTube e receba resumos, flashcards e quizzes gerados por IA. Seu novo sistema de aprendizado.
          </p>

          <div className="flex flex-col sm:flex-row gap-5 justify-center items-center">
            <Button
              onClick={() => window.location.href = "/register"}
              size="xl"
              variant="primary"
              icon={Wand2}
            >
              PRESS START
            </Button>
            <Button
              variant="outline"
              onClick={() => window.location.href = "#how-it-works"}
              size="xl"
            >
              VER COMO JOGA
            </Button>
          </div>

          <div className="mt-24 relative w-full aspect-[16/9.5] bg-white border-3 border-[#1a1a2e] shadow-[6px_6px_0_#1a1a2e] overflow-hidden">
            <div className="h-full w-full border-2 border-[#1a1a2e] bg-[#e8f4f8] flex flex-col overflow-hidden">
              <div className="h-10 border-b-3 border-[#1a1a2e] flex items-center px-6 gap-2 bg-white">
                <div className="size-3 bg-[#0055ff]" />
                <div className="size-3 bg-[#ffcc00]" />
                <div className="size-3 bg-[#00cc44]" />
                <div className="ml-4 font-['VT323'] text-lg text-[#888888]">[GRIMOIRE] DASHBOARD</div>
              </div>
              <div className="flex-1 flex items-center justify-center p-8 md:p-12 bg-white">
                <div className="w-full max-w-xl p-8 bg-white border-3 border-[#1a1a2e] shadow-[4px_4px_0_#1a1a2e] relative overflow-hidden">
                  <div className="flex items-center gap-3 mb-8">
                    <div className="size-10 bg-[#0055ff] border-2 border-[#1a1a2e] flex items-center justify-center">
                      <Wand2 size={18} className="text-white" strokeWidth={2.5} />
                    </div>
                    <div className="text-left">
                      <div className="font-['Press_Start_2P'] text-[8px] text-[#1a1a2e]">RESUMO GERADO</div>
                      <div className="font-['Press_Start_2P'] text-[6px] text-[#888888]">IA &bull; CONCLUIDO</div>
                    </div>
                    <div className="ml-auto flex gap-1">
                      <div className="size-7 bg-[#e8f4f8] border-2 border-[#1a1a2e] flex items-center justify-center">
                        <Sparkles size={10} className="text-[#ffcc00]" />
                      </div>
                      <div className="size-7 bg-[#e8f4f8] border-2 border-[#1a1a2e] flex items-center justify-center">
                        <Share2 size={10} className="text-[#0066ff]" />
                      </div>
                    </div>
                  </div>
                  <div className="space-y-3">
                    <div className="h-3 w-full bg-[#e8f4f8] border border-[#1a1a2e]" />
                    <div className="h-3 w-4/5 bg-[#e8f4f8] border border-[#1a1a2e]" />
                    <div className="h-3 w-3/5 bg-[#e8f4f8] border border-[#1a1a2e]" />
                    <div className="h-3 w-full bg-[#e8f4f8] border border-[#1a1a2e]" />
                    <div className="h-3 w-2/3 bg-[#e8f4f8] border border-[#1a1a2e]" />
                  </div>
                  <div className="mt-6 flex gap-3">
                    <div className="px-5 py-2.5 bg-[#0055ff] border-2 border-[#1a1a2e] text-white font-['Press_Start_2P'] text-[7px] shadow-[2px_2px_0_#1a1a2e]">
                      GERAR FLASHCARDS
                    </div>
                    <div className="px-5 py-2.5 bg-white border-2 border-[#1a1a2e] text-[#1a1a2e] font-['Press_Start_2P'] text-[7px]">
                      CRIAR QUIZ
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="features" className="w-full py-24 px-6 max-w-7xl mx-auto">
        <div className="text-center mb-16 space-y-4">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-white border-2 border-[#1a1a2e]">
            <Zap size={10} className="text-[#0055ff]" strokeWidth={2.5} />
            <span className="font-['Press_Start_2P'] text-[7px] text-[#1a1a2e] tracking-normal">POWER-UPS</span>
          </div>
          <h2 className="font-['Press_Start_2P'] text-2xl md:text-3xl text-[#1a1a2e] tracking-normal">
            SEUS <span className="text-[#0055ff]">POWER-UPS</span>
          </h2>
          <p className="font-['VT323'] text-2xl text-[#888888] max-w-xl mx-auto">
            Cada ferramenta eh um upgrade no seu poder
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[
            { icon: Wand2, title: "RESUMO AUTO.", desc: "Transforme horas de video em minutos de leitura com resumos inteligentes.", color: "#0055ff" },
            { icon: Brain, title: "CARDS INTELIG.", desc: "Flashcards gerados automaticamente para revisao espacada.", color: "#0066ff" },
            { icon: Gamepad2, title: "QUIZ INTERATIVO", desc: "Teste seus conhecimentos com quizzes personalizados por video.", color: "#ffcc00" },
            { icon: Share2, title: "COMPARTILHAR", desc: "Compartilhe resumos e colecoes com amigos e colegas.", color: "#00cc44" },
            { icon: Zap, title: "VELOC. MAXIMA", desc: "Processamento em segundos. Resultado na hora que voce precisa.", color: "#0055ff" },
            { icon: Shield, title: "PRIVACIDADE", desc: "Seus dados e resumos sao protegidos com criptografia.", color: "#0066ff" },
          ].map((feature, i) => (
            <div
              key={i}
              className="p-8 bg-white border-3 border-[#1a1a2e] shadow-[4px_4px_0_#1a1a2e] hover:shadow-[6px_6px_0_#1a1a2e] hover:translate-x-[-1px] hover:translate-y-[-1px] transition-all relative overflow-hidden"
            >
              <div className="size-14 border-2 border-[#1a1a2e] flex items-center justify-center mb-6" style={{ backgroundColor: feature.color }}>
                <feature.icon size={24} strokeWidth={2} className="text-white" />
              </div>
              <h3 className="font-['Press_Start_2P'] text-[9px] mb-3 text-[#1a1a2e] tracking-normal">{feature.title}</h3>
              <p className="font-['VT323'] text-xl text-[#888888] leading-tight">{feature.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="how-it-works" className="relative w-full py-24 px-6 overflow-hidden">
        <div className="absolute inset-0 bg-white -z-10" />
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[600px] bg-[radial-gradient(circle_at_center,#0055ff_0%,transparent_70%)] opacity-[0.03] -z-10" />

        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16 space-y-4">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-[#e8f4f8] border-2 border-[#1a1a2e]">
              <Crown size={10} className="text-[#0066ff]" strokeWidth={2.5} />
              <span className="font-['Press_Start_2P'] text-[7px] text-[#1a1a2e] tracking-normal">MISSAO PRINCIPAL</span>
            </div>
            <h2 className="font-['Press_Start_2P'] text-2xl md:text-3xl text-[#1a1a2e] tracking-normal">
              SUA JORNADA EM <span className="text-[#0066ff]">3 PASSOS</span>
            </h2>
            <p className="font-['VT323'] text-2xl text-[#888888] max-w-lg mx-auto">
              Do link ao dominio do conteudo em minutos
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 relative">
            <div className="hidden md:block absolute top-12 left-[calc(16.66%+2rem)] right-[calc(16.66%+2rem)] h-1 bg-[#1a1a2e]" />

            {[
              { icon: Zap, title: "LINK", desc: "Adicione a URL do video do YouTube que voce quer estudar.", color: "#0055ff", step: "1" },
              { icon: Sparkles, title: "PROCESSADOR", desc: "Nossa inteligencia artificial analisa e estrutura o conteudo.", color: "#0066ff", step: "2" },
              { icon: ScrollText, title: "APRENDIZADO", desc: "Acesse resumos, flashcards e quizzes prontos para revisar.", color: "#00cc44", step: "3" },
            ].map((step, i) => (
              <div
                key={i}
                className="relative p-8 md:p-10 bg-white border-3 border-[#1a1a2e] shadow-[4px_4px_0_#1a1a2e] hover:shadow-[6px_6px_0_#1a1a2e] hover:translate-x-[-1px] hover:translate-y-[-1px] transition-all"
              >
                <div className="size-14 border-2 border-[#1a1a2e] flex items-center justify-center mb-6 mx-auto" style={{ backgroundColor: `${step.color}20` }}>
                  <step.icon size={24} strokeWidth={2} style={{ color: step.color }} />
                </div>
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 size-8 flex items-center justify-center text-white font-['Press_Start_2P'] text-[10px] border-2 border-[#1a1a2e]" style={{ backgroundColor: step.color }}>
                  {step.step}
                </div>
                <h3 className="font-['Press_Start_2P'] text-[9px] mb-3 text-[#1a1a2e] text-center mt-2 tracking-normal">{step.title}</h3>
                <p className="font-['VT323'] text-xl text-[#888888] text-center leading-tight">{step.desc}</p>
              </div>
            ))}
          </div>

          <div className="text-center mt-16">
            <Button
              onClick={() => window.location.href = "/register"}
              variant="primary"
              size="lg"
              icon={Rocket}
            >
              INICIAR JORNADA
            </Button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="w-full py-12 px-6 border-t-3 border-[#1a1a2e] bg-white">
        <div className="max-w-7xl mx-auto flex flex-col items-center justify-center gap-6">
          <div className="flex items-center gap-2.5">
            <div className="size-8 bg-[#0055ff] border-2 border-[#1a1a2e] flex items-center justify-center">
              <BookOpen size={14} className="text-white" strokeWidth={2.5} />
            </div>
            <span className="font-['Press_Start_2P'] text-[9px] text-[#1a1a2e] tracking-normal">
              GRIMOIRE<span className="text-[#0055ff]">*</span>
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-x-12 gap-y-4">
            <Link href="/terms" className="font-['Press_Start_2P'] text-[7px] text-[#888888] hover:text-[#0055ff] transition-all tracking-normal">
              TERMOS
            </Link>
            <Link href="/privacy" className="font-['Press_Start_2P'] text-[7px] text-[#888888] hover:text-[#0055ff] transition-all tracking-normal">
              PRIVACIDADE
            </Link>
            <a href="mailto:contato@seudominio.com" className="font-['Press_Start_2P'] text-[7px] text-[#888888] hover:text-[#0055ff] transition-all tracking-normal">
              CONTATO
            </a>
          </div>

          <p className="font-['Press_Start_2P'] text-[6px] text-[#cccccc] tracking-normal">
            &copy; {new Date().getFullYear()} GRIMOIRE. TODOS OS DIREITOS RESERVADOS.
          </p>
        </div>
      </footer>
    </div>
  );
}