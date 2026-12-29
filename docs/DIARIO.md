# Diário

## 2026-12-29

Estado atual:
- Objetivo: concluir as correções e a limpeza apontadas na auditoria.
- Branch: `corrige-pendencias-auditoria` (parte de `corrige-permissoes-privacidade`)
- Último commit confirmado: `6563936` (PR #1, CI aprovado, aguardando merge)
- Etapa atual: correções prontas; limpeza de código em seguida.
- Arquivos relevantes: `backend/src/audit/`, `backend/src/appointments/`, `backend/src/calendars/`, `backend/src/monitoring/`, `backend/src/notifications/`, `backend/src/telegram/`
- Decisões: cancelar grava só o status; compromisso privado aparece como "Ocupado" para quem não é o dono, inclusive ADMIN; o histórico é mascarado na leitura; só `TELEGRAM_ENABLED=false` desliga o bot.
- Testes executados: backend (376) e frontend (62), lint, typecheck e build.
- Pendências: merge do PR #1; limpeza de código; publicar backend e front juntos.
- Bloqueios: nenhum.
- Próxima ação: abrir o PR das correções e fazer a limpeza.

**Feito:** correções de permissão e privacidade, respostas sem campos internos do Google, healthcheck do worker e `TELEGRAM_ENABLED`, com testes.

**Pendente para amanhã:** merge dos PRs.

**Bloqueios/decisões:** nenhum.

**Contexto útil:** testes com data fixa precisam fixar também o relógio (`jest.setSystemTime`).
