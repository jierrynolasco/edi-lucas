'use client';

import { useState } from 'react';
import { ChevronDown, HelpCircle } from 'lucide-react';
import { FAQ_ITEMS } from '@/lib/constants';

export default function FaqSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section
      aria-labelledby="faq-heading"
      className="mt-6 rounded-3xl border border-zinc-800/90 bg-zinc-950/85 backdrop-blur-xl p-5 sm:p-6 shadow-[0_14px_40px_rgba(0,0,0,0.45)]"
    >
      <div className="flex items-center gap-2 mb-4">
        <HelpCircle className="h-4 w-4 text-cyan-400" aria-hidden="true" />
        <h2 id="faq-heading" className="text-sm font-bold text-white">
          Dúvidas frequentes
        </h2>
      </div>

      <div className="space-y-2">
        {FAQ_ITEMS.map((item, idx) => {
          const isOpen = openIndex === idx;
          return (
            <div
              key={item.pergunta}
              className="rounded-2xl border border-zinc-800/80 bg-black/70 overflow-hidden"
            >
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setOpenIndex(isOpen ? null : idx)}
                className="focus-edi w-full flex items-center justify-between gap-3 px-4 py-3.5 text-left text-xs font-semibold text-zinc-100 hover:text-cyan-300 transition-colors cursor-pointer"
              >
                <span>{item.pergunta}</span>
                <ChevronDown
                  className={`h-4 w-4 shrink-0 text-cyan-400 transition-transform duration-200 ${
                    isOpen ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>

              {isOpen && (
                <div className="animate-edi-down px-4 pb-3.5 pt-0 text-xs leading-relaxed text-zinc-400 border-t border-zinc-900">
                  <p className="pt-2.5">{item.resposta}</p>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
