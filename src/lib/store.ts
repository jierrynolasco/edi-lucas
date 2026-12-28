import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import {
  DEFAULT_SEMANAL,
  type DataBloqueada,
  type DisponibilidadeDia,
} from '@/lib/constants';
import {
  getSupabaseClient,
  isSupabaseConfigured,
  type Agendamento,
  type AgendamentoStatus,
} from '@/lib/supabase';

interface LocalStoreData {
  agendamentos: Agendamento[];
  disponibilidade_semanal: DisponibilidadeDia[];
  datas_bloqueadas: DataBloqueada[];
}

const DATA_DIR = process.env.VERCEL
  ? path.join('/tmp', 'edi-demo')
  : path.join(process.cwd(), 'data');
const STORE_PATH = path.join(DATA_DIR, 'demo-store.json');

// Async mutex serializing writes to demo-store.json to avoid race conditions.
let writeChain: Promise<void> = Promise.resolve();

function withLocalLock<T>(fn: () => Promise<T>): Promise<T> {
  const run = writeChain.then(fn, fn);
  writeChain = run.then(
    () => undefined,
    () => undefined
  );
  return run;
}

function buildInitialDemoData(): LocalStoreData {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(10, 0, 0, 0);
  const tomorrowEnd = new Date(tomorrow.getTime() + 60 * 60 * 1000);

  const inTwoDays = new Date();
  inTwoDays.setDate(inTwoDays.getDate() + 2);
  inTwoDays.setHours(15, 0, 0, 0);
  const inTwoDaysEnd = new Date(inTwoDays.getTime() + 60 * 60 * 1000);

  return {
    agendamentos: [
      {
        id: 'demo-1',
        cliente_nome: 'Lucas Mendes',
        cliente_whatsapp: '(81) 99876-5432',
        servico: 'Boxe - Alpha Combat',
        observacoes: 'Primeira aula experimental, já tenho luvas.',
        data_inicio: tomorrow.toISOString(),
        data_fim: tomorrowEnd.toISOString(),
        status: 'PENDENTE',
        google_event_id: null,
        created_at: new Date().toISOString(),
      },
      {
        id: 'demo-2',
        cliente_nome: 'Mariana Costa',
        cliente_whatsapp: '(81) 99123-4567',
        servico: 'Consultoria - Online',
        observacoes: 'Foco em emagrecimento e condicionamento.',
        data_inicio: inTwoDays.toISOString(),
        data_fim: inTwoDaysEnd.toISOString(),
        status: 'APROVADO',
        google_event_id: 'demo_evt_seed_2',
        created_at: new Date().toISOString(),
      },
    ],
    disponibilidade_semanal: DEFAULT_SEMANAL,
    datas_bloqueadas: [],
  };
}

async function readLocalStore(): Promise<LocalStoreData> {
  try {
    const raw = await fs.readFile(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<LocalStoreData>;
    return {
      agendamentos: Array.isArray(parsed.agendamentos) ? parsed.agendamentos : [],
      disponibilidade_semanal:
        Array.isArray(parsed.disponibilidade_semanal) &&
        parsed.disponibilidade_semanal.length > 0
          ? parsed.disponibilidade_semanal
          : DEFAULT_SEMANAL,
      datas_bloqueadas: Array.isArray(parsed.datas_bloqueadas)
        ? parsed.datas_bloqueadas
        : [],
    };
  } catch {
    const initial = buildInitialDemoData();
    await writeLocalStoreAtomic(initial);
    return initial;
  }
}

async function writeLocalStoreAtomic(data: LocalStoreData): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const tmpPath = `${STORE_PATH}.${crypto.randomBytes(6).toString('hex')}.tmp`;
  await fs.writeFile(tmpPath, JSON.stringify(data, null, 2), 'utf8');
  await fs.rename(tmpPath, STORE_PATH);
}

export function isDemoMode(): boolean {
  return !isSupabaseConfigured();
}

export class ConflictError extends Error {
  constructor(message = 'Conflito de horário.') {
    super(message);
    this.name = 'ConflictError';
  }
}

export async function listAgendamentos(): Promise<{
  agendamentos: Agendamento[];
  demo: boolean;
}> {
  if (isDemoMode()) {
    const store = await readLocalStore();
    const sorted = [...store.agendamentos].sort(
      (a, b) => new Date(a.data_inicio).getTime() - new Date(b.data_inicio).getTime()
    );
    return { agendamentos: sorted, demo: true };
  }

  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('agendamentos')
    .select('*')
    .order('data_inicio', { ascending: true });

  if (error) throw new Error(error.message);
  return { agendamentos: (data as Agendamento[]) ?? [], demo: false };
}

export async function getAgendamentoById(id: string): Promise<Agendamento | null> {
  if (isDemoMode()) {
    const store = await readLocalStore();
    return store.agendamentos.find((a) => a.id === id) ?? null;
  }

  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('agendamentos')
    .select('*')
    .eq('id', id)
    .single();

  if (error) {
    if (error.code === 'PGRST116') return null;
    throw new Error(error.message);
  }
  return (data as Agendamento) ?? null;
}

export async function createAgendamento(input: {
  cliente_nome: string;
  cliente_whatsapp: string;
  servico: string;
  observacoes: string | null;
  data_inicio: string;
  data_fim: string;
}): Promise<{ agendamento: Agendamento; demo: boolean }> {
  if (isDemoMode()) {
    return withLocalLock(async () => {
      const store = await readLocalStore();
      const novo: Agendamento = {
        id: crypto.randomUUID(),
        cliente_nome: input.cliente_nome,
        cliente_whatsapp: input.cliente_whatsapp,
        servico: input.servico,
        observacoes: input.observacoes,
        data_inicio: input.data_inicio,
        data_fim: input.data_fim,
        status: 'PENDENTE',
        google_event_id: null,
        created_at: new Date().toISOString(),
      };
      store.agendamentos.push(novo);
      await writeLocalStoreAtomic(store);
      return { agendamento: novo, demo: true };
    });
  }

  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('agendamentos')
    .insert({
      ...input,
      status: 'PENDENTE',
    })
    .select()
    .single();

  if (error) throw new Error(error.message);
  return { agendamento: data as Agendamento, demo: false };
}

export async function updateAgendamentoStatus(
  id: string,
  status: AgendamentoStatus,
  googleEventId?: string | null
): Promise<Agendamento | null> {
  if (isDemoMode()) {
    return withLocalLock(async () => {
      const store = await readLocalStore();
      const index = store.agendamentos.findIndex((a) => a.id === id);
      if (index === -1) return null;
      const updated: Agendamento = {
        ...store.agendamentos[index],
        status,
        google_event_id:
          googleEventId !== undefined
            ? googleEventId
            : store.agendamentos[index].google_event_id,
      };
      store.agendamentos[index] = updated;
      await writeLocalStoreAtomic(store);
      return updated;
    });
  }

  const supabase = getSupabaseClient();
  const payload: Partial<Agendamento> = { status };
  if (googleEventId !== undefined) {
    payload.google_event_id = googleEventId;
  }

  const { data, error } = await supabase
    .from('agendamentos')
    .update(payload)
    .eq('id', id)
    .select()
    .single();

  if (error) {
    if (error.code === '23P01') {
      throw new ConflictError('Já existe outro agendamento aprovado neste mesmo horário.');
    }
    throw new Error(error.message);
  }
  return (data as Agendamento) ?? null;
}

export async function deleteAgendamento(id: string): Promise<boolean> {
  if (isDemoMode()) {
    return withLocalLock(async () => {
      const store = await readLocalStore();
      const before = store.agendamentos.length;
      store.agendamentos = store.agendamentos.filter((a) => a.id !== id);
      if (store.agendamentos.length === before) return false;
      await writeLocalStoreAtomic(store);
      return true;
    });
  }

  const supabase = getSupabaseClient();
  const { error } = await supabase.from('agendamentos').delete().eq('id', id);
  if (error) throw new Error(error.message);
  return true;
}

export async function getDisponibilidade(): Promise<{
  semanal: DisponibilidadeDia[];
  bloqueadas: DataBloqueada[];
  ocupados: string[];
  demo: boolean;
}> {
  const agoraMs = Date.now();

  if (isDemoMode()) {
    const store = await readLocalStore();
    const ocupados = store.agendamentos
      .filter(
        (a) => a.status === 'APROVADO' && new Date(a.data_fim).getTime() > agoraMs
      )
      .map((a) => a.data_inicio);

    return {
      semanal: [...store.disponibilidade_semanal].sort(
        (a, b) => a.dia_semana - b.dia_semana
      ),
      bloqueadas: [...store.datas_bloqueadas].sort((a, b) =>
        a.data.localeCompare(b.data)
      ),
      ocupados,
      demo: true,
    };
  }

  const supabase = getSupabaseClient();
  const hojeIso = new Date().toISOString();

  const [semanalRes, bloqueadasRes, ocupadosRes] = await Promise.all([
    supabase.from('disponibilidade_semanal').select('*').order('dia_semana'),
    supabase.from('datas_bloqueadas').select('*').order('data'),
    supabase
      .from('agendamentos')
      .select('data_inicio')
      .eq('status', 'APROVADO')
      .gte('data_fim', hojeIso),
  ]);

  if (semanalRes.error) throw new Error(semanalRes.error.message);
  if (bloqueadasRes.error) throw new Error(bloqueadasRes.error.message);
  if (ocupadosRes.error) throw new Error(ocupadosRes.error.message);

  return {
    semanal:
      semanalRes.data && semanalRes.data.length > 0
        ? (semanalRes.data as DisponibilidadeDia[])
        : DEFAULT_SEMANAL,
    bloqueadas: (bloqueadasRes.data as DataBloqueada[]) ?? [],
    ocupados: (ocupadosRes.data ?? []).map((item) => item.data_inicio),
    demo: false,
  };
}

export async function hasApprovedSlotConflict(
  startIso: string,
  endIso: string,
  excludeId?: string
): Promise<boolean> {
  if (isDemoMode()) {
    const startMs = new Date(startIso).getTime();
    const endMs = new Date(endIso).getTime();
    const store = await readLocalStore();
    return store.agendamentos.some((a) => {
      if (a.status !== 'APROVADO') return false;
      if (excludeId && a.id === excludeId) return false;
      const aStart = new Date(a.data_inicio).getTime();
      const aEnd = new Date(a.data_fim).getTime();
      return startMs < aEnd && endMs > aStart;
    });
  }

  const supabase = getSupabaseClient();
  let query = supabase
    .from('agendamentos')
    .select('id', { count: 'exact', head: true })
    .eq('status', 'APROVADO')
    .lt('data_inicio', endIso)
    .gt('data_fim', startIso);

  if (excludeId) {
    query = query.neq('id', excludeId);
  }

  const { count, error } = await query;
  if (error) throw new Error(error.message);
  return (count ?? 0) > 0;
}

export async function saveDisponibilidadeSemanal(
  semanal: DisponibilidadeDia[]
): Promise<void> {
  if (isDemoMode()) {
    return withLocalLock(async () => {
      const store = await readLocalStore();
      store.disponibilidade_semanal = semanal;
      await writeLocalStoreAtomic(store);
    });
  }

  const supabase = getSupabaseClient();
  const { error } = await supabase
    .from('disponibilidade_semanal')
    .upsert(semanal, { onConflict: 'dia_semana' });

  if (error) throw new Error(error.message);
}

export async function addDataBloqueada(
  data: string,
  motivo: string | null
): Promise<void> {
  if (isDemoMode()) {
    return withLocalLock(async () => {
      const store = await readLocalStore();
      store.datas_bloqueadas = [
        ...store.datas_bloqueadas.filter((b) => b.data !== data),
        { data, motivo },
      ].sort((a, b) => a.data.localeCompare(b.data));
      await writeLocalStoreAtomic(store);
    });
  }

  const supabase = getSupabaseClient();
  const { error } = await supabase
    .from('datas_bloqueadas')
    .upsert({ data, motivo }, { onConflict: 'data' });

  if (error) throw new Error(error.message);
}

export async function removeDataBloqueada(data: string): Promise<void> {
  if (isDemoMode()) {
    return withLocalLock(async () => {
      const store = await readLocalStore();
      store.datas_bloqueadas = store.datas_bloqueadas.filter((b) => b.data !== data);
      await writeLocalStoreAtomic(store);
    });
  }

  const supabase = getSupabaseClient();
  const { error } = await supabase
    .from('datas_bloqueadas')
    .delete()
    .eq('data', data);

  if (error) throw new Error(error.message);
}
