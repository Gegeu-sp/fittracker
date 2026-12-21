# Implementation Plan: Cartão Exportável Moderno e Integridade do Parser

**Branch**: `009-parser-modern-card-and-ux` | **Date**: 2026-12-21 | **Spec**: [spec.md](file:///c:/Users/MUSCULA%C3%87%C3%83O/Documents/Artigos/fittracker/specs/009-parser-modern-card-and-ux/spec.md)

**Input**: Feature specification from `specs/009-parser-modern-card-and-ux/spec.md`

## Summary

Modernizar a aba `/parser` e o cartão exportável (`Story IG` / WhatsApp) cobrindo `C1`–`C4` e `F1`–`F5`: sincronização automática em tempo real do parsing com alerta de linhas inválidas (`findUnrecognizedWorkoutLines`), 4 paletas modernas de alto contraste com tema/assinatura/frase personalizáveis por conta (removendo `@argeurodrigueslpo` fixo), modo **Compacto** vs **Detalhado**, exibição de `tipoTreino` e cabeçalhos de coluna, modal de pré-visualização fiel, exportação segura com escala adaptativa e safe-areas de Story, banner de **Cancelar edição**, **Copiar último treino**, **Copiar texto**, confirmação de envio WhatsApp, alunos priorizados com objetivos e remoção do arquivo legado `WorkoutParserModel.tsx` (zerando `tsc --noEmit` em todo o projeto).

## Technical Context

- **Language/Version**: TypeScript 5.8, React 18, Vite 5
- **Primary Dependencies**: TanStack Query 5, shadcn/ui, Radix UI, Lucide React, Tailwind CSS 3.4, `html2canvas` (já instalado), Vitest 2.1.9 (zero novas dependências npm)
- **Storage**: Supabase PostgreSQL existente (zero migrações SQL) + `localStorage` isolado por `userId` (`getScopedStorageKey`)
- **Testing**: Vitest (`npm --prefix flexi-train-reports test`)
- **Constraints**: Idioma `pt-BR`, datas locais ISO (`YYYY-MM-DD`) exibidas como `dd/MM/yyyy`, compatibilidade total com treinos já salvos.

## Constitution Check

| Princípio | Status | Verificação |
|---|---|---|
| I. Integridade do Domínio | PASS | `parsedWorkout` e `unrecognizedLines` derivados diretamente de `src/lib/workoutParserModel.ts` (zero estado duplicado/obsoleto). |
| II. Segurança e Zero Segredos | PASS | Preferências isoladas por `getScopedStorageKey(userId, ...)`; remoção da URL externa obsoleta em `WorkoutParserModel.tsx`. |
| III. Arquitetura em Camadas | PASS | Temas/preferências/formatação em `src/lib/workoutCardTheme.ts`; exportação adaptativa em `src/lib/workoutCardExport.ts`; preview isolado em `WorkoutCardPreviewModal.tsx`. |
| IV. Confiabilidade / Offline Gracioso | PASS | Fallback de tema/storage para JSON inválido; `computeSafeExportScale` evita falha em canvas móvel; WhatsApp permanece opcional e com confirmação. |
| V. Qualidade Verificável | PASS | Testes Vitest para `workoutCardTheme` e `computeSafeExportScale` + `tsc --noEmit` finalmente com `0` erros em todo o projeto. |
| VI. Foco no Escopo e Simplicidade | PASS | Zero novas dependências npm; remoção de 526 linhas de código morto (`WorkoutParserModel.tsx`). |

## Project Structure (Arquivos Afetados)

### Novos Arquivos
- `flexi-train-reports/src/lib/workoutCardTheme.ts`
- `flexi-train-reports/src/lib/__tests__/workoutCardTheme.test.ts`
- `flexi-train-reports/src/components/parser/WorkoutCardPreviewModal.tsx`

### Arquivos Modificados
- `flexi-train-reports/src/lib/workoutCardLayout.ts` (safe-area de Stories + densidade para modo detalhado)
- `flexi-train-reports/src/lib/workoutCardExport.ts` (`computeSafeExportScale` + `backgroundColor` sólido + assinatura retrocompatível)
- `flexi-train-reports/src/lib/__tests__/workoutCardLayout.test.ts`
- `flexi-train-reports/src/components/parser/WorkoutCardPreview.tsx` (4 paletas modernas, `tipoTreino`, cabeçalhos de coluna, modo `compact`/`detailed`, marca personalizável, `previewMode`)
- `flexi-train-reports/src/components/parser/WorkoutInputPanel.tsx` (banner modo edição + Cancelar, alunos ativos primeiro + objetivos, Copiar último treino, alerta de linhas inválidas, `htmlFor`/`id`, dica de botão bloqueado)
- `flexi-train-reports/src/components/parser/WorkoutResultPanel.tsx` (botões **Pré-visualizar**, **Copiar texto**, **Story IG**, **Enviar WhatsApp** com confirmação e controles rápidos)
- `flexi-train-reports/src/components/WorkoutParser.tsx` (parsing reativo em tempo real via `useMemo`, preferências do cartão por `userId`, handlers de preview/copiar/cancelar edição/último treino/confirmação WhatsApp)

### Arquivos Removidos
- `flexi-train-reports/src/components/WorkoutParserModel.tsx` (código legado sem uso e último erro de `tsc --noEmit`)

## Design Artifacts

- [research.md](file:///c:/Users/MUSCULA%C3%87%C3%83O/Documents/Artigos/fittracker/specs/009-parser-modern-card-and-ux/research.md)
- [data-model.md](file:///c:/Users/MUSCULA%C3%87%C3%83O/Documents/Artigos/fittracker/specs/009-parser-modern-card-and-ux/data-model.md)
- [parser-card-contracts.md](file:///c:/Users/MUSCULA%C3%87%C3%83O/Documents/Artigos/fittracker/specs/009-parser-modern-card-and-ux/contracts/parser-card-contracts.md)
- [quickstart.md](file:///c:/Users/MUSCULA%C3%87%C3%83O/Documents/Artigos/fittracker/specs/009-parser-modern-card-and-ux/quickstart.md)

## Post-Design Constitution Check

Todas as decisões atendem integralmente aos Princípios I–VI sem violações, sem migrações SQL e sem novas dependências. Pronto para `/speckit-tasks`.
