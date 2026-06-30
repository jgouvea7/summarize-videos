"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

type FAQItemProps = {
    question: string;
    answer: string;
    isOpen: boolean;
    onClick: () => void;
};

function FAQItem({ question, answer, isOpen, onClick }: FAQItemProps) {
    return (
        <div className="border-b-2 border-[#1a1a2e] last:border-0">
            <button
                onClick={onClick}
                className="w-full py-5 flex items-center justify-between text-left group transition-all"
            >
                <span className={cn(
                    "font-['Press_Start_2P'] text-[8px] tracking-normal transition-colors duration-75",
                    isOpen ? "text-[#0055ff]" : "text-[#1a1a2e] group-hover:text-[#0055ff]"
                )}>
                    {question}
                </span>
                <span className={cn(
                    "font-['Press_Start_2P'] text-[10px] size-7 flex items-center justify-center border-2 border-[#1a1a2e] transition-all",
                    isOpen ? "bg-[#0055ff] text-white rotate-45" : "bg-white text-[#1a1a2e]"
                )}>
                    +
                </span>
            </button>
            <div
                className={cn(
                    "grid transition-all duration-75",
                    isOpen ? "grid-rows-[1fr] opacity-100 mb-5" : "grid-rows-[0fr] opacity-0"
                )}
            >
                <div className="overflow-hidden">
                    <p className="font-['VT323'] text-xl text-[#888888] leading-tight">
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
            question: "POSSO CANCELAR A QUALQUER MOMENTO?",
            answer: "Sim. Voce pode cancelar nas configuracoes. Nao ha fidelidade.",
        },
        {
            question: "MEUS DADOS FICAM SALVOS?",
            answer: "Sim. Seus resumos e flashcards permanecem salvos enquanto sua conta estiver ativa.",
        },
        {
            question: "EXISTE GARANTIA?",
            answer: "Caso nao esteja satisfeito, voce pode cancelar dentro de 7 dias.",
        },
    ];

    return (
        <section className="w-full py-24 px-6 bg-white border-t-3 border-[#1a1a2e]">
            <div className="max-w-3xl mx-auto">
                <div className="text-center mb-16 space-y-4">
                    <h2 className="font-['Press_Start_2P'] text-2xl md:text-3xl text-[#1a1a2e] tracking-normal">
                        FAQ
                    </h2>
                    <p className="font-['VT323'] text-2xl text-[#888888]">
                        Tire suas duvidas antes de comecar.
                    </p>
                </div>

                <div className="bg-white border-3 border-[#1a1a2e] shadow-[4px_4px_0_#1a1a2e] p-2 md:p-8">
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