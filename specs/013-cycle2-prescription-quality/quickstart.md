# Quickstart de Validação: Ciclo 2 — Qualidade Técnica de Prescrição

**Feature**: `013-cycle2-prescription-quality`  
**Date**: 2026-12-23

## Pré-requisitos
- Dependências já instaladas em `flexi-train-reports/`.
- Migração SQL idempotente pronta em `flexi-train-reports/supabase/migrations/20261223120000_cycle2_templates_and_active_plans.sql` (aplicar no Supabase `FitTracker Pro` antes da validação em produção; não altera nenhuma das 5 tabelas existentes).

## Portões Automatizados
Executar a partir da raiz do repositório:

```powershell
npm --prefix flexi-train-reports test
npm --prefix flexi-train-reports run lint
npx --prefix flexi-train-reports tsc --noEmit -p flexi-train-reports/tsconfig.app.json
npm --prefix flexi-train-reports run build
```

Critérios esperados:
- Todas as suítes Vitest passam (incluindo `exerciseCatalog.test.ts`, `workoutTemplates.test.ts` e `trainerProfile.test.ts`).
- `lint` com `0` erros.
- `tsc --noEmit` exit `0`.
- `vite build` exit `0`.

## Validação Funcional Ponta a Ponta

1. **Biblioteca de Modelos & Ficha Ativa (`F1`)**:
   - Acessar `/templates` → criar 3 modelos (`Treino A`, `Treino B`, `Treino C`), confirmar cálculo automático de exercícios/séries/volume, pesquisar, duplicar e editar.
   - Abrir `/students/:id` → configurar a **Ficha Ativa** (`A → B → C`) → confirmar que o badge **Próxima sugerida** aponta corretamente com base no último treino do aluno (ou `A` quando não há treino).
   - Acionar **Usar no Parser** e **Sessão ao Vivo** a partir da divisão e confirmar que editar cargas antes de salvar não altera o modelo original.
   - Excluir um modelo de teste vinculado à ficha e confirmar que o vínculo some sem apagar treinos históricos.

2. **Catálogo de Exercícios, Aliases & Mapa Muscular (`F4`)**:
   - Em `/templates` (aba **Catálogo de Exercícios**), conferir a base inicial (~70 exercícios), filtrar por grupo muscular e criar um exercício personalizado.
   - Adicionar um apelido unificando duas variações existentes no histórico do aluno; testar validação contra duplicidade e autorreferência.
   - No Parser (`/parser`) e na Sessão ao Vivo (`/session`), digitar parte do nome ou apelido e confirmar sugestões clicáveis (sem bloquear nomes livres fora do catálogo).
   - Em `/students/:id`, confirmar consolidação sob o nome canônico nos gráficos de 1RM, Pareto, PRs e no resumo de **Volume por Grupo Muscular**.

3. **Perfil Profissional & WhatsApp (`M5`)**:
   - Em `/settings`, preencher Nome Profissional, CREF, Instagram, Assinatura e Descanso Padrão (`90s`) e salvar.
   - Recarregar a página e confirmar persistência.
   - Abrir nova Sessão ao Vivo (sem rascunho ativo) e confirmar descanso inicial em `01:30`.
   - Conferir prévia do cartão no Parser e impressão/PDF do Relatório Mensal exibindo os dados preenchidos (e omitindo campos vazios).
   - Conferir status da integração opcional de WhatsApp (exibindo `"Não configurado"` quando sem variáveis ou status real/ações de desconexão quando configurado).
