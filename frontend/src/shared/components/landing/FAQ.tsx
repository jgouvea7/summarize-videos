"use client";

import { useState } from "react";
import { Plus, Minus } from "lucide-react";
import { cn } from "@/lib/utils";

type FAQItemProps = {
    question: string;
    answer: string;
    isOpen: boolean;
    onClick: () => void;
};

function FAQItem({ question, answer, isOpen, onClick }: FAQItemProps) {
    return (
        <div className="border-b border-gray-100 last:border-0">
            <button
                onClick={onClick}
                className="w-full py-6 flex items-center justify-between text-left group transition-all"
            >
                <span className={cn(
                    "text-lg font-semibold transition-colors duration-200",
                    isOpen ? "text-[#2f2a84]" : "text-gray-900 group-hover:text-[#2f2a84]/70"
                )}>
                    {question}
                </span>
                <div className={cn(
                    "size-8 rounded-full flex items-center justify-center transition-all duration-300",
                    isOpen ? "bg-[#2f2a84]/10 text-[#2f2a84] rotate-180" : "bg-gray-50 text-gray-400"
                )}>
                    {isOpen ? <Minus className="size-4" /> : <Plus className="size-4" />}
                </div>
            </button>
            <div
                className={cn(
                    "grid transition-all duration-300 ease-in-out",
                    isOpen ? "grid-rows-[1fr] opacity-100 mb-6" : "grid-rows-[0fr] opacity-0"
                )}
            >
                <div className="overflow-hidden">
                    <p className="text-gray-600 leading-relaxed font-medium">
                        {answer}
                    </p>
                </div>
            </div>
        </div>
    );
}

export function FAQ() {
    const [openIndex, setOpenIndex] = useState<number | null>(0);

    const faqs = [
        {
            question: "Posso cancelar a qualquer momento?",
            answer: "Sim. Você pode cancelar nas configurações. Não há fidelidade.",
        },
        {
            question: "O que acontece se eu atingir meu limite mensal?",
            answer: "Você pode fazer upgrade ou aguardar renovação do ciclo.",
        },
        {
            question: "Como funciona o plano anual?",
            answer: "O plano anual oferece desconto equivalente a 2 meses gratuitos e é cobrado uma vez por ano.",
        },
        {
            question: "Posso mudar de plano depois?",
            answer: "Sim. Upgrade ou downgrade pode ser feito a qualquer momento.",
        },
        {
            question: "Meus dados ficam salvos?",
            answer: "Sim. Seus resumos e flashcards permanecem salvos enquanto sua conta estiver ativa.",
        },
        {
            question: "Existe garantia?",
            answer: "Caso não esteja satisfeito, você pode cancelar dentro de 7 dias.",
        },
    ];

    return (
        <section className="w-full py-24 px-6 bg-white border-t border-gray-50">
            <div className="max-w-3xl mx-auto">
                <div className="text-center mb-16">
                    <h2 className="text-3xl md:text-4xl font-black tracking-tight mb-4 text-gray-900">
                        Perguntas Frequentes
                    </h2>
                    <p className="text-lg text-muted-foreground font-medium">
                        Tire suas dúvidas antes de começar.
                    </p>
                </div>

                <div className="bg-white rounded-3xl border border-gray-100 p-2 md:p-8 shadow-sm">
                    {faqs.map((faq, index) => (
                        <FAQItem
                            key={index}
                            question={faq.question}
                            answer={faq.answer}
                            isOpen={openIndex === index}
                            onClick={() => setOpenIndex(openIndex === index ? null : index)}
                        />
                    ))}
                </div>
            </div>
        </section>
    );
}
