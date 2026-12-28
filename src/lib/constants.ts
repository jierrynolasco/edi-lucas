export interface ServicoOpcao {
  label: string;
  detalhe?: string;
  beneficio?: string;
  instagramUrl?: string;
}

export interface ServicoConfig {
  id: string;
  label: string;
  duracaoMinutos: number;
  opcoes: ServicoOpcao[];
}

export const PROFISSIONAL = {
  nome: 'Edi Lucas',
  titulo: 'Treinador • Educação Física',
  instagramHandle: '@ed.lucas_ramos',
  instagramUrl: 'https://www.instagram.com/ed.lucas_ramos/',
  // Preencha com o número oficial (ex: '81999999999') para direcionar o botão flutuante direto ao WhatsApp
  whatsapp: '',
  logoPath: '/logo-edi.png',
};

export interface FaqItem {
  pergunta: string;
  resposta: string;
}

export const FAQ_ITEMS: FaqItem[] = [
  {
    pergunta: 'Preciso ter experiência prévia ou luvas próprias?',
    resposta:
      'Não! As aulas de Boxe e KAPAP são adaptadas do absoluto zero até o avançado, para homens e mulheres. Caso ainda não tenha luvas, avise nas observações que combinamos antes da aula.',
  },
  {
    pergunta: 'Tenho que pagar algo ao enviar a solicitação?',
    resposta:
      'Não há cobrança agora. Ao enviar, o pedido fica pendente para o Edi validar o horário na agenda. Após a aprovação, você recebe a confirmação pelo WhatsApp.',
  },
  {
    pergunta: 'Como funciona a consultoria online vs. presencial?',
    resposta:
      'Na online, você recebe planejamento de treinos e acompanhamento remoto alinhado ao seu objetivo. Na presencial, fazemos avaliação e condução direta no horário escolhido.',
  },
  {
    pergunta: 'Posso reagendar ou tirar dúvidas antes de marcar?',
    resposta:
      'Sim! É só usar o botão flutuante de contato no canto da tela para falar diretamente com o Edi antes ou depois da solicitação.',
  },
];

export const SERVICOS: ServicoConfig[] = [
  {
    id: 'Boxe',
    label: 'Boxe',
    duracaoMinutos: 60,
    opcoes: [
      {
        label: 'Alpha Combat',
        detalhe: '@teamalpha.combat',
        beneficio: 'Treino técnico, condicionamento e defesa em ambiente acolhedor.',
        instagramUrl: 'https://www.instagram.com/teamalpha.combat/',
      },
      {
        label: 'Star Fitness',
        detalhe: '@star_fitnesss',
        beneficio: 'Queima calórica intensa e evolução técnica do zero ao avançado.',
        instagramUrl: 'https://www.instagram.com/star_fitnesss/',
      },
      {
        label: 'Valhala',
        detalhe: 'Unidade parceira',
        beneficio: 'Aulas de Boxe com foco técnico, energia e evolução constante.',
      },
    ],
  },
  {
    id: 'KAPAP',
    label: 'KAPAP',
    duracaoMinutos: 60,
    opcoes: [
      {
        label: 'Defesa Pessoal IKO',
        detalhe: 'Turma regular',
        beneficio: 'Técnicas práticas para situações reais, foco em segurança e confiança.',
      },
      {
        label: 'Aula Particular',
        detalhe: 'Treino individual',
        beneficio: 'Atenção 100% individualizada e ritmo adaptado ao seu nível.',
      },
    ],
  },
  {
    id: 'Consultoria',
    label: 'Consultoria',
    duracaoMinutos: 60,
    opcoes: [
      {
        label: 'Online',
        detalhe: 'Atendimento remoto',
        beneficio: 'Plano de treino estruturado e acompanhamento à distância.',
      },
      {
        label: 'Presencial',
        detalhe: 'Avaliação e acompanhamento',
        beneficio: 'Avaliação prática, correção técnica e plano sob medida.',
      },
    ],
  },
  {
    id: 'Massoterapia',
    label: 'Massoterapia',
    duracaoMinutos: 60,
    opcoes: [
      {
        label: 'Liberação Muscular',
        detalhe: 'Foco em recuperação',
        beneficio: 'Alivia pontos de tensão e acelera a recuperação pós-treino.',
      },
      {
        label: 'Relaxante',
        detalhe: 'Alívio de tensão',
        beneficio: 'Reduz estresse físico e melhora a sensação de bem-estar.',
      },
    ],
  },
];

export const DIAS_SEMANA_CURTO = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

export const NOMES_DIAS = [
  'Domingo',
  'Segunda-feira',
  'Terça-feira',
  'Quarta-feira',
  'Quinta-feira',
  'Sexta-feira',
  'Sábado',
];

export const MESES = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
];

export const MESES_CURTO = [
  'jan',
  'fev',
  'mar',
  'abr',
  'mai',
  'jun',
  'jul',
  'ago',
  'set',
  'out',
  'nov',
  'dez',
];

export interface DisponibilidadeDia {
  dia_semana: number;
  ativo: boolean;
  hora_inicio: string;
  hora_fim: string;
}

export interface DataBloqueada {
  data: string;
  motivo: string | null;
}

export const DEFAULT_SEMANAL: DisponibilidadeDia[] = [
  { dia_semana: 0, ativo: false, hora_inicio: '08:00', hora_fim: '18:00' },
  { dia_semana: 1, ativo: true, hora_inicio: '08:00', hora_fim: '20:00' },
  { dia_semana: 2, ativo: true, hora_inicio: '08:00', hora_fim: '20:00' },
  { dia_semana: 3, ativo: true, hora_inicio: '08:00', hora_fim: '20:00' },
  { dia_semana: 4, ativo: true, hora_inicio: '08:00', hora_fim: '20:00' },
  { dia_semana: 5, ativo: true, hora_inicio: '08:00', hora_fim: '20:00' },
  { dia_semana: 6, ativo: true, hora_inicio: '08:00', hora_fim: '14:00' },
];

export function formatDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatDateKeyBR(dateKey: string): string {
  const parts = dateKey.split('-');
  if (parts.length !== 3) return dateKey;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export function formatDateKeyLabel(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  if (!y || !m || !d) return dateKey;
  const dt = new Date(y, m - 1, d);
  return `${DIAS_SEMANA_CURTO[dt.getDay()]}, ${d} de ${MESES_CURTO[m - 1]}`;
}

export function formatPhoneBR(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 11);
  if (digits.length <= 2) return digits;
  if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  if (digits.length <= 10) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  }
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
}

export function cleanPhoneDigits(value: string): string {
  return value.replace(/\D/g, '');
}

export function buildWhatsAppUrl(phone: string, message: string): string {
  const digits = cleanPhoneDigits(phone);
  const fullNumber = digits.startsWith('55') && digits.length >= 12 ? digits : `55${digits}`;
  return `https://wa.me/${fullNumber}?text=${encodeURIComponent(message)}`;
}

export function getServicoDurationMinutes(servicoString: string): number {
  const baseName = servicoString.split(' - ')[0]?.trim().toLowerCase();
  const found = SERVICOS.find((s) => s.id.toLowerCase() === baseName);
  return found?.duracaoMinutos ?? 60;
}

export function contarSlotsDia(dia: DisponibilidadeDia): number {
  if (!dia.ativo) return 0;
  const [hIni, mIni] = dia.hora_inicio.split(':').map(Number);
  const [hFim, mFim] = dia.hora_fim.split(':').map(Number);
  const diffMin = hFim * 60 + mFim - (hIni * 60 + mIni);
  return diffMin > 0 ? Math.floor(diffMin / 60) : 0;
}
