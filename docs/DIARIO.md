# Diário

## 2026-12-29

Estado atual:
- Objetivo: ajustar permissões e privacidade nos compromissos.
- Branch: `corrige-permissoes-privacidade`
- Último commit confirmado: `e63d0e6` (base `main`)
- Etapa atual: PR aberto para `main`, aguardando CI e merge.
- Arquivos relevantes: `backend/src/appointments/`, `backend/src/notifications/bot-webhook.controller.ts`, `frontend/src/types.ts`, `frontend/src/pages/AgendaPage.tsx`
- Decisões: cancelar grava só o status; compromisso privado aparece como "Ocupado" para quem não é o dono, inclusive ADMIN; a listagem devolve `telegramLinked` no lugar do ID do chat.
- CI: varredura da imagem do backend reprovou por vulnerabilidade no npm da imagem base; o Dockerfile passou a atualizar o npm.
- Testes executados: testes, lint, typecheck e build do backend e do frontend.
- Pendências: merge; publicar backend e front juntos.
- Bloqueios: nenhum.
- Próxima ação: acompanhar o CI do PR.

**Feito:** correções de permissão e privacidade, com testes; relógio fixado em `appointments.service.spec.ts`, que falhava por datas já passadas.

**Pendente para amanhã:** merge do PR.

**Bloqueios/decisões:** nenhum.

**Contexto útil:** testes com data fixa precisam fixar também o relógio (`jest.setSystemTime`).
