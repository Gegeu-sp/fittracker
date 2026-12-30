# Quickstart & Validation Guide: Monitor Cardíaco Bluetooth Persistente

**Feature**: `016-persistent-bluetooth-heart-rate`

## Validação Automatizada
- `npm --prefix flexi-train-reports test`
- `npm --prefix flexi-train-reports run lint`
- `npx --prefix flexi-train-reports tsc --noEmit -p flexi-train-reports/tsconfig.app.json`
- `npm --prefix flexi-train-reports run build`

## Cenários Manuais (Chrome Android / Desktop com cinta BLE)
1. **Navegação interna (US1)**: Em `/session`, conecte a cinta cardíaca. Navegue para `/students`, `/schedule` e `/`. Confirme que o indicador **`♥ XX BPM`** aparece no topo e não há toast de desconexão. Volte para `/session` e confirme continuidade das amostras e médias.
2. **Troca de modelo / rascunho (US1)**: Com a cinta conectada, carregue um modelo ou descarte o rascunho em `/session`. Confirme que a cinta permanece conectada.
3. **Alternar de app no celular (US2)**: Com a cinta conectada, abra o WhatsApp/outro app por 10–30 segundos e volte para o FitTracker. Confirme que ou permaneceu conectada ou exibiu **Reconectando...** e restabeleceu automaticamente preservando todas as médias de BPM.
4. **Desconexão explícita e logout (US3)**: Clique em **Desconectar Sensor** — confirme que não reconecta ao sair/voltar de aba. Reconecte e clique em **Sair** — confirme limpeza imediata da conexão.
