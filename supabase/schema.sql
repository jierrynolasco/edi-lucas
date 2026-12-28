-- ==========================================================
-- Schema do Sistema de Agendamento - Edi Lucas
-- Execute este script no SQL Editor do seu projeto Supabase.
-- RECOMENDAÇÃO DE SEGURANÇA: use SUPABASE_SERVICE_ROLE_KEY no
-- backend (.env.local / Vercel) — todas as escritas e leituras
-- privadas passam pelas rotas Next.js (/api/*), mantendo RLS
-- bloqueado para acesso direto via anon key.
-- ==========================================================

CREATE EXTENSION IF NOT EXISTS btree_gist;

CREATE TABLE IF NOT EXISTS agendamentos (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  cliente_nome TEXT NOT NULL CHECK (char_length(cliente_nome) BETWEEN 2 AND 120),
  cliente_whatsapp TEXT NOT NULL CHECK (char_length(cliente_whatsapp) BETWEEN 10 AND 25),
  servico TEXT NOT NULL CHECK (char_length(servico) BETWEEN 2 AND 120),
  observacoes TEXT CHECK (observacoes IS NULL OR char_length(observacoes) <= 500),
  data_inicio TIMESTAMPTZ NOT NULL,
  data_fim TIMESTAMPTZ NOT NULL,
  status TEXT NOT NULL DEFAULT 'PENDENTE' CHECK (status IN ('PENDENTE', 'APROVADO', 'RECUSADO')),
  google_event_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_agendamentos_intervalo CHECK (data_fim > data_inicio)
);

-- Evita double-booking atômico entre dois agendamentos APROVADOS
ALTER TABLE agendamentos DROP CONSTRAINT IF EXISTS no_overlapping_approved;
ALTER TABLE agendamentos
  ADD CONSTRAINT no_overlapping_approved
  EXCLUDE USING gist (tstzrange(data_inicio, data_fim, '[)') WITH &&)
  WHERE (status = 'APROVADO');

-- Índices para listagem e checagem de horários ocupados
CREATE INDEX IF NOT EXISTS idx_agendamentos_status_data
  ON agendamentos (status, data_inicio);

CREATE INDEX IF NOT EXISTS idx_agendamentos_status_fim
  ON agendamentos (status, data_fim)
  WHERE (status = 'APROVADO');

ALTER TABLE agendamentos ENABLE ROW LEVEL SECURITY;

-- Remove políticas antigas permissivas; acesso somente via service_role no servidor
DROP POLICY IF EXISTS "Permitir inserção pública" ON agendamentos;
DROP POLICY IF EXISTS "Permitir leitura e atualização" ON agendamentos;

-- Tabela de disponibilidade semanal (0 = Domingo, 1 = Segunda, ..., 6 = Sábado)
CREATE TABLE IF NOT EXISTS disponibilidade_semanal (
  dia_semana INTEGER PRIMARY KEY CHECK (dia_semana BETWEEN 0 AND 6),
  ativo BOOLEAN NOT NULL DEFAULT true,
  hora_inicio TEXT NOT NULL DEFAULT '08:00' CHECK (hora_inicio ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  hora_fim TEXT NOT NULL DEFAULT '20:00' CHECK (hora_fim ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  CONSTRAINT chk_disp_horario CHECK (NOT ativo OR hora_fim > hora_inicio)
);

INSERT INTO disponibilidade_semanal (dia_semana, ativo, hora_inicio, hora_fim)
VALUES
  (0, false, '08:00', '18:00'),
  (1, true, '08:00', '20:00'),
  (2, true, '08:00', '20:00'),
  (3, true, '08:00', '20:00'),
  (4, true, '08:00', '20:00'),
  (5, true, '08:00', '20:00'),
  (6, true, '08:00', '14:00')
ON CONFLICT (dia_semana) DO NOTHING;

-- Tabela de datas específicas bloqueadas (folgas, feriados, viagens)
CREATE TABLE IF NOT EXISTS datas_bloqueadas (
  data DATE PRIMARY KEY,
  motivo TEXT CHECK (motivo IS NULL OR char_length(motivo) <= 120)
);

ALTER TABLE disponibilidade_semanal ENABLE ROW LEVEL SECURITY;
ALTER TABLE datas_bloqueadas ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Permitir leitura pública disponibilidade" ON disponibilidade_semanal;
DROP POLICY IF EXISTS "Permitir atualização disponibilidade" ON disponibilidade_semanal;
DROP POLICY IF EXISTS "Permitir leitura pública bloqueios" ON datas_bloqueadas;
DROP POLICY IF EXISTS "Permitir atualização bloqueios" ON datas_bloqueadas;
