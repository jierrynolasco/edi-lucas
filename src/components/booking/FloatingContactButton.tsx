import { MessageCircle } from 'lucide-react';
import { PROFISSIONAL, buildWhatsAppUrl } from '@/lib/constants';

export default function FloatingContactButton() {
  const hasWhatsApp = PROFISSIONAL.whatsapp.replace(/\D/g, '').length >= 10;
  const href = hasWhatsApp
    ? buildWhatsAppUrl(
        PROFISSIONAL.whatsapp,
        'Olá Edi! Vim pelo link de agendamento e tenho uma dúvida antes de marcar.'
      )
    : PROFISSIONAL.instagramUrl;

  const label = hasWhatsApp
    ? 'Tirar dúvidas no WhatsApp'
    : `Falar com ${PROFISSIONAL.nome} no Instagram`;

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={label}
      title={label}
      className={`focus-edi hidden sm:inline-flex fixed bottom-5 right-5 z-40 items-center gap-2 rounded-full px-4 py-3 text-xs font-bold shadow-[0_10px_30px_rgba(0,0,0,0.6)] transition-transform duration-200 hover:scale-[1.04] active:scale-[0.98] ${
        hasWhatsApp
          ? 'bg-emerald-500 text-black hover:bg-emerald-400'
          : 'border border-cyan-500/50 bg-zinc-950/95 text-cyan-300 hover:bg-zinc-900'
      }`}
    >
      <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span>{hasWhatsApp ? 'Dúvidas? WhatsApp' : 'Dúvidas? Direct'}</span>
    </a>
  );
}
