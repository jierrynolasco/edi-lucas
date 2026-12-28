'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  Loader2,
  Lock,
  MessageSquare,
  Phone,
  ShieldCheck,
  Sparkles,
  User,
} from 'lucide-react';
import FaqSection from '@/components/booking/FaqSection';
import FloatingContactButton from '@/components/booking/FloatingContactButton';
import {
  DIAS_SEMANA_CURTO,
  MESES,
  PROFISSIONAL,
  SERVICOS,
  cleanPhoneDigits,
  formatDateKey,
  formatDateKeyLabel,
  formatPhoneBR,
  type DataBloqueada,
  type DisponibilidadeDia,
} from '@/lib/constants';

interface BookingConfirmation {
  servicoCompleto: string;
  dataLabel: string;
  hora: string;
  clienteNome: string;
  clienteWhatsapp: string;
  demo: boolean;
}

export default function AgendamentoPage() {
  const [servicoId, setServicoId] = useState<string>(SERVICOS[0].id);
  const [subOpcao, setSubOpcao] = useState<string>(SERVICOS[0].opcoes[0].label);
  const [clienteNome, setClienteNome] = useState('');
  const [clienteWhatsapp, setClienteWhatsapp] = useState('');
  const [observacoes, setObservacoes] = useState('');

  const [mesAtual, setMesAtual] = useState<Date | null>(null);
  const [mesMinimo, setMesMinimo] = useState<Date | null>(null);
  const [hojeKey, setHojeKey] = useState<string>('');
  const [diaSelecionado, setDiaSelecionado] = useState<string | null>(null);
  const [horaSelecionada, setHoraSelecionada] = useState<string | null>(null);

  const [semanal, setSemanal] = useState<DisponibilidadeDia[]>([]);
  const [bloqueadas, setBloqueadas] = useState<DataBloqueada[]>([]);
  const [ocupados, setOcupados] = useState<string[]>([]);
  const [carregandoAgenda, setCarregandoAgenda] = useState(true);
  const [agendaError, setAgendaError] = useState<string | null>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmacao, setConfirmacao] = useState<BookingConfirmation | null>(null);

  async function carregarDisponibilidade() {
    setCarregandoAgenda(true);
    setAgendaError(null);
    try {
      const res = await fetch('/api/disponibilidade', { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Não foi possível carregar os horários.');
      }
      setSemanal(data.semanal ?? []);
      setBloqueadas(data.bloqueadas ?? []);
      setOcupados(data.ocupados ?? []);
    } catch (err) {
      setAgendaError(
        err instanceof Error
          ? err.message
          : 'Erro ao carregar datas disponíveis. Tente novamente.'
      );
    } finally {
      setCarregandoAgenda(false);
    }
  }

  useEffect(() => {
    let active = true;
    const now = new Date();
    const firstOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const params = new URLSearchParams(window.location.search);
    const paramServico = params.get('servico');
    const paramOpcao = params.get('opcao');
    const matchedServico = paramServico
      ? SERVICOS.find((s) => s.id.toLowerCase() === paramServico.trim().toLowerCase())
      : undefined;
    const matchedOpcao =
      matchedServico && paramOpcao
        ? matchedServico.opcoes.find(
            (o) => o.label.toLowerCase() === paramOpcao.trim().toLowerCase()
          )
        : undefined;

    async function init() {
      await Promise.resolve();
      if (!active) return;
      if (matchedServico) {
        setServicoId(matchedServico.id);
        setSubOpcao(matchedOpcao?.label ?? matchedServico.opcoes[0]?.label ?? '');
      }
      setMesAtual(firstOfMonth);
      setMesMinimo(firstOfMonth);
      setHojeKey(formatDateKey(now));
      await carregarDisponibilidade();
    }

    void init();
    return () => {
      active = false;
    };
  }, []);

  const servicoAtual = useMemo(
    () => SERVICOS.find((s) => s.id === servicoId) ?? SERVICOS[0],
    [servicoId]
  );

  const bloqueadasSet = useMemo(
    () => new Set(bloqueadas.map((b) => b.data)),
    [bloqueadas]
  );

  const diasDoMes = useMemo(() => {
    if (!mesAtual) return [];
    const ano = mesAtual.getFullYear();
    const mes = mesAtual.getMonth();
    const primeiroDiaSemana = new Date(ano, mes, 1).getDay();
    const totalDias = new Date(ano, mes + 1, 0).getDate();

    const celulas: (Date | null)[] = [];
    for (let i = 0; i < primeiroDiaSemana; i++) {
      celulas.push(null);
    }
    for (let d = 1; d <= totalDias; d++) {
      celulas.push(new Date(ano, mes, d));
    }
    return celulas;
  }, [mesAtual]);

  const horariosPorPeriodo = useMemo(() => {
    if (!diaSelecionado) {
      return { manha: [] as string[], tarde: [] as string[], noite: [] as string[] };
    }
    const [ano, mes, dia] = diaSelecionado.split('-').map(Number);
    const dataObj = new Date(ano, mes - 1, dia);
    const config = semanal.find((s) => s.dia_semana === dataObj.getDay());
    if (!config || !config.ativo) {
      return { manha: [] as string[], tarde: [] as string[], noite: [] as string[] };
    }

    const [hIni] = config.hora_inicio.split(':').map(Number);
    const [hFim] = config.hora_fim.split(':').map(Number);

    const manha: string[] = [];
    const tarde: string[] = [];
    const noite: string[] = [];
    const agora = new Date();

    for (let h = hIni; h < hFim; h++) {
      const slotDate = new Date(ano, mes - 1, dia, h, 0, 0);
      if (slotDate <= agora) continue;

      const jaOcupado = ocupados.some((iso) => {
        const occ = new Date(iso);
        return (
          occ.getFullYear() === ano &&
          occ.getMonth() === mes - 1 &&
          occ.getDate() === dia &&
          occ.getHours() === h
        );
      });

      if (jaOcupado) continue;

      const horaStr = `${String(h).padStart(2, '0')}:00`;
      if (h < 12) manha.push(horaStr);
      else if (h < 18) tarde.push(horaStr);
      else noite.push(horaStr);
    }

    return { manha, tarde, noite };
  }, [diaSelecionado, semanal, ocupados]);

  const totalHorariosDisponiveis =
    horariosPorPeriodo.manha.length +
    horariosPorPeriodo.tarde.length +
    horariosPorPeriodo.noite.length;

  const podeVoltarMes =
    mesAtual && mesMinimo
      ? mesAtual.getFullYear() > mesMinimo.getFullYear() ||
        mesAtual.getMonth() > mesMinimo.getMonth()
      : false;

  const podeAvancarMes =
    mesAtual && mesMinimo
      ? (mesAtual.getFullYear() - mesMinimo.getFullYear()) * 12 +
          (mesAtual.getMonth() - mesMinimo.getMonth()) <
        6
      : false;

  function isDiaDisponivel(date: Date): boolean {
    if (!hojeKey) return false;
    const key = formatDateKey(date);
    if (key < hojeKey) return false;
    if (bloqueadasSet.has(key)) return false;
    const config = semanal.find((s) => s.dia_semana === date.getDay());
    return Boolean(config?.ativo);
  }

  const mesSemDatasLivres = useMemo(() => {
    if (!mesAtual || carregandoAgenda || agendaError || !hojeKey) return false;
    return !diasDoMes.some((date) => {
      if (!date) return false;
      const key = formatDateKey(date);
      if (key < hojeKey || bloqueadasSet.has(key)) return false;
      const cfg = semanal.find((s) => s.dia_semana === date.getDay());
      return Boolean(cfg?.ativo);
    });
  }, [mesAtual, carregandoAgenda, agendaError, diasDoMes, hojeKey, semanal, bloqueadasSet]);

  const step1Done = Boolean(servicoId && subOpcao);
  const step2Done = Boolean(diaSelecionado && horaSelecionada);
  const step3Done =
    clienteNome.trim().length >= 2 && cleanPhoneDigits(clienteWhatsapp).length >= 10;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!diaSelecionado || !horaSelecionada) {
      setError('Selecione uma data e um horário no calendário.');
      return;
    }

    if (clienteNome.trim().length < 2) {
      setError('Informe seu nome completo.');
      return;
    }

    if (cleanPhoneDigits(clienteWhatsapp).length < 10) {
      setError('Informe um WhatsApp válido com DDD.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const [ano, mes, dia] = diaSelecionado.split('-').map(Number);
      const [hora, minuto] = horaSelecionada.split(':').map(Number);
      const dataInicio = new Date(ano, mes - 1, dia, hora, minuto, 0);
      const servicoCompleto = subOpcao ? `${servicoId} - ${subOpcao}` : servicoId;

      const res = await fetch('/api/agendamentos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cliente_nome: clienteNome.trim(),
          cliente_whatsapp: clienteWhatsapp.trim(),
          servico: servicoCompleto,
          data_inicio: dataInicio.toISOString(),
          observacoes: observacoes.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Não foi possível enviar sua solicitação.');
      }

      setConfirmacao({
        servicoCompleto,
        dataLabel: formatDateKeyLabel(diaSelecionado),
        hora: horaSelecionada,
        clienteNome: clienteNome.trim(),
        clienteWhatsapp: clienteWhatsapp.trim(),
        demo: Boolean(data.demo),
      });

      setClienteNome('');
      setClienteWhatsapp('');
      setDiaSelecionado(null);
      setHoraSelecionada(null);
      setObservacoes('');
      carregarDisponibilidade();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro inesperado.');
    } finally {
      setLoading(false);
    }
  }

  if (confirmacao) {
    return (
      <main className="bg-edi-canvas min-h-dvh text-zinc-100 flex items-center justify-center p-4">
        <div className="animate-edi-pop w-full max-w-md rounded-3xl border border-zinc-800/90 bg-zinc-950/90 backdrop-blur-xl p-8 text-center shadow-[0_0_60px_rgba(6,182,212,0.1)]">
          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-cyan-500/15 border border-cyan-500/40 shadow-[0_0_30px_rgba(6,182,212,0.25)]">
            <CheckCircle2 className="h-9 w-9 text-cyan-400" />
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/10 border border-amber-500/30 px-3 py-1 text-[11px] font-semibold text-amber-300 mb-3">
            Aguardando aprovação
          </span>

          <h1 className="text-2xl font-bold tracking-tight text-white mb-2">
            Solicitação Enviada!
          </h1>
          <p className="text-zinc-400 text-sm mb-6">
            Obrigado, <strong className="text-zinc-200">{confirmacao.clienteNome}</strong>. Assim
            que o {PROFISSIONAL.nome.split(' ')[0]} aprovar, seu horário entra na agenda e você
            recebe a confirmação.
          </p>

          <div className="rounded-2xl border border-zinc-800 bg-black/80 p-4 text-left space-y-2.5 text-sm mb-6">
            <div className="flex justify-between gap-3">
              <span className="text-zinc-500">Serviço</span>
              <span className="font-semibold text-cyan-300 text-right">
                {confirmacao.servicoCompleto}
              </span>
            </div>
            <div className="flex justify-between gap-3 border-t border-zinc-900 pt-2.5">
              <span className="text-zinc-500">Data</span>
              <span className="font-medium text-zinc-200">
                {confirmacao.dataLabel}
              </span>
            </div>
            <div className="flex justify-between gap-3 border-t border-zinc-900 pt-2.5">
              <span className="text-zinc-500">Horário</span>
              <span className="font-medium text-zinc-200">{confirmacao.hora}</span>
            </div>
            <div className="flex justify-between gap-3 border-t border-zinc-900 pt-2.5">
              <span className="text-zinc-500">WhatsApp</span>
              <span className="font-medium text-zinc-200">
                {confirmacao.clienteWhatsapp}
              </span>
            </div>
          </div>

          <button
            onClick={() => setConfirmacao(null)}
            className="w-full rounded-xl bg-cyan-500 px-4 py-3.5 text-sm font-bold text-black hover:bg-cyan-400 active:scale-[0.99] transition shadow-[0_0_24px_rgba(6,182,212,0.28)]"
          >
            Fazer novo agendamento
          </button>

          {confirmacao.demo && (
            <p className="mt-4 text-[11px] text-zinc-500">
              Modo preview local: salvo no armazenamento de demonstração e visível em{' '}
              <Link href="/admin" className="text-cyan-400 hover:underline">
                /admin
              </Link>
              .
            </p>
          )}
        </div>
      </main>
    );
  }

  return (
    <main className="bg-edi-canvas min-h-dvh text-zinc-100 py-8 px-4 sm:py-12">
      <div className="mx-auto w-full max-w-lg animate-edi-up">
        <div className="mb-4">
          <Link
            href="/"
            className="focus-edi inline-flex items-center gap-1.5 rounded-full border border-zinc-800/80 bg-zinc-950/80 px-3 py-1.5 text-xs font-medium text-zinc-300 hover:border-cyan-500/40 hover:text-cyan-300 transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Voltar ao site
          </Link>
        </div>

        {/* Cabeçalho com identidade EDI */}
        <header className="mb-7 text-center">
          <div className="relative mx-auto mb-4 h-24 w-24">
            <div className="absolute inset-0 rounded-full bg-cyan-500/20 blur-xl" />
            <Image
              src={PROFISSIONAL.logoPath}
              alt="Logo EDI"
              width={96}
              height={96}
              priority
              className="relative h-24 w-24 rounded-full object-cover border border-cyan-500/30 shadow-[0_0_25px_rgba(6,182,212,0.2)]"
            />
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
            {PROFISSIONAL.nome}
          </h1>
          <p className="mt-1 text-sm font-medium text-cyan-400">
            {PROFISSIONAL.titulo}
          </p>
          <a
            href={PROFISSIONAL.instagramUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2.5 inline-flex items-center gap-1.5 rounded-full border border-zinc-800 bg-zinc-950/80 px-3 py-1 text-xs text-zinc-300 hover:border-cyan-500/50 hover:text-cyan-300 transition"
          >
            <svg
              className="h-3.5 w-3.5 text-cyan-400"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
              <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
              <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
            </svg>
            {PROFISSIONAL.instagramHandle}
          </a>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-[11px] text-zinc-400">
            <span className="rounded-full border border-zinc-800/80 bg-zinc-950/70 px-2.5 py-1">
              Iniciante ao avançado
            </span>
            <span className="rounded-full border border-zinc-800/80 bg-zinc-950/70 px-2.5 py-1">
              Online &amp; Presencial
            </span>
            <span className="rounded-full border border-zinc-800/80 bg-zinc-950/70 px-2.5 py-1">
              Aprovação rápida
            </span>
          </div>
        </header>

        {/* Indicador de etapas */}
        <nav
          aria-label="Etapas do agendamento"
          className="mb-5 grid grid-cols-3 gap-2 text-center"
        >
          {[
            { num: '1', label: 'Serviço', done: step1Done },
            { num: '2', label: 'Data & Hora', done: step2Done },
            { num: '3', label: 'Seus Dados', done: step3Done },
          ].map((step) => (
            <div
              key={step.num}
              className={`rounded-xl border px-2 py-2 text-[11px] font-semibold transition-all duration-300 ${
                step.done
                  ? 'border-cyan-500/40 bg-cyan-500/10 text-cyan-300'
                  : 'border-zinc-800/80 bg-zinc-950/70 text-zinc-500'
              }`}
            >
              <span className="mr-1 opacity-75">{step.num}.</span>
              {step.label}
            </div>
          ))}
        </nav>

        <form
          onSubmit={handleSubmit}
          className="space-y-6 rounded-3xl border border-zinc-800/90 bg-zinc-950/85 backdrop-blur-xl p-5 sm:p-6 shadow-[0_20px_60px_rgba(0,0,0,0.65)]"
        >
          {/* ETAPA 1: Serviço + Opções animadas */}
          <section>
            <div className="flex items-center justify-between mb-2.5">
              <label className="flex items-center gap-2 text-sm font-semibold text-white">
                <Sparkles className="h-4 w-4 text-cyan-400" />
                Serviço
              </label>
              <span className="text-[11px] text-zinc-500">
                Sessão de {servicoAtual.duracaoMinutos} min
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {SERVICOS.map((item) => {
                const selected = servicoId === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => {
                      setServicoId(item.id);
                      setSubOpcao(item.opcoes[0]?.label ?? '');
                    }}
                    className={`focus-edi min-h-12 rounded-xl border py-3.5 px-3 text-center transition-[transform,background-color,border-color,color] duration-200 cursor-pointer ${
                      selected
                        ? 'border-cyan-400 bg-cyan-500/15 text-cyan-200 shadow-[0_0_20px_rgba(6,182,212,0.18)] scale-[1.01]'
                        : 'border-zinc-800 bg-black/70 text-zinc-300 hover:border-zinc-700 hover:text-white'
                    }`}
                  >
                    <span className="font-semibold text-sm tracking-wide">
                      {item.label}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Painel animado com sub-opções do serviço */}
            <div
              key={servicoAtual.id}
              className="animate-edi-down mt-3 rounded-2xl border border-cyan-500/20 bg-black/80 p-3.5"
            >
              <p className="text-[11px] font-medium text-zinc-400 mb-2.5">
                Escolha a opção de{' '}
                <span className="text-cyan-300 font-semibold">{servicoAtual.label}</span>:
              </p>
              <div
                className={`grid gap-2 ${
                  servicoAtual.opcoes.length >= 3
                    ? 'grid-cols-1 sm:grid-cols-3'
                    : 'grid-cols-2'
                }`}
              >
                {servicoAtual.opcoes.map((op) => {
                  const active = subOpcao === op.label;
                  return (
                    <button
                      key={op.label}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setSubOpcao(op.label)}
                      className={`focus-edi rounded-xl border px-3 py-2.5 text-left transition-[transform,background-color,border-color,color] duration-200 cursor-pointer ${
                        active
                          ? 'border-cyan-400 bg-cyan-500 text-black shadow-[0_0_16px_rgba(6,182,212,0.25)]'
                          : 'border-zinc-800 bg-zinc-950 text-zinc-300 hover:border-cyan-500/40'
                      }`}
                    >
                      <div className="text-xs font-bold leading-tight">{op.label}</div>
                      {op.detalhe && (
                        <div
                          className={`text-[10px] mt-0.5 truncate ${
                            active ? 'text-black/75 font-medium' : 'text-zinc-400'
                          }`}
                        >
                          {op.detalhe}
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
              {(() => {
                const opcaoAtiva = servicoAtual.opcoes.find((o) => o.label === subOpcao);
                if (!opcaoAtiva || (!opcaoAtiva.beneficio && !opcaoAtiva.instagramUrl)) {
                  return null;
                }
                return (
                  <div className="mt-3 pt-2.5 border-t border-zinc-900 flex flex-wrap items-center justify-between gap-2 text-[11px] text-zinc-400">
                    {opcaoAtiva.beneficio && (
                      <p className="leading-snug flex-1 min-w-[180px]">
                        {opcaoAtiva.beneficio}
                      </p>
                    )}
                    {opcaoAtiva.instagramUrl && (
                      <a
                        href={opcaoAtiva.instagramUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="focus-edi inline-flex items-center gap-1 font-semibold text-cyan-300 hover:text-cyan-200 whitespace-nowrap"
                      >
                        Ver unidade
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                    )}
                  </div>
                );
              })()}
            </div>
          </section>

          <hr className="border-zinc-900" />

          {/* ETAPA 2: Calendário interativo + horários */}
          <section>
            <div className="flex items-center justify-between mb-2.5">
              <label className="flex items-center gap-2 text-sm font-semibold text-white">
                <Calendar className="h-4 w-4 text-cyan-400" />
                Escolha a data
              </label>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={!podeVoltarMes}
                  onClick={() =>
                    mesAtual &&
                    setMesAtual(
                      new Date(mesAtual.getFullYear(), mesAtual.getMonth() - 1, 1)
                    )
                  }
                  aria-label="Mês anterior"
                  className="rounded-lg border border-zinc-800 bg-black p-1.5 text-zinc-300 hover:text-white hover:border-cyan-500/40 disabled:opacity-30 disabled:cursor-not-allowed transition"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <span className="text-xs font-semibold min-w-[114px] text-center text-zinc-200">
                  {mesAtual
                    ? `${MESES[mesAtual.getMonth()]} ${mesAtual.getFullYear()}`
                    : 'Carregando...'}
                </span>
                <button
                  type="button"
                  disabled={!podeAvancarMes}
                  onClick={() =>
                    mesAtual &&
                    setMesAtual(
                      new Date(mesAtual.getFullYear(), mesAtual.getMonth() + 1, 1)
                    )
                  }
                  aria-label="Próximo mês"
                  className="focus-edi min-h-10 min-w-10 flex items-center justify-center rounded-lg border border-zinc-800 bg-black text-zinc-300 hover:text-white hover:border-cyan-500/40 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="rounded-2xl border border-zinc-800 bg-black/80 p-3.5">
              <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold text-zinc-500 mb-2">
                {DIAS_SEMANA_CURTO.map((d) => (
                  <div key={d}>{d}</div>
                ))}
              </div>

              {carregandoAgenda ? (
                <div className="flex items-center justify-center py-10 text-xs text-zinc-400 gap-2">
                  <Loader2 className="h-4 w-4 animate-spin text-cyan-400" />
                  Carregando datas disponíveis...
                </div>
              ) : agendaError ? (
                <div
                  role="alert"
                  className="rounded-xl border border-red-500/35 bg-red-500/10 p-4 text-center space-y-2.5"
                >
                  <p className="text-xs text-red-200">{agendaError}</p>
                  <button
                    type="button"
                    onClick={carregarDisponibilidade}
                    className="focus-edi rounded-lg border border-cyan-500/40 bg-cyan-500/15 px-3 py-1.5 text-xs font-semibold text-cyan-300 hover:bg-cyan-500/25 transition-colors cursor-pointer"
                  >
                    Tentar novamente
                  </button>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-7 gap-1.5">
                    {diasDoMes.map((date, idx) => {
                      if (!date) return <div key={`empty-${idx}`} />;
                      const key = formatDateKey(date);
                      const disponivel = isDiaDisponivel(date);
                      const selecionado = diaSelecionado === key;
                      const isHoje = key === hojeKey;

                      return (
                        <button
                          key={key}
                          type="button"
                          disabled={!disponivel}
                          aria-pressed={selecionado}
                          aria-current={isHoje ? 'date' : undefined}
                          aria-label={`${formatDateKeyLabel(key)}, ${
                            disponivel ? 'disponível' : 'indisponível'
                          }`}
                          onClick={() => {
                            setDiaSelecionado(key);
                            setHoraSelecionada(null);
                            setError(null);
                          }}
                          className={`focus-edi relative h-11 rounded-xl text-xs font-semibold transition-[transform,background-color,border-color,color] duration-150 ${
                            selecionado
                              ? 'bg-cyan-500 text-black font-bold shadow-[0_0_16px_rgba(6,182,212,0.4)] scale-[1.04] cursor-pointer'
                              : disponivel
                              ? `bg-zinc-900/90 text-zinc-100 hover:bg-zinc-800 hover:text-cyan-300 border cursor-pointer ${
                                  isHoje
                                    ? 'border-cyan-500/60'
                                    : 'border-zinc-800/70 hover:border-cyan-500/40'
                                }`
                              : 'text-zinc-600 cursor-not-allowed'
                          }`}
                        >
                          {date.getDate()}
                          {isHoje && !selecionado && (
                            <span className="absolute bottom-1 left-1/2 -translate-x-1/2 h-1 w-1 rounded-full bg-cyan-400" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                  {mesSemDatasLivres && (
                    <div className="mt-3 rounded-xl border border-zinc-800 bg-zinc-950/70 p-3 text-center space-y-2">
                      <p className="text-xs text-zinc-400">
                        Nenhuma data disponível neste mês.
                      </p>
                      {podeAvancarMes && (
                        <button
                          type="button"
                          onClick={() =>
                            mesAtual &&
                            setMesAtual(
                              new Date(mesAtual.getFullYear(), mesAtual.getMonth() + 1, 1)
                            )
                          }
                          className="focus-edi rounded-lg border border-cyan-500/40 bg-cyan-500/10 px-3 py-1.5 text-xs font-semibold text-cyan-300 hover:bg-cyan-500/20 transition-colors cursor-pointer"
                        >
                          Ver próximo mês
                        </button>
                      )}
                    </div>
                  )}
                </>
              )}

              <div className="mt-3 pt-2.5 border-t border-zinc-900 flex items-center justify-center gap-4 text-[10px] text-zinc-500">
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded bg-zinc-800 border border-zinc-700" />
                  Disponível
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded bg-cyan-500" />
                  Selecionado
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded bg-zinc-950 border border-zinc-900" />
                  Indisponível
                </span>
              </div>
            </div>

            {/* Grade de horários agrupada por período */}
            {diaSelecionado && (
              <div
                key={diaSelecionado}
                className="animate-edi-down mt-4 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <label className="flex items-center gap-2 text-sm font-semibold text-white">
                    <Clock className="h-4 w-4 text-cyan-400" />
                    Horários livres
                  </label>
                  <span className="text-[11px] font-medium text-cyan-300">
                    {formatDateKeyLabel(diaSelecionado)}
                  </span>
                </div>

                {totalHorariosDisponiveis === 0 ? (
                  <div className="rounded-xl border border-zinc-800 bg-black/60 p-4 text-center text-xs text-zinc-400">
                    Nenhum horário disponível para esta data. Tente outro dia no calendário.
                  </div>
                ) : (
                  <div className="space-y-3 rounded-2xl border border-zinc-800 bg-black/70 p-3.5">
                    {[
                      { titulo: 'Manhã', slots: horariosPorPeriodo.manha },
                      { titulo: 'Tarde', slots: horariosPorPeriodo.tarde },
                      { titulo: 'Noite', slots: horariosPorPeriodo.noite },
                    ]
                      .filter((grupo) => grupo.slots.length > 0)
                      .map((grupo) => (
                        <div key={grupo.titulo}>
                          <div className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1.5">
                            {grupo.titulo}
                          </div>
                          <div className="grid grid-cols-4 gap-2">
                            {grupo.slots.map((hora) => {
                              const selected = horaSelecionada === hora;
                              return (
                                <button
                                  key={hora}
                                  type="button"
                                  onClick={() => {
                                    setHoraSelecionada(hora);
                                    setError(null);
                                  }}
                                  className={`rounded-xl border py-2 text-xs font-semibold transition-all duration-150 cursor-pointer ${
                                    selected
                                      ? 'border-cyan-400 bg-cyan-500 text-black font-bold shadow-[0_0_14px_rgba(6,182,212,0.35)]'
                                      : 'border-zinc-800 bg-zinc-950 text-zinc-200 hover:border-cyan-500/50 hover:text-cyan-300'
                                  }`}
                                >
                                  {hora}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                  </div>
                )}
              </div>
            )}
          </section>

          <hr className="border-zinc-900" />

          {/* ETAPA 3: Dados do Cliente */}
          <section className="space-y-4">
            <div>
              <label
                htmlFor="cliente-nome"
                className="flex items-center gap-2 text-sm font-medium text-zinc-200 mb-1.5"
              >
                <User className="h-4 w-4 text-cyan-400" />
                Nome completo
              </label>
              <input
                id="cliente-nome"
                type="text"
                required
                autoComplete="name"
                value={clienteNome}
                onChange={(e) => setClienteNome(e.target.value)}
                placeholder="Ex: João Silva"
                className="focus-edi w-full rounded-xl border border-zinc-800 bg-black px-3.5 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-cyan-400 transition-colors"
              />
            </div>

            <div>
              <label
                htmlFor="cliente-whatsapp"
                className="flex items-center gap-2 text-sm font-medium text-zinc-200 mb-1.5"
              >
                <Phone className="h-4 w-4 text-cyan-400" />
                WhatsApp
              </label>
              <input
                id="cliente-whatsapp"
                type="tel"
                required
                autoComplete="tel"
                inputMode="numeric"
                value={clienteWhatsapp}
                onChange={(e) => setClienteWhatsapp(formatPhoneBR(e.target.value))}
                placeholder="(81) 99999-9999"
                className="focus-edi w-full rounded-xl border border-zinc-800 bg-black px-3.5 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-cyan-400 transition-colors"
              />
            </div>

            <div>
              <label
                htmlFor="cliente-observacoes"
                className="flex items-center gap-2 text-sm font-medium text-zinc-200 mb-1.5"
              >
                <MessageSquare className="h-4 w-4 text-cyan-400" />
                Observações <span className="text-zinc-400 font-normal">(opcional)</span>
              </label>
              <textarea
                id="cliente-observacoes"
                rows={2}
                maxLength={500}
                value={observacoes}
                onChange={(e) => setObservacoes(e.target.value)}
                placeholder="Ex: Primeira aula, objetivo, lesão ou preferência..."
                className="focus-edi w-full rounded-xl border border-zinc-800 bg-black px-3.5 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-cyan-400 transition-colors resize-none"
              />
            </div>
          </section>

          {/* Resumo antes de enviar */}
          {diaSelecionado && horaSelecionada && (
            <div className="animate-edi-down rounded-2xl border border-cyan-500/30 bg-cyan-500/5 px-4 py-3 text-xs flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="text-zinc-400">Resumo: </span>
                <span className="font-semibold text-white">
                  {servicoId} — {subOpcao}
                </span>
              </div>
              <div className="font-semibold text-cyan-300">
                {formatDateKeyLabel(diaSelecionado)} às {horaSelecionada}
              </div>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="animate-edi-down rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-200"
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="focus-edi w-full flex items-center justify-center gap-2 rounded-xl bg-cyan-500 px-4 py-3.5 text-sm font-bold text-black hover:bg-cyan-400 active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed transition-[transform,background-color,opacity] shadow-[0_0_24px_rgba(6,182,212,0.28)] cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Enviando solicitação...
              </>
            ) : (
              'Solicitar Agendamento'
            )}
          </button>

          <p className="flex items-center justify-center gap-1.5 text-center text-[11px] text-zinc-400">
            <ShieldCheck className="h-3.5 w-3.5 text-cyan-400 shrink-0" aria-hidden="true" />
            Sem cobrança agora • Confirmação após aprovação do {PROFISSIONAL.nome.split(' ')[0]}
          </p>
        </form>

        <FaqSection />

        {/* Contato rápido em telas mobile (evita sobrepor o calendário) */}
        <div className="sm:hidden mt-4">
          <a
            href={PROFISSIONAL.instagramUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="focus-edi w-full min-h-11 inline-flex items-center justify-center gap-2 rounded-xl border border-cyan-500/35 bg-zinc-950/90 px-4 py-2.5 text-xs font-semibold text-cyan-300 hover:bg-zinc-900 transition-colors"
          >
            <MessageSquare className="h-4 w-4" aria-hidden="true" />
            Dúvidas? Fale com {PROFISSIONAL.nome.split(' ')[0]} no Direct
          </a>
        </div>

        {/* Rodapé discreto */}
        <footer className="mt-6 pb-4 flex items-center justify-between px-2 text-[11px] text-zinc-400">
          <span>Aprovação manual • Google Agenda</span>
          <Link
            href="/admin"
            className="focus-edi inline-flex items-center gap-1 hover:text-cyan-400 transition-colors"
          >
            <Lock className="h-3 w-3" />
            Área do Profissional
          </Link>
        </footer>
      </div>

      <FloatingContactButton />
    </main>
  );
}
