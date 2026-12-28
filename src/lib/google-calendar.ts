import { google } from 'googleapis';

interface CreateCalendarEventParams {
  summary: string;
  description: string;
  startIso: string;
  endIso: string;
}

const GOOGLE_TIMEOUT_MS = 10_000;

export function isGoogleCalendarConfigured(): boolean {
  const clientEmail = process.env.GOOGLE_CLIENT_EMAIL;
  const privateKey = process.env.GOOGLE_PRIVATE_KEY;

  if (!clientEmail || !privateKey) return false;
  if (clientEmail.includes('seu-projeto.iam.gserviceaccount.com')) return false;
  if (privateKey.includes('SUA_CHAVE_PRIVADA_AQUI')) return false;

  return true;
}

function getCalendarClient() {
  const clientEmail = process.env.GOOGLE_CLIENT_EMAIL;
  const privateKey = process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, '\n');

  if (!clientEmail || !privateKey) {
    throw new Error(
      'Credenciais do Google Calendar (GOOGLE_CLIENT_EMAIL e GOOGLE_PRIVATE_KEY) não configuradas.'
    );
  }

  const auth = new google.auth.JWT({
    email: clientEmail,
    key: privateKey,
    scopes: ['https://www.googleapis.com/auth/calendar.events'],
  });

  return google.calendar({
    version: 'v3',
    auth,
    timeout: GOOGLE_TIMEOUT_MS,
  });
}

export async function createGoogleCalendarEvent({
  summary,
  description,
  startIso,
  endIso,
}: CreateCalendarEventParams): Promise<string> {
  const calendarId = process.env.GOOGLE_CALENDAR_ID || 'primary';
  const calendar = getCalendarClient();

  const response = await calendar.events.insert({
    calendarId,
    requestBody: {
      summary,
      description,
      start: {
        dateTime: startIso,
        timeZone: 'America/Sao_Paulo',
      },
      end: {
        dateTime: endIso,
        timeZone: 'America/Sao_Paulo',
      },
    },
  });

  if (!response.data.id) {
    throw new Error('Google Calendar API não retornou o ID do evento.');
  }

  return response.data.id;
}

export async function deleteGoogleCalendarEvent(eventId: string): Promise<void> {
  if (!eventId || eventId.startsWith('demo_')) return;
  if (!isGoogleCalendarConfigured()) return;

  const calendarId = process.env.GOOGLE_CALENDAR_ID || 'primary';
  const calendar = getCalendarClient();

  try {
    await calendar.events.delete({
      calendarId,
      eventId,
    });
  } catch (err) {
    const status =
      typeof err === 'object' && err !== null && 'code' in err
        ? Number((err as { code?: unknown }).code)
        : undefined;
    if (status === 404 || status === 410) {
      return;
    }
    throw err;
  }
}
