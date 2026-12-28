import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Agendamento Online | Edi Lucas',
  description:
    'Agende aulas de Boxe, KAPAP Defesa Pessoal, Consultoria Online/Presencial e Massoterapia com Edi Lucas.',
};

export default function AgendamentoLayout({ children }: { children: React.ReactNode }) {
  return children;
}
