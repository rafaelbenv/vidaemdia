# Diário

## 2026-12-29

Estado atual:
- Objetivo: concluir as correções e a limpeza apontadas na auditoria.
- Branch: `limpeza-auditoria` (parte de `corrige-pendencias-auditoria`)
- Último commit confirmado: `1a64745` (PR #2, CI aprovado, aguardando merge)
- Etapa atual: limpeza pronta, em PR próprio.
- Arquivos relevantes: `backend/src/audit/`, `backend/src/appointments/`, `backend/src/calendars/`, `backend/src/monitoring/`, `backend/src/notifications/`, `backend/src/telegram/`
- Decisões: cancelar grava só o status; compromisso privado aparece como "Ocupado" para quem não é o dono, inclusive ADMIN; o histórico é mascarado na leitura; só `TELEGRAM_ENABLED=false` desliga o bot.
- Testes executados: backend (376) e frontend (62), lint, typecheck e build.
- Pendências: merge dos PRs, em ordem (#1, #2, limpeza); publicar backend e front juntos.
- Bloqueios: nenhum.
- Próxima ação: merge dos PRs.

**Feito:** correções de permissão e privacidade, respostas sem campos internos do Google, healthcheck do worker e `TELEGRAM_ENABLED`, com testes.

**Pendente para amanhã:** merge dos PRs.

**Bloqueios/decisões:** nenhum.

**Contexto útil:** testes com data fixa precisam fixar também o relógio (`jest.setSystemTime`).
