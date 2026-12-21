# Research & Technical Decisions: Cartão Exportável Moderno e Integridade do Parser

**Feature**: `009-parser-modern-card-and-ux`  
**Date**: 2026-12-21  
**Status**: Concluído

---

## 1. Sincronização em Tempo Real do Parser e Alerta de Linhas Inválidas (`F1`, `F2`, `FR-001`–`FR-002`)

- **Decision**: Derivar `parsedWorkout` e `unrecognizedLines` diretamente via `useMemo` a partir de `workoutText` (chamando `parseWorkoutTextModel(workoutText)` e `findUnrecognizedWorkoutLines(workoutText)` já existentes em `src/lib/workoutParserModel.ts`), mantendo o botão **"Processar Treino"** como ação explícita de validação/feedback (exibindo toast de confirmação ou erro) sem permitir que o estado salvo/exportado fique desatualizado.
- **Rationale**:
  - Elimina 100% da classe de bug em que o professor altera o texto depois de processar e salva/exporta dados antigos.
  - Reaproveita `findUnrecognizedWorkoutLines` criado na feature `008`, garantindo paridade total entre `/session` e `/parser` e mantendo uma única fonte de verdade (Princípio I).
- **Alternatives considered**:
  - *Manter estado separado e apenas exibir aviso de "desatualizado"*: adiciona fricção desnecessária ao professor e mantém risco caso clique rápido; derivar via `useMemo` é determinístico, instantâneo e elimina divergência.

## 2. Temas Modernos, Marca Personalizável e Modo Compacto/Detalhado (`C1`, `C2`, `C3`, `FR-003`–`FR-006`)

- **Decision**: Criar módulo puro `flexi-train-reports/src/lib/workoutCardTheme.ts` contendo:
  - 4 paletas modernas de alto contraste:
    - `emerald-dark` (**Dark Emerald Pro**, padrão alinhado ao FitTracker)
    - `midnight-gold` (**Midnight Slate & Gold**)
    - `clean-light` (**Clean Light Editorial**)
    - `ocean-blue` (**Ocean Blue Refined**)
  - 2 modos de densidade: `compact` (totais alinhados por exercício) e `detailed` (totais + detalhamento de cada série/repetição/carga).
  - Persistência isolada por conta via `getScopedStorageKey(userId, "workout_card_prefs")`, com `brandHandle` opcional (padrão `""`, removendo completamente `@argeurodrigueslpo` fixo) e `motivationalQuote` opcional (padrão `"Foco, consistência e evolução."`).
- **Rationale**:
  - Permite uso comercial imediato por qualquer professor sem marca de terceiros.
  - Zero migrações SQL e zero novas dependências npm.
- **Alternatives considered**:
  - *Salvar tema/assinatura no banco Supabase*: desnecessário para v1 e exigiria migração de schema; `localStorage` isolado por `userId` entrega a funcionalidade instantaneamente com segurança.

## 3. Exportação Robusta, Safe-Area e Escala Adaptativa (`C4`, `FR-008`)

- **Decision**:
  - Adicionar `computeSafeExportScale(width: number, height: number): number` em `flexi-train-reports/src/lib/workoutCardExport.ts`: retorna `2` quando `width * height * 4 <= 12_000_000`, `1.5` quando `<= 24_000_000`, e `1` acima disso.
  - Passar `backgroundColor: options?.backgroundColor ?? "#0b1120"` (cor sólida correspondente à paleta escolhida) em vez de `null` para impedir bordas ou fundos transparentes/corrompidos na captura do `html2canvas`.
  - Ajustar `contentPadding` em `workoutCardLayout.ts` com margens seguras para Stories verticais (`72px` superior / `56px` inferior), mantendo `allowVerticalGrowth: true` para treinos extensos (`15–25+` exercícios).
- **Rationale**: Previne estouro de limite de área de canvas em celulares (especialmente iOS/Safari) em treinos longos e evita texto coberto pela barra superior/inferior do Instagram Stories.
- **Alternatives considered**:
  - *Manter `scale: 2` fixo*: falha silenciosamente (`return null`) ou gera imagem em branco em dispositivos móveis com treinos acima de ~20 exercícios.

## 4. Pré-Visualização Fiel em Modal (`C3`, `FR-007`)

- **Decision**: Estender `WorkoutCardPreview.tsx` com `previewMode?: "hidden" | "inline"` (mantendo renderização única como fonte de verdade) e criar `flexi-train-reports/src/components/parser/WorkoutCardPreviewModal.tsx` exibindo o mesmo cartão escalado responsivamente, junto aos controles rápidos de tema, modo (*Compacto* / *Detalhado*), assinatura (`@seuinstagram`), frase motivacional e botões **Baixar Story**, **Copiar Texto** e **Enviar WhatsApp**.
- **Rationale**: O que o professor vê no preview é pixel a pixel igual ao PNG baixado ou enviado no WhatsApp.

## 5. Compartilhamento, Fluxo de Edição, Alunos e Limpeza Legada (`F3`, `F4`, `F5`, `FR-009`–`FR-015`)

- **Decision**:
  - Adicionar `formatWorkoutShareText` (função pura em `src/lib/workoutCardTheme.ts`) para copiar o treino estruturado via `navigator.clipboard`.
  - Em `WorkoutParser.tsx`, exibir banner de modo edição com botão **Cancelar edição** (com `ConfirmDialog` caso haja alterações), reutilizar `getWorkoutsByAluno` + `serializeWorkoutToText` para **Copiar último treino**, exigir confirmação rápida via `ConfirmDialog` antes de disparar `sendWorkoutImage` (mostrando nome, número e se é WhatsApp ou telefone), e manter `editingObservacoes` preservado ao editar.
  - Em `WorkoutInputPanel.tsx`, ordenar alunos (`ativo` → `pausado` → `inativo`), exibir resumo compacto de status e objetivos (`parseStudentObjectives`), associar todos os `<Label htmlFor>` aos respectivos `id`s e explicar visualmente quando **Salvar no Sistema** está desabilitado.
  - Remover o arquivo legado sem referências `flexi-train-reports/src/components/WorkoutParserModel.tsx` (526 linhas), zerando o único erro restante de `tsc --noEmit` no projeto inteiro.
