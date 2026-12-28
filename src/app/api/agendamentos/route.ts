import { NextRequest, NextResponse } from 'next/server';
import { isAdminAuthorized } from '@/lib/auth';
import {
  SERVICOS,
  cleanPhoneDigits,
  getServicoDurationMinutes,
} from '@/lib/constants';
import { isGoogleCalendarConfigured } from '@/lib/google-calendar';
import {
  createAgendamento,
  getDisponibilidade,
  hasApprovedSlotConflict,
  listAgendamentos,
} from '@/lib/store';

const ALLOWED_SERVICOS = new Set<string>();
for (const s of SERVICOS) {
  ALLOWED_SERVICOS.add(s.id);
  for (const op of s.opcoes) {
    ALLOWED_SERVICOS.add(`${s.id} - ${op.label}`);
  }
}

const MAX_ADVANCE_DAYS = 180;

function getSaoPauloParts(date: Date): {
  dateKey: string;
  weekday: number;
  minutesOfDay: number;
} {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Sao_Paulo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  const parts = formatter.formatToParts(date);
  const pick = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
  const weekdayMap: Record<string, number> = {
    Sun: 0,
    Mon: 1,
    Tue: 2,
    Wed: 3,
    Thu: 4,
    Fri: 5,
    Sat: 6,
  };
  const hourRaw = Number(pick('hour'));
  const hour = hourRaw === 24 ? 0 : hourRaw;
  const minute = Number(pick('minute'));
  return {
    dateKey: `${pick('year')}-${pick('month')}-${pick('day')}`,
    weekday: weekdayMap[pick('weekday')] ?? date.getDay(),
    minutesOfDay: hour * 60 + minute,
  };
}

function hhmmToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

export async function GET(request: NextRequest) {
  if (!isAdminAuthorized(request)) {
    return NextResponse.json(
      { error: 'Senha incorreta ou não autorizado.' },
      { status: 401 }
    );
  }

  try {
    const { agendamentos, demo } = await listAgendamentos();
    return NextResponse.json({
      agendamentos,
      demo,
      googleCalendarConfigured: isGoogleCalendarConfigured(),
    });
  } catch (err) {
    console.error('[GET /api/agendamentos]', err);
    return NextResponse.json(
      { error: 'Erro interno ao buscar agendamentos.' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  let body: Record<string, unknown>;
  try {
    const parsed = await request.json();
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return NextResponse.json({ error: 'Corpo JSON inválido.' }, { status: 400 });
    }
    body = parsed as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'Corpo JSON malformado.' }, { status: 400 });
  }

  try {
    const nomeLimpo =
      typeof body.cliente_nome === 'string' ? body.cliente_nome.trim() : '';
    const whatsappLimpo =
      typeof body.cliente_whatsapp === 'string' ? body.cliente_whatsapp.trim() : '';
    const servicoLimpo = typeof body.servico === 'string' ? body.servico.trim() : '';
    const obsLimpo =
      typeof body.observacoes === 'string' && body.observacoes.trim().length > 0
        ? body.observacoes.trim().slice(0, 500)
        : null;

    if (nomeLimpo.length < 2 || nomeLimpo.length > 120) {
      return NextResponse.json(
        { error: 'Informe seu nome completo (entre 2 e 120 caracteres).' },
        { status: 400 }
      );
    }

    const phoneDigits = cleanPhoneDigits(whatsappLimpo);
    if (phoneDigits.length < 10 || phoneDigits.length > 13) {
      return NextResponse.json(
        { error: 'Informe um número de WhatsApp válido com DDD.' },
        { status: 400 }
      );
    }

    if (!ALLOWED_SERVICOS.has(servicoLimpo)) {
      return NextResponse.json(
        { error: 'Selecione um serviço válido.' },
        { status: 400 }
      );
    }

    const startDate =
      typeof body.data_inicio === 'string' ? new Date(body.data_inicio) : new Date(NaN);
    if (Number.isNaN(startDate.getTime())) {
      return NextResponse.json(
        { error: 'Selecione uma data e horário válidos.' },
        { status: 400 }
      );
    }

    const nowMs = Date.now();
    if (startDate.getTime() <= nowMs) {
      return NextResponse.json(
        { error: 'Não é possível agendar um horário que já passou.' },
        { status: 400 }
      );
    }

    const maxFutureMs = nowMs + MAX_ADVANCE_DAYS * 24 * 60 * 60 * 1000;
    if (startDate.getTime() > maxFutureMs) {
      return NextResponse.json(
        { error: `Agendamentos permitidos com até ${MAX_ADVANCE_DAYS} dias de antecedência.` },
        { status: 400 }
      );
    }

    // Always compute end time server-side from the configured service duration.
    const durationMin = getServicoDurationMinutes(servicoLimpo);
    const endDate = new Date(startDate.getTime() + durationMin * 60 * 1000);

    // Enforce weekly schedule and blocked dates server-side.
    const disp = await getDisponibilidade();
    const sp = getSaoPauloParts(startDate);
    if (disp.bloqueadas.some((b) => b.data === sp.dateKey)) {
      return NextResponse.json(
        { error: 'Esta data está bloqueada para agendamentos.' },
        { status: 400 }
      );
    }
    const dayCfg = disp.semanal.find((s) => s.dia_semana === sp.weekday);
    if (!dayCfg || !dayCfg.ativo) {
      return NextResponse.json(
        { error: 'Não há atendimento neste dia da semana.' },
        { status: 400 }
      );
    }
    const startMin = hhmmToMinutes(dayCfg.hora_inicio);
    const endMin = hhmmToMinutes(dayCfg.hora_fim);
    if (sp.minutesOfDay < startMin || sp.minutesOfDay + durationMin > endMin) {
      return NextResponse.json(
        { error: 'Horário fora do expediente configurado para este dia.' },
        { status: 400 }
      );
    }

    const conflito = await hasApprovedSlotConflict(
      startDate.toISOString(),
      endDate.toISOString()
    );
    if (conflito) {
      return NextResponse.json(
        { error: 'Esse horário acabou de ser preenchido. Escolha outro horário.' },
        { status: 409 }
      );
    }

    const { agendamento, demo } = await createAgendamento({
      cliente_nome: nomeLimpo,
      cliente_whatsapp: whatsappLimpo.slice(0, 25),
      servico: servicoLimpo,
      observacoes: obsLimpo,
      data_inicio: startDate.toISOString(),
      data_fim: endDate.toISOString(),
    });

    return NextResponse.json({ agendamento, demo }, { status: 201 });
  } catch (err) {
    console.error('[POST /api/agendamentos]', err);
    return NextResponse.json(
      { error: 'Erro interno ao criar agendamento.' },
      { status: 500 }
    );
  }
}
