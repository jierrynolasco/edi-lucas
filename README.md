# Agendamento Online — Edi Lucas (@ed.lucas_ramos)

Sistema web gratuito para captação de alunos via link da bio do Instagram, com aprovação manual no painel `/admin`, controle de dias/horários livres e integração automática com o **Google Calendar API**.

## Funcionalidades

- **Página Pública (`/`)**
  - Identidade visual preta e ciano com o logo EDI
  - Seleção de serviço com sub-opções animadas (*Boxe, KAPAP, Consultoria e Massoterapia*)
  - Calendário interativo com bloqueio automático de dias passados, folgas e horários ocupados
  - Horários agrupados por período (**Manhã**, **Tarde** e **Noite**)
  - Máscara automática de WhatsApp, resumo antes do envio e tela de confirmação completa
- **Painel Admin (`/admin`)**
  - Protegido por senha (`ADMIN_PASSWORD`) com comparação segura (`timingSafeEqual`)
  - KPIs clicáveis (*Pendentes, Aprovados, Próximos 7 dias, Recusados*)
  - Busca por nome, WhatsApp ou serviço
  - Botão direto para **chamar o aluno no WhatsApp** com mensagem pronta conforme o status
  - Ações de **Aprovar** (cria evento no Google Agenda), **Recusar**, **Reabrir** e **Excluir**
  - Gerenciador de **Disponibilidade** (dias/horários da semana e bloqueio de datas específicas)
- **Modo Preview Local Automático**
  - Enquanto as variáveis do Supabase não estiverem configuradas no `.env.local`, o sistema salva tudo em `data/demo-store.json` automaticamente para que você possa testar todo o fluxo sem erros.

## Como rodar localmente

```bash
npm install
npm run dev
```

Acesse:
- Página de agendamento: `http://localhost:3000`
- Painel admin: `http://localhost:3000/admin` (senha definida em `ADMIN_PASSWORD` no `.env.local`)

## Configuração para Produção (Supabase + Google Agenda)

1. Copie `.env.local.example` para `.env.local`.
2. Crie um projeto gratuito no [Supabase](https://supabase.com) e execute o script `supabase/schema.sql` no **SQL Editor**.
3. Preencha `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
4. No Google Cloud Console, ative a **Google Calendar API**, crie uma **Service Account**, gere a chave JSON e compartilhe a agenda do Edi com o `client_email` (permissão: *"Fazer alterações nos eventos"*).
5. Preencha `GOOGLE_CLIENT_EMAIL`, `GOOGLE_PRIVATE_KEY` e `GOOGLE_CALENDAR_ID` (`primary`).
6. Defina uma senha forte em `ADMIN_PASSWORD`.
7. Faça deploy gratuito na [Vercel](https://vercel.com) adicionando as mesmas variáveis de ambiente.
