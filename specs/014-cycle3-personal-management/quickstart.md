# Quickstart de Validação: Ciclo 3 — Gestão Completa do Personal

**Feature**: `014-cycle3-personal-management`  
**Date**: 2026-12-28

## Pré-requisitos
- Projeto Supabase `FitTracker Pro` (`efjqymevcxgsyuewftsd`) em estado `ACTIVE_HEALTHY`.
- Aplicar `flexi-train-reports/supabase/migrations/20261228120000_cycle3_personal_management.sql` e conferir advisors de segurança (zero erros nas 5 novas tabelas, bucket `assessment-photos` privado e `get_public_student_portal` sem `search_path` mutável).

## Portões Automatizados
```powershell
npm --prefix flexi-train-reports test
npm --prefix flexi-train-reports run lint
npx --prefix flexi-train-reports tsc --noEmit -p flexi-train-reports/tsconfig.app.json
npm --prefix flexi-train-reports run build
```

## Validação Funcional Ponta a Ponta
1. **Avaliação Física (`F2`)**: cadastrar 2 avaliações em `/students/:id` (1 com apenas peso, outra com altura/medidas/fotos opcionais) → confirmar IMC automático, gráfico, comparativo lado a lado com diferenças com sinal e fotos privadas via signed URL.
2. **Agenda (`F3`)**: acessar `/schedule`, agendar aulas (testando aviso de conflito sem bloquear dupla), marcar **Presente** e **Falta** (confirmar taxa de presença) e clicar em **Iniciar Sessão ao Vivo** a partir de **Quem treina hoje** (na Agenda e no Dashboard).
3. **Financeiro (`F5`)**: configurar plano mensal em `/students/:id` (testar dia `31` em fevereiro), ir em `/finance`, clicar em **Gerar cobranças do mês** 2× seguidas (confirmar zero duplicidade), marcar uma como **Pago**, conferir KPIs `R$` e testar **Lembrete WhatsApp**.
4. **Portal Público (`F6`)**: gerar link em `/students/:id`, abrir `/portal/<token>` sem login → confirmar exibição de Ficha Ativa, últimos treinos, identidade do personal e respeito ao toggle de avaliação física, **sem** dados financeiros/e-mail/telefone/fotos; regenerar/desativar link e confirmar que o antigo passa a exibir tela de link indisponível.
