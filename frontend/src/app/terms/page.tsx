import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default function TermsPage() {
    return (
        <div className="min-h-screen bg-white">
            <div className="max-w-4xl mx-auto px-6 py-16">

                {/* Voltar */}
                <div className="mb-10">
                    <Link
                        href="/"
                        className="inline-flex items-center text-sm text-[#8B85A0] hover:text-[#2D2B3D] transition-colors"
                    >
                        <ArrowLeft className="size-4 mr-2" />
                        Voltar
                    </Link>
                </div>

                {/* Cabeçalho */}
                <header className="mb-12 border-b border-[#F0E6D6] pb-6">
                    <h1 className="text-3xl font-semibold text-[#2D2B3D]">
                        TERMOS DE USO
                    </h1>

                    <p className="text-sm text-[#8B85A0] mt-2">
                        Última atualização: 01 de março de 2026
                    </p>
                </header>

                {/* Conteúdo */}
                <div className="space-y-10 text-[15px] leading-7 text-[#2D2B3D]">

                    <section>
                        <h2 className="text-base font-semibold mb-3">
                            1. ACEITAÇÃO DOS TERMOS
                        </h2>
                        <p>
                            Ao acessar e utilizar a plataforma <strong>Grimoire</strong>,
                            o usuário declara ter lido, compreendido e concordado integralmente
                            com as disposições destes Termos de Uso.
                        </p>
                        <p className="mt-3">
                            Caso não concorde com quaisquer das condições aqui estabelecidas,
                            o usuário deverá abster-se de utilizar o serviço.
                        </p>
                    </section>

                    <section>
                        <h2 className="text-base font-semibold mb-3">
                            2. DESCRIÇÃO DO SERVIÇO
                        </h2>
                        <p>
                            A plataforma Grimoire constitui serviço digital destinado à
                            geração automatizada de resumos, insights e flashcards a partir
                            de conteúdos indicados pelo usuário, por meio de sistemas de
                            inteligência artificial.
                        </p>
                        <p className="mt-3">
                            O serviço poderá ser modificado, atualizado ou descontinuado
                            a qualquer tempo, a exclusivo critério do operador da plataforma.
                        </p>
                    </section>

                    <section>
                        <h2 className="text-base font-semibold mb-3">
                            3. PROCESSAMENTO AUTOMATIZADO
                        </h2>
                        <p>
                            O usuário reconhece que os conteúdos submetidos à plataforma
                            são processados por sistemas automatizados de inteligência artificial.
                        </p>
                        <p className="mt-3">
                            Os resultados gerados poderão conter imprecisões, não
                            substituindo análise técnica ou profissional especializada.
                        </p>
                    </section>

                    <section>
                        <h2 className="text-base font-semibold mb-3">
                            4. CONTA DO USUÁRIO
                        </h2>
                        <p>
                            Para utilização de determinadas funcionalidades, é necessária
                            a criação de conta pessoal.
                        </p>
                        <ul className="list-disc pl-6 mt-3 space-y-2">
                            <li>Manter a confidencialidade de suas credenciais;</li>
                            <li>Fornecer informações verdadeiras e atualizadas;</li>
                            <li>Responder pelas atividades realizadas em sua conta.</li>
                        </ul>
                        <p className="mt-3">
                            A plataforma poderá suspender ou encerrar contas que violem
                            estes Termos.
                        </p>
                    </section>

                    <section>
                        <h2 className="text-base font-semibold mb-3">
                            5. USO ACEITÁVEL
                        </h2>
                        <p>É vedada a utilização da plataforma para:</p>
                        <ul className="list-disc pl-6 mt-3 space-y-2">
                            <li>Práticas ilícitas ou contrárias à legislação vigente;</li>
                            <li>Violação de direitos autorais de terceiros;</li>
                            <li>Tentativas de invasão, exploração ou sobrecarga do sistema;</li>
                            <li>Distribuição de conteúdo ilícito ou ofensivo.</li>
                        </ul>
                    </section>

                    <section>
                        <h2 className="text-base font-semibold mb-3">
                            6. PROPRIEDADE INTELECTUAL
                        </h2>
                        <p>
                            O código-fonte, identidade visual, estrutura, funcionalidades
                            e demais elementos da plataforma são protegidos por direitos
                            de propriedade intelectual.
                        </p>
                        <p className="mt-3">
                            O usuário permanece titular do conteúdo que submeter,
                            sendo responsável por assegurar que possui direitos para
                            utilizá-lo.
                        </p>
                    </section>

                    <section>
                        <h2 className="text-base font-semibold mb-3">
                            7. LIMITAÇÃO DE RESPONSABILIDADE
                        </h2>
                        <p>
                            O serviço é disponibilizado no estado em que se encontra,
                            sem garantias de disponibilidade contínua ou ausência de falhas.
                        </p>
                        <p className="mt-3">
                            A plataforma não se responsabiliza por eventuais
                            imprecisões decorrentes do processamento automatizado.
                        </p>
                    </section>

                    <section>
                        <h2 className="text-base font-semibold mb-3">
                            8. CANCELAMENTO E EXCLUSÃO
                        </h2>
                        <p>
                            O usuário poderá solicitar a exclusão de sua conta
                            a qualquer momento por meio das configurações da plataforma.
                        </p>
                        <p className="mt-3">
                            A exclusão observará eventuais obrigações legais de retenção.
                        </p>
                    </section>

                    <section>
                        <h2 className="text-base font-semibold mb-3">
                            9. ALTERAÇÕES
                        </h2>
                        <p>
                            Estes Termos poderão ser atualizados periodicamente,
                            sendo sempre disponibilizada a versão vigente nesta página.
                        </p>
                    </section>

                    <section>
                        <h2 className="text-base font-semibold mb-3">
                            10. CONTATO
                        </h2>
                        <p>
                            Para esclarecimentos relacionados a estes Termos:
                        </p>
                        <p className="mt-2">
                            contato@seudominio.com
                        </p>
                    </section>

                </div>

            </div>
        </div>
    );
}