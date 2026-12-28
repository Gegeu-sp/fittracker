# Data Model: Ciclo 3 — Gestão Completa do Personal

**Feature**: `014-cycle3-personal-management`  
**Date**: 2026-12-28

> **Garantia de preservação**: **ZERO alterações** nas 7 tabelas existentes (`alunos`, `workouts`, `exercises`, `exercise_sets`, `app_settings`, `workout_templates`, `student_active_plans`).

## 1. Novas Tabelas (Migração `20261228120000_cycle3_personal_management.sql`)

### 1.1 `public.student_assessments` (`F2`)
| Coluna | Tipo | Restrições / Default |
|---|---|---|
| `id` | `UUID` | `PRIMARY KEY DEFAULT gen_random_uuid()` |
| `user_id` | `UUID` | `NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE` |
| `aluno_id` | `UUID` | `NOT NULL REFERENCES public.alunos(id) ON DELETE CASCADE` |
| `data_avaliacao` | `DATE` | `NOT NULL DEFAULT CURRENT_DATE` |
| `peso_kg` | `NUMERIC(6,2)` | `NOT NULL CHECK (peso_kg > 0 AND peso_kg <= 400)` |
| `altura_cm` | `NUMERIC(5,1)` | `NULL CHECK (altura_cm IS NULL OR (altura_cm >= 50 AND altura_cm <= 260))` |
| `percentual_gordura` | `NUMERIC(5,2)` | `NULL CHECK (percentual_gordura IS NULL OR (percentual_gordura >= 1 AND percentual_gordura <= 70))` |
| `torax_cm`, `cintura_cm`, `abdomen_cm`, `quadril_cm` | `NUMERIC(5,1)` | `NULL` (opcional) |
| `braco_dir_cm`, `braco_esq_cm`, `coxa_dir_cm`, `coxa_esq_cm`, `panturrilha_dir_cm`, `panturrilha_esq_cm` | `NUMERIC(5,1)` | `NULL` (opcional) |
| `foto_frente_path`, `foto_lado_path`, `foto_costas_path` | `TEXT` | `NULL` (caminhos privados no bucket `assessment-photos`) |
| `observacoes` | `TEXT` | `NULL` |
| `created_at`, `updated_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT now()` |

Índices: `idx_student_assessments_user_id`, `idx_student_assessments_aluno_data (aluno_id, data_avaliacao DESC)`.  
RLS `TO authenticated`: `SELECT`/`DELETE` por `(select auth.uid()) = user_id`; `INSERT`/`UPDATE` validando `EXISTS (public.alunos)` pertencente ao mesmo `user_id`.

### 1.2 `public.scheduled_sessions` (`F3`)
| Coluna | Tipo | Restrições / Default |
|---|---|---|
| `id` | `UUID` | `PRIMARY KEY DEFAULT gen_random_uuid()` |
| `user_id` | `UUID` | `NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE` |
| `aluno_id` | `UUID` | `NOT NULL REFERENCES public.alunos(id) ON DELETE CASCADE` |
| `data_aula` | `DATE` | `NOT NULL` |
| `hora_inicio` | `TEXT` | `NOT NULL CHECK (hora_inicio ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$')` |
| `duracao_min` | `INTEGER` | `NOT NULL DEFAULT 60 CHECK (duracao_min >= 15 AND duracao_min <= 240)` |
| `foco_divisao` | `TEXT` | `NULL` |
| `status` | `TEXT` | `NOT NULL DEFAULT 'agendada' CHECK (status IN ('agendada', 'presente', 'falta', 'remarcada'))` |
| `observacoes` | `TEXT` | `NULL` |
| `created_at`, `updated_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT now()` |

Índices: `idx_scheduled_sessions_user_data (user_id, data_aula ASC, hora_inicio ASC)`, `idx_scheduled_sessions_aluno_id`.  
RLS `TO authenticated`: `(select auth.uid()) = user_id` + checagem de propriedade em `public.alunos` em `INSERT`/`UPDATE`.

### 1.3 `public.student_plans` (`F5`)
| Coluna | Tipo | Restrições / Default |
|---|---|---|
| `id` | `UUID` | `PRIMARY KEY DEFAULT gen_random_uuid()` |
| `user_id` | `UUID` | `NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE` |
| `aluno_id` | `UUID` | `NOT NULL UNIQUE REFERENCES public.alunos(id) ON DELETE CASCADE` |
| `nome_plano` | `TEXT` | `NOT NULL CHECK (char_length(trim(nome_plano)) > 0)` |
| `periodicidade` | `TEXT` | `NOT NULL DEFAULT 'mensal' CHECK (periodicidade IN ('mensal', 'trimestral', 'semestral', 'pacote', 'personalizado'))` |
| `valor_centavos` | `INTEGER` | `NOT NULL CHECK (valor_centavos >= 0)` |
| `dia_vencimento` | `INTEGER` | `NOT NULL CHECK (dia_vencimento >= 1 AND dia_vencimento <= 31)` |
| `status` | `TEXT` | `NOT NULL DEFAULT 'ativo' CHECK (status IN ('ativo', 'pausado', 'cancelado'))` |
| `created_at`, `updated_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT now()` |

Índice: `idx_student_plans_user_id`.  
RLS `TO authenticated`: `(select auth.uid()) = user_id` + checagem de propriedade em `public.alunos` em `INSERT`/`UPDATE`.

### 1.4 `public.student_payments` (`F5`)
| Coluna | Tipo | Restrições / Default |
|---|---|---|
| `id` | `UUID` | `PRIMARY KEY DEFAULT gen_random_uuid()` |
| `user_id` | `UUID` | `NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE` |
| `aluno_id` | `UUID` | `NOT NULL REFERENCES public.alunos(id) ON DELETE CASCADE` |
| `plan_id` | `UUID` | `NULL REFERENCES public.student_plans(id) ON DELETE SET NULL` |
| `competencia` | `TEXT` | `NOT NULL CHECK (competencia ~ '^\d{4}-(0[1-9]|1[0-2])$')` |
| `descricao` | `TEXT` | `NOT NULL` |
| `valor_centavos` | `INTEGER` | `NOT NULL CHECK (valor_centavos >= 0)` |
| `data_vencimento` | `DATE` | `NOT NULL` |
| `data_pagamento` | `DATE` | `NULL` |
| `forma_pagamento` | `TEXT` | `NULL CHECK (forma_pagamento IS NULL OR forma_pagamento IN ('pix', 'dinheiro', 'cartao', 'transferencia', 'outra'))` |
| `status` | `TEXT` | `NOT NULL DEFAULT 'pendente' CHECK (status IN ('pendente', 'pago', 'cancelado'))` |
| `observacoes` | `TEXT` | `NULL` |
| `created_at`, `updated_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT now()` |

Índices:
- `idx_student_payments_user_comp (user_id, competencia DESC)`
- `idx_student_payments_aluno_id`
- `idx_student_payments_plan_id`
- **Anti-duplicidade**: `CREATE UNIQUE INDEX idx_student_payments_unique_plan_competencia ON public.student_payments (aluno_id, competencia) WHERE plan_id IS NOT NULL AND status <> 'cancelado'`

RLS `TO authenticated`: `(select auth.uid()) = user_id` + checagem de propriedade em `public.alunos` (e `student_plans` quando não nulo) em `INSERT`/`UPDATE`.

### 1.5 `public.student_share_links` (`F6`)
| Coluna | Tipo | Restrições / Default |
|---|---|---|
| `id` | `UUID` | `PRIMARY KEY DEFAULT gen_random_uuid()` |
| `user_id` | `UUID` | `NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE` |
| `aluno_id` | `UUID` | `NOT NULL UNIQUE REFERENCES public.alunos(id) ON DELETE CASCADE` |
| `token` | `TEXT` | `NOT NULL UNIQUE CHECK (char_length(token) >= 16)` |
| `is_active` | `BOOLEAN` | `NOT NULL DEFAULT true` |
| `show_assessment_summary` | `BOOLEAN` | `NOT NULL DEFAULT false` |
| `created_at`, `updated_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT now()` |

Índices: `idx_student_share_links_user_id`, `UNIQUE (token)`, `UNIQUE (aluno_id)`.  
RLS `TO authenticated`: `(select auth.uid()) = user_id` + checagem de propriedade em `public.alunos` em `INSERT`/`UPDATE`.

## 2. Bucket Privado `assessment-photos`
- `INSERT INTO storage.buckets (id, name, public) VALUES ('assessment-photos', 'assessment-photos', false) ON CONFLICT (id) DO UPDATE SET public = false;`
- Policies `storage.objects` (`TO authenticated`): apenas pastas cujo 1º segmento seja `(select auth.uid())::text`.

## 3. Payload Whitelisted da RPC `public.get_public_student_portal(p_token TEXT)`
Retorna `NULL` se token não existir ou `is_active = false`, ou JSONB:
```json
{
  "student": { "nome": "Ana", "objetivo": "Hipertrofia" },
  "trainer": { "displayName": "Prof. Rafael", "cref": "CREF 123456-G/SP", "instagram": "@rafael", "signatureQuote": "Constância." },
  "activePlan": [{ "rotuloDivisao": "Treino A", "templateNome": "Empurrar", "workoutText": "...", "totalExercicios": 5, "totalSeries": 16, "volumeTotal": 4200 }],
  "recentWorkouts": [{ "id": "...", "dataTreino": "2026-12-27", "tipoTreino": "Treino A", "totalExercicios": 5, "totalSeries": 16, "totalRepeticoes": 160, "volumeTotal": 4200, "exercises": [] }],
  "stats": { "sessionsLast30d": 12, "totalSessions": 48 },
  "latestAssessment": null
}
```
(`latestAssessment` só é preenchido quando `show_assessment_summary = true`, contendo apenas `dataAvaliacao`, `pesoKg`, `alturaCm`, `imc`, `percentualGordura` — zero fotos e zero observações.)

## 4. Regras de Validação de Domínio (Cliente)
- `computeBmi(pesoKg, alturaCm)`: `pesoKg / ((alturaCm / 100) ** 2)` com 1 casa decimal; `null` se altura ausente/inválida.
- `detectScheduleConflicts(sessions)`: detecta pares do mesmo dia cujo intervalo `[inicio, inicio + duracao)` se sobrepõe (ignora status `'remarcada'` se desejar ou inclui aviso claro).
- `getPaymentDisplayStatus(payment, referenceDate)`: se `status === 'pago'` → `'pago'`; se `'cancelado'` → `'cancelado'`; senão se `vencimento < hoje` → `'atrasado'`; senão se `vencimento <= hoje + 5d` → `'vencendo'`; senão `'pendente'`.
- `formatCurrencyBrl(centavos)`: formata em `pt-BR` (`R$ 1.250,00`).
