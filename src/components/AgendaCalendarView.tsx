'use client';

import { useMemo, useState } from 'react';
import {
  Calendar as CalendarIcon,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Loader2,
  MessageCircle,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import {
  DIAS_SEMANA_CURTO,
  MESES,
  formatDateKey,
  formatDateKeyLabel,
} from '@/lib/constants';
import type { Agendamento, AgendamentoStatus } from '@/lib/supabase';

interface AgendaCalendarViewProps {
  mode: 'SEMANA' | 'MES';
  agendamentos: Agendamento[];
  hojeKey: string;
  actionId: string | null;
  confirmDeleteId: string | null;
  onSetConfirmDeleteId: (id: string | null) => void;
  onAcao: (id: string, acao: 'APROVAR' | 'RECUSAR' | 'REABRIR') => void;
  onExcluir: (id: string) => void;
  getWhatsAppUrl: (item: Agendamento) => string;
}

function startOfWeek(date: Date): Date {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  d.setDate(d.getDate() - d.getDay()); // Começa no Domingo
  return d;
}

function formatTimeHHMM(iso: string): string {
  const d = new Date(iso);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

function statusChipClasses(status: AgendamentoStatus): string {
  if (status === 'APROVADO') {
    return 'border-emerald-500/35 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25';
  }
  if (status === 'RECUSADO') {
    return 'border-red-500/35 bg-red-500/15 text-red-200 hover:bg-red-500/25';
  }
  return 'border-amber-500/35 bg-amber-500/15 text-amber-200 hover:bg-amber-500/25';
}

function statusDotClass(status: AgendamentoStatus): string {
  if (status === 'APROVADO') return 'bg-emerald-400';
  if (status === 'RECUSADO') return 'bg-red-400';
  return 'bg-amber-400';
}

export default function AgendaCalendarView({
  mode,
  agendamentos,
  hojeKey,
  actionId,
  confirmDeleteId,
  onSetConfirmDeleteId,
  onAcao,
  onExcluir,
  getWhatsAppUrl,
}: AgendaCalendarViewProps) {
  const [userRefDate, setUserRefDate] = useState<Date | null>(null);
  const [selectedDayKey, setSelectedDayKey] = useState<string>(hojeKey);

  const refDate = useMemo(() => {
    if (userRefDate) return userRefDate;
    if (!hojeKey) return null;
    const [y, m, d] = hojeKey.split('-').map(Number);
    return y && m && d ? new Date(y, m - 1, d) : null;
  }, [userRefDate, hojeKey]);

  // Agrupa agendamentos por YYYY-MM-DD (horário local) ordenados por horário
  const porDia = useMemo(() => {
    const map = new Map<string, Agendamento[]>();
    for (const item of agendamentos) {
      const key = formatDateKey(new Date(item.data_inicio));
      const lista = map.get(key) ?? [];
      lista.push(item);
      map.set(key, lista);
    }
    for (const [k, lista] of map.entries()) {
      lista.sort(
        (a, b) => new Date(a.data_inicio).getTime() - new Date(b.data_inicio).getTime()
      );
      map.set(k, lista);
    }
    return map;
  }, [agendamentos]);

  const weekDays = useMemo(() => {
    if (!refDate) return [];
    const start = startOfWeek(refDate);
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
      return d;
    });
  }, [refDate]);

  const monthCells = useMemo(() => {
    if (!refDate) return [];
    const ano = refDate.getFullYear();
    const mes = refDate.getMonth();
    const firstWeekday = new Date(ano, mes, 1).getDay();
    const totalDays = new Date(ano, mes + 1, 0).getDate();
    const cells: (Date | null)[] = [];
    for (let i = 0; i < firstWeekday; i++) cells.push(null);
    for (let d = 1; d <= totalDays; d++) cells.push(new Date(ano, mes, d));
    return cells;
  }, [refDate]);

  function navigate(direction: -1 | 1) {
    if (!refDate) return;
    if (mode === 'SEMANA') {
      setUserRefDate(
        new Date(refDate.getFullYear(), refDate.getMonth(), refDate.getDate() + direction * 7)
      );
      return;
    }
    setUserRefDate(new Date(refDate.getFullYear(), refDate.getMonth() + direction, 1));
  }

  function goToday() {
    if (!hojeKey) return;
    const [y, m, d] = hojeKey.split('-').map(Number);
    setUserRefDate(new Date(y, m - 1, d));
    setSelectedDayKey(hojeKey);
  }

  const periodLabel = useMemo(() => {
    if (!refDate) return 'Carregando...';
    if (mode === 'MES') {
      return `${MESES[refDate.getMonth()]} ${refDate.getFullYear()}`;
    }
    if (weekDays.length < 7) return 'Carregando...';
    const start = weekDays[0];
    const end = weekDays[6];
    const fmt = (d: Date) =>
      `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
    return `${fmt(start)} – ${fmt(end)} • ${end.getFullYear()}`;
  }, [mode, refDate, weekDays]);

  const periodTotal = useMemo(() => {
    const targetDays =
      mode === 'SEMANA'
        ? weekDays
        : monthCells.filter((d): d is Date => d !== null);
    return targetDays.reduce(
      (acc, d) => acc + (porDia.get(formatDateKey(d))?.length ?? 0),
      0
    );
  }, [mode, weekDays, monthCells, porDia]);

  const activeDayKey = selectedDayKey || hojeKey;
  const selectedDayBookings = porDia.get(activeDayKey) ?? [];

  return (
    <div className="space-y-4 animate-edi-down">
      {/* Barra de navegação do calendário */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-800 bg-zinc-950/90 px-4 py-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigate(-1)}
            aria-label={mode === 'SEMANA' ? 'Semana anterior' : 'Mês anterior'}
            className="focus-edi min-h-11 min-w-11 flex items-center justify-center rounded-xl border border-zinc-800 bg-black text-zinc-300 hover:border-cyan-500/40 hover:text-white transition-colors cursor-pointer"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => navigate(1)}
            aria-label={mode === 'SEMANA' ? 'Próxima semana' : 'Próximo mês'}
            className="focus-edi min-h-11 min-w-11 flex items-center justify-center rounded-xl border border-zinc-800 bg-black text-zinc-300 hover:border-cyan-500/40 hover:text-white transition-colors cursor-pointer"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
          <div className="ml-1">
            <h2 className="text-sm sm:text-base font-bold text-white leading-tight">
              {periodLabel}
            </h2>
            <p className="text-xs text-zinc-400">
              {periodTotal}{' '}
              {periodTotal === 1 ? 'agendamento neste período' : 'agendamentos neste período'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="hidden sm:flex items-center gap-3 text-[10px] text-zinc-400">
            <span className="flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-amber-400" />
              Pendente
            </span>
            <span className="flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              Aprovado
            </span>
            <span className="flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-red-400" />
              Recusado
            </span>
          </div>
          <button
            type="button"
            onClick={goToday}
            className="rounded-xl border border-cyan-500/35 bg-cyan-500/10 px-3 py-1.5 text-xs font-semibold text-cyan-300 hover:bg-cyan-500/20 transition cursor-pointer"
          >
            Hoje
          </button>
        </div>
      </div>

      {/* VISUALIZAÇÃO DE SEMANA */}
      {mode === 'SEMANA' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 xl:grid-cols-7 gap-2.5">
          {weekDays.map((day) => {
            const key = formatDateKey(day);
            const items = porDia.get(key) ?? [];
            const isHoje = key === hojeKey;
            const isSelected = key === activeDayKey;

            return (
              <button
                key={key}
                type="button"
                aria-pressed={isSelected}
                aria-current={isHoje ? 'date' : undefined}
                onClick={() => setSelectedDayKey(key)}
                className={`focus-edi rounded-2xl border p-3 text-left flex flex-col min-h-[170px] transition-colors cursor-pointer ${
                  isSelected
                    ? 'border-cyan-400 bg-cyan-500/5 shadow-[0_0_20px_rgba(6,182,212,0.12)]'
                    : isHoje
                    ? 'border-cyan-500/40 bg-zinc-950/90 hover:border-cyan-400/70'
                    : 'border-zinc-800/90 bg-zinc-950/80 hover:border-zinc-700'
                }`}
              >
                <div className="flex w-full items-center justify-between gap-2 pb-2 mb-2 border-b border-zinc-900">
                  <div>
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                      {DIAS_SEMANA_CURTO[day.getDay()]}
                    </div>
                    <div
                      className={`text-base font-bold leading-none mt-0.5 ${
                        isHoje ? 'text-cyan-300' : 'text-white'
                      }`}
                    >
                      {String(day.getDate()).padStart(2, '0')}
                    </div>
                  </div>

                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      items.length > 0
                        ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30'
                        : 'bg-zinc-900 text-zinc-400'
                    }`}
                  >
                    {items.length}
                  </span>
                </div>

                {items.length === 0 ? (
                  <div className="flex-1 flex items-center justify-center text-xs text-zinc-500 w-full">
                    Livre
                  </div>
                ) : (
                  <div className="space-y-1.5 w-full">
                    {items.map((item) => (
                      <div
                        key={item.id}
                        className={`rounded-xl border px-2 py-1.5 text-[11px] transition-colors ${statusChipClasses(
                          item.status
                        )}`}
                      >
                        <div className="flex items-center justify-between gap-1 font-bold">
                          <span className="inline-flex items-center gap-1">
                            <Clock className="h-3 w-3 opacity-80" />
                            {formatTimeHHMM(item.data_inicio)}
                          </span>
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${statusDotClass(item.status)}`}
                          />
                        </div>
                        <div className="truncate font-medium mt-0.5">
                          {item.cliente_nome}
                        </div>
                        <div className="truncate text-[10px] opacity-80">
                          {item.servico}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      ) : (
        /* VISUALIZAÇÃO DE MÊS */
        <div className="rounded-2xl border border-zinc-800/90 bg-zinc-950/90 p-2.5 sm:p-4">
          <div className="grid grid-cols-7 gap-1 sm:gap-2 text-center text-[11px] font-semibold text-zinc-500 mb-2">
            {DIAS_SEMANA_CURTO.map((d) => (
              <div key={d} className="py-1">
                {d}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1 sm:gap-2">
            {monthCells.map((day, idx) => {
              if (!day) {
                return (
                  <div
                    key={`empty-${idx}`}
                    className="min-h-[72px] sm:min-h-[108px] rounded-xl bg-black/30"
                  />
                );
              }
              const key = formatDateKey(day);
              const items = porDia.get(key) ?? [];
              const isHoje = key === hojeKey;
              const isSelected = key === activeDayKey;
              const visibleItems = items.slice(0, 3);
              const extraCount = items.length - visibleItems.length;

              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setSelectedDayKey(key)}
                  className={`min-h-[72px] sm:min-h-[108px] rounded-xl border p-1.5 sm:p-2 text-left flex flex-col transition cursor-pointer ${
                    isSelected
                      ? 'border-cyan-400 bg-cyan-500/10 shadow-[0_0_16px_rgba(6,182,212,0.16)]'
                      : isHoje
                      ? 'border-cyan-500/50 bg-black hover:border-cyan-400'
                      : items.length > 0
                      ? 'border-zinc-800 bg-black/90 hover:border-zinc-600'
                      : 'border-zinc-900 bg-black/50 hover:border-zinc-800'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 mb-1">
                    <span
                      className={`text-xs font-bold leading-none ${
                        isHoje ? 'text-cyan-300' : 'text-zinc-200'
                      }`}
                    >
                      {day.getDate()}
                    </span>
                    {items.length > 0 && (
                      <span className="rounded-full bg-cyan-500/20 border border-cyan-500/35 px-1.5 py-0.5 text-[10px] font-bold leading-none text-cyan-300">
                        {items.length}
                      </span>
                    )}
                  </div>

                  {items.length > 0 && (
                    <div className="space-y-1 mt-auto w-full">
                      {/* No mobile mostra bolinhas/resumo compacto; no desktop mostra horários */}
                      <div className="flex sm:hidden flex-wrap gap-1 pt-1">
                        {items.slice(0, 4).map((item) => (
                          <span
                            key={item.id}
                            className={`h-1.5 w-1.5 rounded-full ${statusDotClass(item.status)}`}
                          />
                        ))}
                      </div>

                      <div className="hidden sm:flex flex-col gap-1">
                        {visibleItems.map((item) => (
                          <div
                            key={item.id}
                            className={`truncate rounded-md border px-1.5 py-0.5 text-[10px] font-semibold leading-tight ${statusChipClasses(
                              item.status
                            )}`}
                            title={`${formatTimeHHMM(item.data_inicio)} — ${item.cliente_nome} (${item.servico})`}
                          >
                            {formatTimeHHMM(item.data_inicio)} {item.cliente_nome.split(' ')[0]}
                          </div>
                        ))}
                        {extraCount > 0 && (
                          <div className="text-[10px] font-medium text-cyan-400 pl-0.5">
                            +{extraCount} mais
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Detalhes do dia selecionado */}
      <section className="rounded-2xl border border-zinc-800/90 bg-zinc-950/90 p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-zinc-900">
          <div className="flex items-center gap-2">
            <CalendarIcon className="h-4 w-4 text-cyan-400" />
            <h3 className="text-sm font-bold text-white">
              {activeDayKey ? formatDateKeyLabel(activeDayKey) : 'Dia selecionado'}
            </h3>
          </div>
          <span className="rounded-full bg-zinc-900 border border-zinc-800 px-2.5 py-0.5 text-[11px] font-semibold text-cyan-300">
            {selectedDayBookings.length}{' '}
            {selectedDayBookings.length === 1 ? 'agendamento' : 'agendamentos'}
          </span>
        </div>

        {selectedDayBookings.length === 0 ? (
          <p className="text-xs text-zinc-500 py-5 text-center">
            Nenhum agendamento neste dia com os filtros atuais.
          </p>
        ) : (
          <div className="space-y-2.5">
            {selectedDayBookings.map((item) => {
              const isPending = item.status === 'PENDENTE';
              const isBusy = actionId === item.id;
              const confirmingDelete = confirmDeleteId === item.id;
              const isSimulatedEvent = item.google_event_id?.startsWith('demo_');

              return (
                <div
                  key={item.id}
                  className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 rounded-xl border border-zinc-800 bg-black p-3.5"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 rounded-lg bg-cyan-500/15 border border-cyan-500/30 px-2 py-0.5 text-xs font-bold text-cyan-300">
                        <Clock className="h-3 w-3" />
                        {formatTimeHHMM(item.data_inicio)} – {formatTimeHHMM(item.data_fim)}
                      </span>
                      <span className="font-bold text-white text-sm">
                        {item.cliente_nome}
                      </span>
                      <span className="rounded-full bg-zinc-900 border border-zinc-800 px-2.5 py-0.5 text-[11px] text-zinc-300">
                        {item.servico}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold border ${statusChipClasses(
                          item.status
                        )}`}
                      >
                        {item.status}
                      </span>
                      {item.status === 'APROVADO' && item.google_event_id && (
                        <span className="rounded-full bg-zinc-900 border border-zinc-800 px-2 py-0.5 text-[10px] text-zinc-400">
                          {isSimulatedEvent ? 'Agenda (simulado)' : 'Google Agenda OK'}
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-zinc-400">
                      WhatsApp: {item.cliente_whatsapp}
                    </div>
                    {item.observacoes && (
                      <p className="text-xs text-zinc-500 italic">
                        &ldquo;{item.observacoes}&rdquo;
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <a
                      href={getWhatsAppUrl(item)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1.5 rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/20 transition"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      WhatsApp
                    </a>

                    {isPending && (
                      <>
                        <button
                          onClick={() => onAcao(item.id, 'APROVAR')}
                          disabled={isBusy}
                          className="flex items-center gap-1.5 rounded-xl bg-cyan-500 px-3 py-1.5 text-xs font-bold text-black hover:bg-cyan-400 disabled:opacity-50 transition cursor-pointer"
                        >
                          {isBusy ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Check className="h-3.5 w-3.5" />
                          )}
                          Aprovar
                        </button>
                        <button
                          onClick={() => onAcao(item.id, 'RECUSAR')}
                          disabled={isBusy}
                          className="flex items-center gap-1.5 rounded-xl border border-red-500/40 bg-red-500/10 px-3 py-1.5 text-xs font-semibold text-red-300 hover:bg-red-500/20 disabled:opacity-50 transition cursor-pointer"
                        >
                          <X className="h-3.5 w-3.5" />
                          Recusar
                        </button>
                      </>
                    )}

                    {!isPending && (
                      <button
                        onClick={() => onAcao(item.id, 'REABRIR')}
                        disabled={isBusy}
                        className="flex items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-1.5 text-xs font-medium text-zinc-300 hover:border-cyan-500/40 hover:text-white disabled:opacity-50 transition cursor-pointer"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        Reabrir
                      </button>
                    )}

                    {confirmingDelete ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => onExcluir(item.id)}
                          disabled={isBusy}
                          className="rounded-xl bg-red-500 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-red-400 transition cursor-pointer"
                        >
                          Confirmar
                        </button>
                        <button
                          onClick={() => onSetConfirmDeleteId(null)}
                          className="rounded-xl border border-zinc-800 px-2.5 py-1.5 text-xs text-zinc-400 hover:text-white cursor-pointer"
                        >
                          Cancelar
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => onSetConfirmDeleteId(item.id)}
                        disabled={isBusy}
                        className="focus-edi min-h-9 min-w-9 flex items-center justify-center rounded-xl border border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-red-400 hover:border-red-500/30 transition-colors cursor-pointer"
                        title="Excluir agendamento"
                        aria-label={`Excluir agendamento de ${item.cliente_nome}`}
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
      </section>
    </div>
  );
}
