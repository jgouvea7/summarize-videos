import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default function PrivacyPage() {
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
                        POLÍTICA DE PRIVACIDADE
                    </h1>

                    <p className="text-sm text-[#8B85A0] mt-2">
                        Última atualização: 01 de março de 2026
                    </p>
                </header>

                {/* Conteúdo */}
                <div className="space-y-10 text-[15px] leading-7 text-[#2D2B3D]">

                    <section>
                        <h2 className="text-base font-semibold mb-3">
                            1. DISPOSIÇÕES GERAIS
                        </h2>
                        <p>
                            A presente Política de Privacidade estabelece as regras
                            relativas ao tratamento de dados pessoais realizado pela
                            plataforma <strong>Grimoire</strong>, em conformidade com
                            a Lei nº 13.709/2018 (Lei Geral de Proteção de Dados – LGPD).
                        </p>
                        <p className="mt-3">
                            Ao utilizar a plataforma, o usuário declara estar ciente
                            das práticas aqui descritas.
                        </p>
                    </section>

                    <section>
                        <h2 className="text-base font-semibold mb-3">
                            2. DADOS PESSOAIS COLETADOS
                        </h2>
                        <p>
                            Atualmente, são coletados e armazenados os seguintes dados:
                        </p>
                        <ul className="list-disc pl-6 mt-3 space-y-2">
                            <li>Nome;</li>
                            <li>Endereço de e-mail;</li>
                            <li>Senha (armazenada mediante criptografia).</li>
                        </ul>
                        <p className="mt-3">
                            Não há coleta intencional de dados sensíveis, tampouco
                            utilização de ferramentas de analytics ou rastreamento.
                        </p>
                    </section>

                    <section>
                        <h2 className="text-base font-semibold mb-3">
                            3. FINALIDADE DO TRATAMENTO
                        </h2>
                        <p>
                            Os dados pessoais são tratados para as seguintes finalidades:
                        </p>
                        <ul className="list-disc pl-6 mt-3 space-y-2">
                            <li>Criação e autenticação de conta;</li>
                            <li>Execução das funcionalidades da plataforma;</li>
                            <li>Garantia de segurança e integridade do sistema;</li>
                            <li>Processamento automatizado solicitado pelo usuário.</li>
                        </ul>
                        <p className="mt-3">
                            Eventuais comunicações por e-mail terão finalidade
                            exclusivamente operacional, como confirmação de cadastro
                            ou redefinição de senha.
                        </p>
                    </section>

                    <section>
                        <h2 className="text-base font-semibold mb-3">
                            4. BASE LEGAL DO TRATAMENTO
                        </h2>
                        <p>
                            O tratamento de dados pessoais ocorre com fundamento nas
                            seguintes hipóteses previstas na LGPD:
                        </p>
                        <ul className="list-disc pl-6 mt-3 space-y-2">
                            <li>Execução de contrato (art. 7º, V);</li>
                            <li>Legítimo interesse do controlador (art. 7º, IX);</li>
                            <li>Cumprimento de obrigação legal ou regulatória (art. 7º, II).</li>
                        </ul>
                    </section>

                    <section>
                        <h2 className="text-base font-semibold mb-3">
                            5. PROCESSAMENTO AUTOMATIZADO
                        </h2>
                        <p>
                            A plataforma utiliza modelos de inteligência artificial
                            executados em ambiente controlado para geração de resumos
                            e flashcards.
                        </p>
                        <p className="mt-3">
                            Não são realizadas decisões automatizadas com impacto
                            jurídico ou significativo ao titular dos dados.
                        </p>
                    </section>

                    <section>
                        <h2 className="text-base font-semibold mb-3">
                            6. COMPARTILHAMENTO DE DADOS
                        </h2>
                        <p>
                            Não há comercialização ou venda de dados pessoais.
                        </p>
                        <p className="mt-3">
                            O armazenamento pode ocorrer em serviços de infraestrutura
                            tecnológica, exclusivamente para viabilizar o funcionamento
                            da plataforma, observadas medidas adequadas de segurança.
                        </p>
                    </section>

                    <section>
                        <h2 className="text-base font-semibold mb-3">
                            7. RETENÇÃO E EXCLUSÃO
                        </h2>
                        <p>
                            Os dados são mantidos enquanto a conta permanecer ativa.
                        </p>
                        <p className="mt-3">
                            O usuário poderá solicitar a exclusão de sua conta a qualquer
                            momento, hipótese em que os dados serão removidos, ressalvadas
                            obrigações legais de retenção.
                        </p>
                    </section>

                    <section>
                        <h2 className="text-base font-semibold mb-3">
                            8. DIREITOS DO TITULAR
                        </h2>
                        <p>
                            Nos termos da LGPD, o titular poderá exercer os seguintes direitos:
                        </p>
                        <ul className="list-disc pl-6 mt-3 space-y-2">
                            <li>Confirmação da existência de tratamento;</li>
                            <li>Acesso aos dados pessoais;</li>
                            <li>Correção de dados incompletos ou desatualizados;</li>
                            <li>Eliminação de dados;</li>
                            <li>Informações sobre compartilhamento;</li>
                            <li>Revogação de consentimento, quando aplicável.</li>
                        </ul>
                    </section>

                    <section>
                        <h2 className="text-base font-semibold mb-3">
                            9. MEDIDAS DE SEGURANÇA
                        </h2>
                        <p>
                            São adotadas medidas técnicas e organizacionais adequadas
                            para proteção dos dados contra acessos não autorizados,
                            perda, alteração ou destruição.
                        </p>
                        <p className="mt-3">
                            Senhas são armazenadas exclusivamente em formato criptografado.
                        </p>
                    </section>

                    <section>
                        <h2 className="text-base font-semibold mb-3">
                            10. CONTATO
                        </h2>
                        <p>
                            Solicitações relacionadas a esta Política de Privacidade
                            poderão ser encaminhadas para:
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