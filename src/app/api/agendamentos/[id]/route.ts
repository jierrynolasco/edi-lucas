import { NextRequest, NextResponse } from 'next/server';
import { isAdminAuthorized } from '@/lib/auth';
import {
  createGoogleCalendarEvent,
  deleteGoogleCalendarEvent,
  isGoogleCalendarConfigured,
} from '@/lib/google-calendar';
import {
  ConflictError,
  deleteAgendamento,
  getAgendamentoById,
  hasApprovedSlotConflict,
  updateAgendamentoStatus,
} from '@/lib/store';

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!isAdminAuthorized(request)) {
    return NextResponse.json({ error: 'Não autorizado.' }, { status: 401 });
  }

  let body: { acao?: unknown };
  try {
    const parsed = await request.json();
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return NextResponse.json({ error: 'Corpo JSON inválido.' }, { status: 400 });
    }
    body = parsed as { acao?: unknown };
  } catch {
    return NextResponse.json({ error: 'Corpo JSON malformado.' }, { status: 400 });
  }

  const acao = body.acao;
  if (acao !== 'APROVAR' && acao !== 'RECUSAR' && acao !== 'REABRIR') {
    return NextResponse.json(
      { error: 'Ação inválida. Use APROVAR, RECUSAR ou REABRIR.' },
      { status: 400 }
    );
  }

  try {
    const { id } = await context.params;
    const agendamento = await getAgendamentoById(id);
    if (!agendamento) {
      return NextResponse.json(
        { error: 'Agendamento não encontrado.' },
        { status: 404 }
      );
    }

    if (acao === 'REABRIR') {
      if (agendamento.google_event_id) {
        await deleteGoogleCalendarEvent(agendamento.google_event_id).catch((err) => {
          console.error('[PATCH REABRIR] Falha ao remover evento Google:', err);
        });
      }
      const updated = await updateAgendamentoStatus(id, 'PENDENTE', null);
      return NextResponse.json({ agendamento: updated });
    }

    if (acao === 'RECUSAR') {
      if (agendamento.google_event_id) {
        await deleteGoogleCalendarEvent(agendamento.google_event_id).catch((err) => {
          console.error('[PATCH RECUSAR] Falha ao remover evento Google:', err);
        });
      }
      const updated = await updateAgendamentoStatus(id, 'RECUSADO', null);
      return NextResponse.json({ agendamento: updated });
    }

    // Idempotency: do not create duplicate Google Calendar events if already approved.
    if (agendamento.status === 'APROVADO') {
      return NextResponse.json({
        agendamento,
        calendarSimulated: Boolean(agendamento.google_event_id?.startsWith('demo_')),
      });
    }

    const conflito = await hasApprovedSlotConflict(
      agendamento.data_inicio,
      agendamento.data_fim,
      id
    );
    if (conflito) {
      return NextResponse.json(
        { error: 'Já existe outro agendamento aprovado neste mesmo horário.' },
        { status: 409 }
      );
    }

    let googleEventId: string;
    let calendarSimulated = false;

    if (isGoogleCalendarConfigured()) {
      googleEventId = await createGoogleCalendarEvent({
        summary: `${agendamento.servico} - ${agendamento.cliente_nome}`,
        description: [
          `Cliente: ${agendamento.cliente_nome}`,
          `WhatsApp: ${agendamento.cliente_whatsapp}`,
          `Serviço: ${agendamento.servico}`,
          agendamento.observacoes ? `Observações: ${agendamento.observacoes}` : null,
        ]
          .filter(Boolean)
          .join('\n'),
        startIso: agendamento.data_inicio,
        endIso: agendamento.data_fim,
      });
    } else {
      googleEventId = `demo_evt_${Date.now()}`;
      calendarSimulated = true;
    }

    try {
      const updated = await updateAgendamentoStatus(id, 'APROVADO', googleEventId);
      return NextResponse.json({ agendamento: updated, calendarSimulated });
    } catch (updateErr) {
      // Compensating cleanup to avoid orphaned Google Calendar events.
      if (!calendarSimulated) {
        await deleteGoogleCalendarEvent(googleEventId).catch((cleanupErr) => {
          console.error('[PATCH APROVAR] Falha ao desfazer evento Google:', cleanupErr);
        });
      }
      throw updateErr;
    }
  } catch (err) {
    if (err instanceof ConflictError) {
      return NextResponse.json({ error: err.message }, { status: 409 });
    }
    console.error('[PATCH /api/agendamentos/[id]]', err);
    return NextResponse.json(
      { error: 'Erro interno ao atualizar agendamento.' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!isAdminAuthorized(request)) {
    return NextResponse.json({ error: 'Não autorizado.' }, { status: 401 });
  }

  try {
    const { id } = await context.params;
    const agendamento = await getAgendamentoById(id);
    if (!agendamento) {
      return NextResponse.json(
        { error: 'Agendamento não encontrado.' },
        { status: 404 }
      );
    }

    if (agendamento.google_event_id) {
      await deleteGoogleCalendarEvent(agendamento.google_event_id).catch((err) => {
        console.error('[DELETE] Falha ao remover evento Google:', err);
      });
    }

    await deleteAgendamento(id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('[DELETE /api/agendamentos/[id]]', err);
    return NextResponse.json(
      { error: 'Erro interno ao excluir agendamento.' },
      { status: 500 }
    );
  }
}
