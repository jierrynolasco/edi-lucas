import { NextRequest, NextResponse } from 'next/server';
import { isAdminAuthorized } from '@/lib/auth';
import type { DisponibilidadeDia } from '@/lib/constants';
import {
  addDataBloqueada,
  getDisponibilidade,
  removeDataBloqueada,
  saveDisponibilidadeSemanal,
} from '@/lib/store';

const HHMM_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
const DATE_KEY_RE = /^\d{4}-\d{2}-\d{2}$/;

function isValidCalendarDate(dateKey: string): boolean {
  if (!DATE_KEY_RE.test(dateKey)) return false;
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

export async function GET() {
  try {
    const result = await getDisponibilidade();
    return NextResponse.json(result);
  } catch (err) {
    console.error('[GET /api/disponibilidade]', err);
    return NextResponse.json(
      { error: 'Erro ao carregar disponibilidade.' },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  if (!isAdminAuthorized(request)) {
    return NextResponse.json({ error: 'Não autorizado.' }, { status: 401 });
  }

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
    if (Array.isArray(body.semanal)) {
      if (body.semanal.length > 7) {
        return NextResponse.json(
          { error: 'Configuração semanal inválida.' },
          { status: 400 }
        );
      }

      const sanitized: DisponibilidadeDia[] = [];
      for (const raw of body.semanal) {
        if (!raw || typeof raw !== 'object') {
          return NextResponse.json(
            { error: 'Item de disponibilidade inválido.' },
            { status: 400 }
          );
        }
        const entry = raw as Record<string, unknown>;
        const diaSemana = Number(entry.dia_semana);
        const ativo = entry.ativo;
        const horaInicio =
          typeof entry.hora_inicio === 'string' ? entry.hora_inicio.trim() : '';
        const horaFim =
          typeof entry.hora_fim === 'string' ? entry.hora_fim.trim() : '';

        if (!Number.isInteger(diaSemana) || diaSemana < 0 || diaSemana > 6) {
          return NextResponse.json(
            { error: 'Dia da semana inválido.' },
            { status: 400 }
          );
        }
        if (typeof ativo !== 'boolean') {
          return NextResponse.json(
            { error: 'Campo "ativo" deve ser booleano.' },
            { status: 400 }
          );
        }
        if (!HHMM_RE.test(horaInicio) || !HHMM_RE.test(horaFim)) {
          return NextResponse.json(
            { error: 'Formato de horário inválido (use HH:MM).' },
            { status: 400 }
          );
        }
        if (ativo && horaInicio >= horaFim) {
          return NextResponse.json(
            {
              error: 'O horário de término deve ser maior que o horário de início.',
            },
            { status: 400 }
          );
        }
        sanitized.push({
          dia_semana: diaSemana,
          ativo,
          hora_inicio: horaInicio,
          hora_fim: horaFim,
        });
      }

      await saveDisponibilidadeSemanal(sanitized);
    }

    if (body.bloquearData && typeof body.bloquearData === 'object') {
      const { data, motivo } = body.bloquearData as {
        data?: unknown;
        motivo?: unknown;
      };
      const dateStr = typeof data === 'string' ? data.trim() : '';
      if (!isValidCalendarDate(dateStr)) {
        return NextResponse.json(
          { error: 'Data inválida para bloqueio.' },
          { status: 400 }
        );
      }
      const motivoLimpo =
        typeof motivo === 'string' && motivo.trim().length > 0
          ? motivo.trim().slice(0, 120)
          : null;
      await addDataBloqueada(dateStr, motivoLimpo);
    }

    if (body.desbloquearData !== undefined) {
      const dateStr =
        typeof body.desbloquearData === 'string'
          ? body.desbloquearData.trim()
          : '';
      if (!isValidCalendarDate(dateStr)) {
        return NextResponse.json(
          { error: 'Data inválida para desbloqueio.' },
          { status: 400 }
        );
      }
      await removeDataBloqueada(dateStr);
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('[PUT /api/disponibilidade]', err);
    return NextResponse.json(
      { error: 'Erro ao salvar disponibilidade.' },
      { status: 500 }
    );
  }
}
