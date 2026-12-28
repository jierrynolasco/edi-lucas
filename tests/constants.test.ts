import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildWhatsAppUrl,
  cleanPhoneDigits,
  contarSlotsDia,
  formatDateKey,
  formatDateKeyBR,
  formatPhoneBR,
  getServicoDurationMinutes,
} from '../src/lib/constants.ts';

test('formatPhoneBR aplica máscara correta para celular e fixo', () => {
  assert.equal(formatPhoneBR('81998765432'), '(81) 99876-5432');
  assert.equal(formatPhoneBR('8133334444'), '(81) 3333-4444');
  assert.equal(formatPhoneBR('(81) 99876-5432999'), '(81) 99876-5432');
});

test('cleanPhoneDigits remove caracteres não numéricos', () => {
  assert.equal(cleanPhoneDigits('(81) 99876-5432'), '81998765432');
});

test('buildWhatsAppUrl prefixa código 55 e codifica mensagem', () => {
  const url = buildWhatsAppUrl('(81) 99876-5432', 'Olá Edi!');
  assert.equal(url, 'https://wa.me/5581998765432?text=Ol%C3%A1%20Edi!');
  const withCountry = buildWhatsAppUrl('+55 81 99876-5432', 'Oi');
  assert.equal(withCountry, 'https://wa.me/5581998765432?text=Oi');
});

test('formatDateKey e formatDateKeyBR formatam sem erro de fuso horário', () => {
  assert.equal(formatDateKey(new Date(2026, 11, 25)), '2026-12-25');
  assert.equal(formatDateKeyBR('2026-12-25'), '25/12/2026');
});

test('contarSlotsDia calcula vagas corretamente', () => {
  assert.equal(
    contarSlotsDia({ dia_semana: 1, ativo: true, hora_inicio: '08:00', hora_fim: '20:00' }),
    12
  );
  assert.equal(
    contarSlotsDia({ dia_semana: 6, ativo: true, hora_inicio: '08:00', hora_fim: '14:00' }),
    6
  );
  assert.equal(
    contarSlotsDia({ dia_semana: 0, ativo: false, hora_inicio: '08:00', hora_fim: '18:00' }),
    0
  );
});

test('getServicoDurationMinutes retorna duração configurada ou fallback 60', () => {
  assert.equal(getServicoDurationMinutes('Boxe - Alpha Combat'), 60);
  assert.equal(getServicoDurationMinutes('Consultoria - Online'), 60);
  assert.equal(getServicoDurationMinutes('Serviço Desconhecido'), 60);
});
