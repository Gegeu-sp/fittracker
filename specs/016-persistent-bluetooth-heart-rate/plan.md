# Implementation Plan: Monitor Cardíaco Bluetooth Persistente e Reconexão Automática

**Branch**: `016-persistent-bluetooth-heart-rate` | **Date**: 2026-12-30 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/016-persistent-bluetooth-heart-rate/spec.md`

## Summary

Corrigir definitivamente a desconexão do **Monitor Cardíaco (Bluetooth)** ao trocar de aba interna ou alternar para outro aplicativo no celular elevando o gerenciamento BLE GATT para um `BluetoothHeartRateProvider` global acima de `<Routes>`, removendo `key={\`hr-\${sessionMountKey}\`}` de `WorkoutSession.tsx`, adicionando reconexão automática com backoff exponencial + listeners `visibilitychange`/`focus` + tentativa via `bluetooth.getDevices()`, e exibindo indicador vivo clicável no `AppHeader` fora de `/session` — **zero alterações no banco de dados e zero novas dependências npm**.

## Technical Context

**Language/Version**: TypeScript 5.8, React 18  
**Primary Dependencies**: Vite 5, Tailwind CSS 3.4, shadcn/ui, Lucide Icons, Web Bluetooth API (**zero novas dependências npm**)  
**Storage**: Estado em memória global + `sessionStorage` para `device.id` temporário  
**Testing**: Vitest 2.1.9  
**Target Platform**: Web responsiva (Chrome/Edge Desktop e Android HTTPS)  
**Project Type**: Aplicação web SPA  
**Performance Goals**: Zero desconexões em navegação interna; reconexão silenciosa automática em segundos ao retornar à aba  
**Constraints**: Zero alterações no banco, compatibilidade total com `strictNullChecks: false` e ESLint zero erros / zero avisos novos  
**Scale/Scope**: 1 novo componente Provider, ajustes em 5 arquivos existentes e expansão de testes Vitest

## Constitution Check

- **Princípio I (Integridade do Domínio)**: **PASS** — lógica pura de backoff, guarda de reconexão e merge de resumo em `src/lib/heartRateBluetooth.ts`.
- **Princípio II (Segurança)**: **PASS** — zero segredos, conexão encerrada no logout.
- **Princípio III (Arquitetura em Camadas)**: **PASS** — contexto em `.ts` separado do Provider `.tsx`, zero `any`.
- **Princípio IV (Confiabilidade e Resiliência)**: **PASS** — degradação graciosa em navegadores sem Web Bluetooth e preservação integral das leituras em quedas temporárias.
- **Princípio V (Testes Automatizados)**: **PASS** — cobertura Vitest para todas as novas funções puras.
- **Princípio VI (Simplicidade)**: **PASS** — escopo mínimo, zero dependências extras.

## Project Structure

```text
specs/016-persistent-bluetooth-heart-rate/
├── spec.md
├── checklists/requirements.md
├── research.md
├── data-model.md
├── quickstart.md
├── plan.md
└── tasks.md

flexi-train-reports/src/
├── lib/
│   ├── heartRateBluetooth.ts                  # [MOD] getDevices, backoff, merge, sessionStorage helpers
│   └── __tests__/heartRateBluetooth.test.ts   # [MOD] novos testes Vitest
├── hooks/
│   └── useBluetoothHeartRate.ts               # [MOD] context + tipos + hook consumidor
├── components/
│   ├── AppHeader.tsx                          # [MOD] pílula viva BPM / Reconectando fora de /session
│   ├── WorkoutSession.tsx                     # [MOD] remover key={hr-${sessionMountKey}}
│   └── session/
│       ├── BluetoothHeartRateProvider.tsx     # [NEW] conexão persistente + auto-reconnect + visibilitychange
│       └── HeartRateBluetoothCard.tsx         # [MOD] consumir contexto global + estado reconnecting
└── App.tsx                                    # [MOD] envolver shell autenticado com BluetoothHeartRateProvider
```

**Structure Decision**: Reutiliza exatamente a arquitetura em camadas já estabelecida no FitTracker (`src/lib` + `src/hooks` + `src/components/session`).

## Complexity Tracking

Nenhuma violação à Constituição FitTracker v1.0.0.
