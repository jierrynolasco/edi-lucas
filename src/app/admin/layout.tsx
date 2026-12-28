import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Painel Admin | Edi Lucas',
  description: 'Gerencie agendamentos e disponibilidade de horários.',
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return children;
}
