'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  ArrowLeft,
  CalendarCheck,
  CalendarOff,
  CalendarDays,
  CalendarRange,
  Check,
  Clock,
  Eye,
  EyeOff,
  Info,
  List,
  Loader2,
  LogOut,
  MessageCircle,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  NOMES_DIAS,
  PROFISSIONAL,
  buildWhatsAppUrl,
  contarSlotsDia,
  formatDateKey,
  formatDateKeyBR,
  type DataBloqueada,
  type DisponibilidadeDia,
} from '@/lib/constants';
import AgendaCalendarView from '@/components/AgendaCalendarView';
import type { Agendamento, AgendamentoStatus } from '@/lib/supabase';

const STORAGE_KEY = 'admin_password';

export default function AdminPage() {
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [aba, setAba] = useState<'AGENDAMENTOS' | 'DISPONIBILIDADE'>('AGENDAMENTOS');

  const [demoMode, setDemoMode] = useState(false);
  const [googleConfigured, setGoogleConfigured] = useState(false);
  const [agoraMs, setAgoraMs] = useState<number | null>(null);
  const [hojeKey, setHojeKey] = useState<string>('');

  const [agendamentos, setAgendamentos] = useState<Agendamento[]>([]);
  const [filtro, setFiltro] = useState<'TODOS' | AgendamentoStatus>('TODOS');
  const [visualizacao, setVisualizacao] = useState<'LISTA' | 'SEMANA' | 'MES'>('SEMANA');
  const [busca, setBusca] = useState('');
  const [loading, setLoading] = useState(false);
  const [actionId, setActionId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sucessoMsg, setSucessoMsg] = useState<string | null>(null);

  const [semanal, setSemanal] = useState<DisponibilidadeDia[]>([]);
  const [bloqueadas, setBloqueadas] = useState<DataBloqueada[]>([]);
  const [novaDataBloqueio, setNovaDataBloqueio] = useState('');
  const [novoMotivoBloqueio, setNovoMotivoBloqueio] = useState('');
  const [salvandoDisp, setSalvandoDisp] = useState(false);

  function showToast(message: string) {
    setSucessoMsg(message);
    setTimeout(() => {
      setSucessoMsg((prev) => (prev === message ? null : prev));
    }, 3500);
  }

  async function carregarDados(senha: string) {
    setLoading(true);
    setError(null);
    try {
      const [agRes, dispRes] = await Promise.all([
        fetch('/api/agendamentos', {
          headers: { 'x-admin-password': senha },
          cache: 'no-store',
        }),
        fetch('/api/disponibilidade', { cache: 'no-store' }),
      ]);

      const agData = await agRes.json();
      if (!agRes.ok) {
        if (agRes.status === 401) {
          sessionStorage.removeItem(STORAGE_KEY);
          setAuthenticated(false);
        }
        throw new Error(agData.error || 'Erro ao carregar agendamentos.');
      }

      const dispData = await dispRes.json();
      setAgendamentos(agData.agendamentos ?? []);
      setDemoMode(Boolean(agData.demo));
      setGoogleConfigured(Boolean(agData.googleCalendarConfigured));
      setSemanal(dispData.semanal ?? []);
      setBloqueadas(dispData.bloqueadas ?? []);
      setAuthenticated(true);
      const now = new Date();
      setAgoraMs(now.getTime());
      setHojeKey(formatDateKey(now));
      sessionStorage.setItem(STORAGE_KEY, senha);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro inesperado.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    const saved = sessionStorage.getItem(STORAGE_KEY);
    if (!saved) return;

    async function restoreSession(senha: string) {
      await Promise.resolve();
      if (!active) return;
      setPassword(senha);
      await carregarDados(senha);
    }

    void restoreSession(saved);
    return () => {
      active = false;
    };
  }, []);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    await carregarDados(password);
  }

  async function handleAcao(id: string, acao: 'APROVAR' | 'RECUSAR' | 'REABRIR') {
    setActionId(id);
    setError(null);
    try {
      const res = await fetch(`/api/agendamentos/${id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-password': password,
        },
        body: JSON.stringify({ acao }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Erro ao atualizar agendamento.');
      }
      setAgendamentos((prev) =>
        prev.map((item) => (item.id === id ? data.agendamento : item))
      );

      if (acao === 'APROVAR') {
        showToast(
          data.calendarSimulated
            ? 'Agendamento aprovado! (Evento simulado — configure o Google Agenda no .env.local)'
            : 'Agendamento aprovado e inserido no Google Agenda!'
        );
      } else if (acao === 'RECUSAR') {
        showToast('Agendamento recusado.');
      } else {
        showToast('Agendamento movido de volta para Pendente.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro inesperado.');
    } finally {
      setActionId(null);
    }
  }

  async function handleExcluir(id: string) {
    setActionId(id);
    setError(null);
    try {
      const res = await fetch(`/api/agendamentos/${id}`, {
        method: 'DELETE',
        headers: { 'x-admin-password': password },
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Erro ao excluir agendamento.');
      }
      setAgendamentos((prev) => prev.filter((item) => item.id !== id));
      setConfirmDeleteId(null);
      showToast('Agendamento excluído.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro inesperado.');
    } finally {
      setActionId(null);
    }
  }

  async function salvarDisponibilidadeSemanal() {
    setSalvandoDisp(true);
    setError(null);
    try {
      const res = await fetch('/api/disponibilidade', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-password': password,
        },
        body: JSON.stringify({ semanal }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erro ao salvar.');
      showToast('Horários semanais atualizados com sucesso!');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro inesperado.');
    } finally {
      setSalvandoDisp(false);
    }
  }

  async function bloquearData(e: React.FormEvent) {
    e.preventDefault();
    if (!novaDataBloqueio) return;
    setSalvandoDisp(true);
    setError(null);
    try {
      const res = await fetch('/api/disponibilidade', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-password': password,
        },
        body: JSON.stringify({
          bloquearData: { data: novaDataBloqueio, motivo: novoMotivoBloqueio },
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erro ao bloquear data.');
      setBloqueadas((prev) =>
        [
          ...prev.filter((b) => b.data !== novaDataBloqueio),
          { data: novaDataBloqueio, motivo: novoMotivoBloqueio.trim() || null },
        ].sort((a, b) => a.data.localeCompare(b.data))
      );
      setNovaDataBloqueio('');
      setNovoMotivoBloqueio('');
      showToast('Data bloqueada no calendário!');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro inesperado.');
    } finally {
      setSalvandoDisp(false);
    }
  }

  async function desbloquearData(dataStr: string) {
    setSalvandoDisp(true);
    setError(null);
    try {
      const res = await fetch('/api/disponibilidade', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-password': password,
        },
        body: JSON.stringify({ desbloquearData: dataStr }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erro ao desbloquear data.');
      setBloqueadas((prev) => prev.filter((b) => b.data !== dataStr));
      showToast('Data desbloqueada!');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro inesperado.');
    } finally {
      setSalvandoDisp(false);
    }
  }

  function handleLogout() {
    sessionStorage.removeItem(STORAGE_KEY);
    setPassword('');
    setAuthenticated(false);
    setAgendamentos([]);
  }

  const contadores = useMemo(() => {
    const agora = agoraMs ?? 0;
    const seteDias = agora + 7 * 24 * 60 * 60 * 1000;
    let pendentes = 0;
    let aprovados = 0;
    let recusados = 0;
    let proximos7 = 0;

    for (const a of agendamentos) {
      if (a.status === 'PENDENTE') pendentes++;
      else if (a.status === 'APROVADO') {
        aprovados++;
        if (agoraMs !== null) {
          const ts = new Date(a.data_inicio).getTime();
          if (ts >= agora && ts <= seteDias) proximos7++;
        }
      } else if (a.status === 'RECUSADO') recusados++;
    }

    return {
      pendentes,
      aprovados,
      recusados,
      proximos7,
      todos: agendamentos.length,
    };
  }, [agendamentos, agoraMs]);

  const filtrados = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    return agendamentos.filter((a) => {
      if (filtro !== 'TODOS' && a.status !== filtro) return false;
      if (!termo) return true;
      return (
        a.cliente_nome.toLowerCase().includes(termo) ||
        a.cliente_whatsapp.toLowerCase().includes(termo) ||
        a.servico.toLowerCase().includes(termo)
      );
    });
  }, [agendamentos, filtro, busca]);

  function montarMensagemWhatsApp(item: Agendamento): string {
    const dataFmt = new Date(item.data_inicio).toLocaleString('pt-BR', {
      dateStyle: 'short',
      timeStyle: 'short',
    });
    if (item.status === 'APROVADO') {
      return `Fala ${item.cliente_nome}! Seu agendamento de ${item.servico} para ${dataFmt} está CONFIRMADO! Te aguardo.`;
    }
    if (item.status === 'RECUSADO') {
      return `Olá ${item.cliente_nome}, infelizmente não vou conseguir atender seu pedido de ${item.servico} em ${dataFmt}. Podemos ver outro horário?`;
    }
    return `Olá ${item.cliente_nome}! Recebi sua solicitação de ${item.servico} para ${dataFmt}. Já estou confirmando minha agenda!`;
  }

  if (!authenticated) {
    return (
      <main className="bg-edi-canvas min-h-dvh text-zinc-100 flex items-center justify-center p-4">
        <div className="animate-edi-up w-full max-w-sm">
          <form
            onSubmit={handleLogin}
            className="space-y-5 rounded-3xl border border-zinc-800/90 bg-zinc-950/90 backdrop-blur-xl p-7 shadow-[0_20px_60px_rgba(0,0,0,0.7)]"
          >
            <div className="text-center">
              <Image
                src={PROFISSIONAL.logoPath}
                alt="Logo EDI"
                width={64}
                height={64}
                priority
                className="mx-auto mb-3 h-16 w-16 rounded-full object-cover border border-cyan-500/30 shadow-[0_0_20px_rgba(6,182,212,0.18)]"
              />
              <h1 className="text-xl font-bold text-white">Painel do Profissional</h1>
              <p className="mt-1 text-xs text-zinc-400">
                Digite a senha para gerenciar agendamentos e disponibilidade.
              </p>
            </div>

            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Senha de acesso"
                className="w-full rounded-xl border border-zinc-800 bg-black px-3.5 py-3 pr-10 text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400/30 focus:outline-none transition"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-200 transition"
                aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>

            {error && (
              <div className="animate-edi-down rounded-xl border border-red-500/40 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-300">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-cyan-500 px-4 py-3 text-sm font-bold text-black hover:bg-cyan-400 disabled:opacity-50 transition shadow-[0_0_20px_rgba(6,182,212,0.25)] cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Verificando...
                </>
              ) : (
                'Entrar no Painel'
              )}
            </button>
          </form>

          <div className="mt-4 text-center">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs text-zinc-500 hover:text-cyan-400 transition"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Voltar para a página de agendamento
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="bg-edi-canvas min-h-dvh text-zinc-100 py-8 px-4">
      <div className="mx-auto max-w-5xl animate-edi-up">
        {/* Header */}
        <header className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-3">
            <Image
              src={PROFISSIONAL.logoPath}
              alt="Logo EDI"
              width={44}
              height={44}
              className="h-11 w-11 rounded-full object-cover border border-cyan-500/30"
            />
            <div>
              <h1 className="text-xl font-bold text-white leading-tight">
                Painel {PROFISSIONAL.nome}
              </h1>
              <p className="text-xs text-zinc-400">
                Aprove pedidos, chame no WhatsApp e controle seus dias livres
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/"
              className="flex items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-950/90 px-3 py-2 text-xs font-medium text-zinc-300 hover:border-cyan-500/40 hover:text-white transition"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Ver página pública
            </Link>
            <button
              onClick={() => carregarDados(password)}
              disabled={loading}
              className="flex items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-950/90 px-3 py-2 text-xs font-medium hover:border-cyan-500/40 transition cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              Atualizar
            </button>
            <button
              onClick={handleLogout}
              className="flex items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-950/90 px-3 py-2 text-xs font-medium text-zinc-400 hover:text-red-300 hover:border-red-500/30 transition cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sair
            </button>
          </div>
        </header>

        {/* Aviso de modo demonstração / integrações */}
        {(demoMode || !googleConfigured) && (
          <div className="mb-5 flex items-start gap-2.5 rounded-2xl border border-cyan-500/25 bg-cyan-500/5 px-4 py-3 text-xs text-cyan-200/90">
            <Info className="h-4 w-4 text-cyan-400 shrink-0 mt-0.5" />
            <div>
              {demoMode && (
                <span>
                  <strong>Modo Preview Local:</strong> os dados estão salvos em{' '}
                  <code className="text-cyan-300">data/demo-store.json</code>.{' '}
                </span>
              )}
              {!googleConfigured && (
                <span>
                  <strong>Google Agenda ainda não conectado:</strong> aprovações simulam o ID
                  do evento até você preencher as credenciais no{' '}
                  <code className="text-cyan-300">.env.local</code>.
                </span>
              )}
            </div>
          </div>
        )}

        {/* KPIs */}
        <section className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
          {[
            {
              label: 'Pendentes',
              value: contadores.pendentes,
              accent: 'text-amber-300 border-amber-500/25 bg-amber-500/5',
              targetFilter: 'PENDENTE' as const,
            },
            {
              label: 'Aprovados',
              value: contadores.aprovados,
              accent: 'text-cyan-300 border-cyan-500/25 bg-cyan-500/5',
              targetFilter: 'APROVADO' as const,
            },
            {
              label: 'Próximos 7 dias',
              value: contadores.proximos7,
              accent: 'text-emerald-300 border-emerald-500/25 bg-emerald-500/5',
              targetFilter: 'APROVADO' as const,
            },
            {
              label: 'Recusados',
              value: contadores.recusados,
              accent: 'text-red-300 border-red-500/25 bg-red-500/5',
              targetFilter: 'RECUSADO' as const,
            },
          ].map((kpi) => (
            <button
              key={kpi.label}
              type="button"
              onClick={() => {
                setAba('AGENDAMENTOS');
                setFiltro(kpi.targetFilter);
              }}
              className={`rounded-2xl border p-4 text-left transition hover:scale-[1.01] cursor-pointer ${kpi.accent}`}
            >
              <div className="text-2xl font-bold tracking-tight">{kpi.value}</div>
              <div className="text-[11px] font-medium opacity-80 mt-0.5">{kpi.label}</div>
            </button>
          ))}
        </section>

        {/* Abas principais */}
        <div className="flex gap-2 mb-5 border-b border-zinc-800/80 pb-3">
          <button
            onClick={() => setAba('AGENDAMENTOS')}
            className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition cursor-pointer ${
              aba === 'AGENDAMENTOS'
                ? 'bg-cyan-500 text-black shadow-[0_0_18px_rgba(6,182,212,0.25)]'
                : 'bg-zinc-950 text-zinc-400 border border-zinc-800 hover:text-white'
            }`}
          >
            <CalendarCheck className="h-4 w-4" />
            Agendamentos
          </button>
          <button
            onClick={() => setAba('DISPONIBILIDADE')}
            className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition cursor-pointer ${
              aba === 'DISPONIBILIDADE'
                ? 'bg-cyan-500 text-black shadow-[0_0_18px_rgba(6,182,212,0.25)]'
                : 'bg-zinc-950 text-zinc-400 border border-zinc-800 hover:text-white'
            }`}
          >
            <Clock className="h-4 w-4" />
            Disponibilidade
          </button>
        </div>

        {error && (
          <div className="animate-edi-down mb-4 rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-300">
            {error}
          </div>
        )}

        {sucessoMsg && (
          <div className="animate-edi-down mb-4 rounded-xl border border-cyan-500/40 bg-cyan-500/10 px-4 py-3 text-sm text-cyan-200">
            {sucessoMsg}
          </div>
        )}

        {aba === 'AGENDAMENTOS' ? (
          <>
            {/* Filtros + Seletor de visualização + Busca */}
            <div className="flex flex-col gap-3 mb-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      { key: 'TODOS', label: 'Todos', count: contadores.todos },
                      { key: 'PENDENTE', label: 'Pendentes', count: contadores.pendentes },
                      { key: 'APROVADO', label: 'Aprovados', count: contadores.aprovados },
                      { key: 'RECUSADO', label: 'Recusados', count: contadores.recusados },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.key}
                      onClick={() => setFiltro(tab.key)}
                      className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                        filtro === tab.key
                          ? 'bg-cyan-500 text-black'
                          : 'bg-zinc-950 text-zinc-400 hover:text-zinc-200 border border-zinc-800'
                      }`}
                    >
                      {tab.label} ({tab.count})
                    </button>
                  ))}
                </div>

                {/* Alternância Lista / Semana / Mês */}
                <div className="inline-flex rounded-xl border border-zinc-800 bg-zinc-950 p-1">
                  {(
                    [
                      { key: 'LISTA', label: 'Lista', Icon: List },
                      { key: 'SEMANA', label: 'Semana', Icon: CalendarRange },
                      { key: 'MES', label: 'Mês', Icon: CalendarDays },
                    ] as const
                  ).map(({ key, label, Icon }) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setVisualizacao(key)}
                      className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                        visualizacao === key
                          ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                          : 'text-zinc-400 hover:text-zinc-200 border border-transparent'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="relative w-full sm:w-72">
                <Search className="h-4 w-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={busca}
                  onChange={(e) => setBusca(e.target.value)}
                  placeholder="Buscar nome, WhatsApp ou serviço..."
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-950 pl-9 pr-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-600 focus:border-cyan-500 focus:outline-none"
                />
              </div>
            </div>

            {visualizacao !== 'LISTA' ? (
              <AgendaCalendarView
                mode={visualizacao}
                agendamentos={filtrados}
                hojeKey={hojeKey}
                actionId={actionId}
                confirmDeleteId={confirmDeleteId}
                onSetConfirmDeleteId={setConfirmDeleteId}
                onAcao={handleAcao}
                onExcluir={handleExcluir}
                getWhatsAppUrl={(item) =>
                  buildWhatsAppUrl(item.cliente_whatsapp, montarMensagemWhatsApp(item))
                }
              />
            ) : filtrados.length === 0 ? (
              <div className="rounded-2xl border border-zinc-800 bg-zinc-950/70 p-12 text-center text-sm text-zinc-400">
                Nenhum agendamento encontrado nesta visualização.
              </div>
            ) : (
              <div className="space-y-3">
                {filtrados.map((item) => {
                  const dataFormatada = new Date(item.data_inicio).toLocaleString('pt-BR', {
                    weekday: 'short',
                    day: '2-digit',
                    month: '2-digit',
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  });
                  const isPending = item.status === 'PENDENTE';
                  const isBusy = actionId === item.id;
                  const confirmingDelete = confirmDeleteId === item.id;
                  const isSimulatedEvent = item.google_event_id?.startsWith('demo_');

                  return (
                    <div
                      key={item.id}
                      className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 rounded-2xl border border-zinc-800/90 bg-zinc-950/85 p-4 hover:border-zinc-700 transition"
                    >
                      <div className="space-y-1.5 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-white text-sm">
                            {item.cliente_nome}
                          </span>
                          <span className="rounded-full bg-zinc-900 border border-zinc-800 px-2.5 py-0.5 text-[11px] font-medium text-cyan-300">
                            {item.servico}
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold tracking-wide ${
                              item.status === 'APROVADO'
                                ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                                : item.status === 'RECUSADO'
                                ? 'bg-red-500/15 text-red-300 border border-red-500/30'
                                : 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                            }`}
                          >
                            {item.status}
                          </span>
                          {item.status === 'APROVADO' && item.google_event_id && (
                            <span className="rounded-full bg-zinc-900 border border-zinc-800 px-2 py-0.5 text-[10px] text-zinc-400">
                              {isSimulatedEvent
                                ? 'Agenda (simulado)'
                                : 'Google Agenda OK'}
                            </span>
                          )}
                        </div>

                        <div className="text-xs text-zinc-400 capitalize">
                          {dataFormatada} • WhatsApp: {item.cliente_whatsapp}
                        </div>

                        {item.observacoes && (
                          <p className="text-xs text-zinc-500 italic">
                            &ldquo;{item.observacoes}&rdquo;
                          </p>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <a
                          href={buildWhatsAppUrl(
                            item.cliente_whatsapp,
                            montarMensagemWhatsApp(item)
                          )}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-1.5 rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-3 py-2 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/20 transition"
                        >
                          <MessageCircle className="h-3.5 w-3.5" />
                          WhatsApp
                        </a>

                        {isPending && (
                          <>
                            <button
                              onClick={() => handleAcao(item.id, 'APROVAR')}
                              disabled={isBusy}
                              className="flex items-center gap-1.5 rounded-xl bg-cyan-500 px-3.5 py-2 text-xs font-bold text-black hover:bg-cyan-400 disabled:opacity-50 transition cursor-pointer"
                            >
                              {isBusy ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <Check className="h-3.5 w-3.5" />
                              )}
                              Aprovar
                            </button>
                            <button
                              onClick={() => handleAcao(item.id, 'RECUSAR')}
                              disabled={isBusy}
                              className="flex items-center gap-1.5 rounded-xl border border-red-500/40 bg-red-500/10 px-3.5 py-2 text-xs font-semibold text-red-300 hover:bg-red-500/20 disabled:opacity-50 transition cursor-pointer"
                            >
                              <X className="h-3.5 w-3.5" />
                              Recusar
                            </button>
                          </>
                        )}

                        {!isPending && (
                          <button
                            onClick={() => handleAcao(item.id, 'REABRIR')}
                            disabled={isBusy}
                            className="flex items-center gap-1.5 rounded-xl border border-zinc-800 bg-black px-3 py-2 text-xs font-medium text-zinc-300 hover:border-cyan-500/40 hover:text-white disabled:opacity-50 transition cursor-pointer"
                            title="Mover para pendente"
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                            Reabrir
                          </button>
                        )}

                        {confirmingDelete ? (
                          <div className="flex items-center gap-1.5">
                            <button
                              onClick={() => handleExcluir(item.id)}
                              disabled={isBusy}
                              className="rounded-xl bg-red-500 px-3 py-2 text-xs font-bold text-white hover:bg-red-400 transition cursor-pointer"
                            >
                              Confirmar
                            </button>
                            <button
                              onClick={() => setConfirmDeleteId(null)}
                              className="rounded-xl border border-zinc-800 px-2.5 py-2 text-xs text-zinc-400 hover:text-white cursor-pointer"
                            >
                              Cancelar
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => setConfirmDeleteId(item.id)}
                            disabled={isBusy}
                            className="rounded-xl border border-zinc-800 bg-black p-2 text-zinc-500 hover:text-red-400 hover:border-red-500/30 transition cursor-pointer"
                            title="Excluir agendamento"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        ) : (
          <div className="grid gap-6 md:grid-cols-2">
            {/* Horários Semanais */}
            <section className="rounded-2xl border border-zinc-800 bg-zinc-950/90 p-5 space-y-4">
              <div>
                <div className="flex items-center gap-2 font-bold text-sm text-white">
                  <Clock className="h-4 w-4 text-cyan-400" />
                  Dias e Horários da Semana
                </div>
                <p className="text-[11px] text-zinc-500 mt-0.5">
                  Ative os dias de atendimento e defina a janela de horários (sessões de 1h).
                </p>
              </div>

              <div className="space-y-2.5">
                {semanal.map((dia) => {
                  const totalSlots = contarSlotsDia(dia);
                  return (
                    <div
                      key={dia.dia_semana}
                      className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3 transition ${
                        dia.ativo
                          ? 'border-zinc-800 bg-black'
                          : 'border-zinc-900 bg-zinc-950/40 opacity-65'
                      }`}
                    >
                      <label className="flex items-center gap-2.5 text-xs font-semibold cursor-pointer">
                        <input
                          type="checkbox"
                          checked={dia.ativo}
                          onChange={(e) =>
                            setSemanal((prev) =>
                              prev.map((item) =>
                                item.dia_semana === dia.dia_semana
                                  ? { ...item, ativo: e.target.checked }
                                  : item
                              )
                            )
                          }
                          className="h-4 w-4 rounded accent-cyan-500"
                        />
                        <span>{NOMES_DIAS[dia.dia_semana]}</span>
                        {dia.ativo && (
                          <span className="text-[10px] font-normal text-cyan-400">
                            ({totalSlots} vagas)
                          </span>
                        )}
                      </label>

                      <div className="flex items-center gap-1.5">
                        <input
                          type="time"
                          disabled={!dia.ativo}
                          value={dia.hora_inicio}
                          onChange={(e) =>
                            setSemanal((prev) =>
                              prev.map((item) =>
                                item.dia_semana === dia.dia_semana
                                  ? { ...item, hora_inicio: e.target.value }
                                  : item
                              )
                            )
                          }
                          className="rounded-lg border border-zinc-800 bg-zinc-950 px-2 py-1 text-xs disabled:opacity-40 focus:border-cyan-500 focus:outline-none"
                        />
                        <span className="text-[11px] text-zinc-500">às</span>
                        <input
                          type="time"
                          disabled={!dia.ativo}
                          value={dia.hora_fim}
                          onChange={(e) =>
                            setSemanal((prev) =>
                              prev.map((item) =>
                                item.dia_semana === dia.dia_semana
                                  ? { ...item, hora_fim: e.target.value }
                                  : item
                              )
                            )
                          }
                          className="rounded-lg border border-zinc-800 bg-zinc-950 px-2 py-1 text-xs disabled:opacity-40 focus:border-cyan-500 focus:outline-none"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              <button
                onClick={salvarDisponibilidadeSemanal}
                disabled={salvandoDisp}
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-cyan-500 py-3 text-xs font-bold text-black hover:bg-cyan-400 disabled:opacity-50 transition cursor-pointer"
              >
                {salvandoDisp ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                {salvandoDisp ? 'Salvando...' : 'Salvar Horários Semanais'}
              </button>
            </section>

            {/* Bloquear Datas Específicas */}
            <section className="rounded-2xl border border-zinc-800 bg-zinc-950/90 p-5 space-y-4">
              <div>
                <div className="flex items-center gap-2 font-bold text-sm text-white">
                  <CalendarOff className="h-4 w-4 text-cyan-400" />
                  Bloquear Datas (Folgas / Feriados)
                </div>
                <p className="text-[11px] text-zinc-500 mt-0.5">
                  Datas bloqueadas ficam cinzas e indisponíveis no calendário dos alunos.
                </p>
              </div>

              <form onSubmit={bloquearData} className="space-y-3">
                <input
                  type="date"
                  required
                  value={novaDataBloqueio}
                  onChange={(e) => setNovaDataBloqueio(e.target.value)}
                  className="w-full rounded-xl border border-zinc-800 bg-black px-3.5 py-2.5 text-xs text-zinc-100 focus:border-cyan-500 focus:outline-none"
                />
                <input
                  type="text"
                  value={novoMotivoBloqueio}
                  onChange={(e) => setNovoMotivoBloqueio(e.target.value)}
                  placeholder="Motivo (opcional, ex: Viagem, Feriado)"
                  className="w-full rounded-xl border border-zinc-800 bg-black px-3.5 py-2.5 text-xs text-zinc-100 placeholder:text-zinc-600 focus:border-cyan-500 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={salvandoDisp}
                  className="w-full rounded-xl border border-cyan-500/40 bg-cyan-500/10 py-2.5 text-xs font-bold text-cyan-300 hover:bg-cyan-500/20 disabled:opacity-50 transition cursor-pointer"
                >
                  Bloquear Data
                </button>
              </form>

              <div className="space-y-2 pt-2 border-t border-zinc-900">
                {bloqueadas.length === 0 ? (
                  <p className="text-xs text-zinc-500 py-4 text-center">
                    Nenhuma data bloqueada no momento.
                  </p>
                ) : (
                  bloqueadas.map((b) => (
                    <div
                      key={b.data}
                      className="flex items-center justify-between rounded-xl border border-zinc-800 bg-black px-3.5 py-2.5 text-xs"
                    >
                      <div>
                        <span className="font-semibold text-zinc-200">
                          {formatDateKeyBR(b.data)}
                        </span>
                        {b.motivo && (
                          <span className="ml-2 text-zinc-500">• {b.motivo}</span>
                        )}
                      </div>
                      <button
                        onClick={() => desbloquearData(b.data)}
                        className="text-red-400 hover:text-red-300 p-1 cursor-pointer"
                        title="Desbloquear"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </section>
          </div>
        )}
      </div>
    </main>
  );
}
