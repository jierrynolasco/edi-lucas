import { createClient } from '@supabase/supabase-js';

export type AgendamentoStatus = 'PENDENTE' | 'APROVADO' | 'RECUSADO';

export interface Agendamento {
  id: string;
  cliente_nome: string;
  cliente_whatsapp: string;
  servico: string;
  observacoes: string | null;
  data_inicio: string;
  data_fim: string;
  status: AgendamentoStatus;
  google_event_id: string | null;
  created_at: string;
}

function getSupabaseServerKey(): string | undefined {
  return (
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
}

export function isSupabaseConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = getSupabaseServerKey();

  if (!url || !key) return false;
  if (url.includes('seu-projeto.supabase.co')) return false;
  if (
    key.includes('sua-chave-anon-publica') ||
    key.includes('sua-chave-service-role')
  ) {
    return false;
  }

  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function getSupabaseClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = getSupabaseServerKey();

  if (!supabaseUrl || !supabaseKey) {
    throw new Error(
      'Variáveis NEXT_PUBLIC_SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY são obrigatórias.'
    );
  }

  return createClient(supabaseUrl, supabaseKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
