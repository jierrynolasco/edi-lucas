import type { Metadata, Viewport } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import './globals.css';

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

export const metadata: Metadata = {
  title: 'Edi Lucas | Agendamento Online',
  description:
    'Agende aulas de Boxe, KAPAP Defesa Pessoal, Consultoria Online/Presencial e Massoterapia com Edi Lucas.',
  openGraph: {
    title: 'Edi Lucas | Agendamento Online',
    description:
      'Escolha o serviço, selecione o melhor dia e horário e envie sua solicitação de agendamento.',
    type: 'website',
    locale: 'pt_BR',
  },
};

export const viewport: Viewport = {
  themeColor: '#000000',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html
      lang="pt-BR"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased dark`}
    >
      <body className="min-h-full flex flex-col bg-[#030507] text-zinc-100 font-sans selection:bg-cyan-500/30 selection:text-cyan-200">
        <div className="edi-grain-overlay" aria-hidden="true" />
        {children}
      </body>
    </html>
  );
}
