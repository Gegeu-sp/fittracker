import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { toast } from "@/hooks/use-toast";
import {
  BluetoothHeartRateContext,
  type BluetoothConnectionStatus,
  type BluetoothHeartRateContextValue,
} from "@/hooks/useBluetoothHeartRate";
import {
  HEART_RATE_MEASUREMENT_CHAR_UUID,
  HEART_RATE_SERVICE_UUID,
  INITIAL_HR_SUMMARY,
  MAX_HR_RECONNECT_ATTEMPTS,
  clearLastBleDeviceId,
  getBrowserBluetooth,
  getReconnectDelayMs,
  isWebBluetoothSupported,
  loadLastBleDeviceId,
  mergeRestoredHeartRateSummary,
  parseHeartRateMeasurement,
  recordHeartRateSample,
  saveLastBleDeviceId,
  shouldAttemptAutoReconnect,
  type HeartRateSessionSummary,
  type WebBluetoothDevice,
  type WebBluetoothRemoteGATTCharacteristic,
} from "@/lib/heartRateBluetooth";

interface BluetoothHeartRateProviderProps {
  children: ReactNode;
}

const BluetoothHeartRateProvider = ({ children }: BluetoothHeartRateProviderProps) => {
  const [status, setStatus] = useState<BluetoothConnectionStatus>(() =>
    isWebBluetoothSupported() ? "disconnected" : "unsupported",
  );
  const [deviceName, setDeviceName] = useState<string | null>(null);
  const [canReconnect, setCanReconnect] = useState(false);
  const [reconnectAttempt, setReconnectAttempt] = useState(0);
  const [summary, setSummary] = useState<HeartRateSessionSummary>({
    ...INITIAL_HR_SUMMARY,
    recentSamples: [],
  });
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const deviceRef = useRef<WebBluetoothDevice | null>(null);
  const characteristicRef = useRef<WebBluetoothRemoteGATTCharacteristic | null>(null);
  const manualDisconnectRef = useRef(false);
  const statusRef = useRef<BluetoothConnectionStatus>(status);
  const attemptCountRef = useRef(0);
  const reconnectTimerRef = useRef<number | null>(null);
  const isAttemptingRef = useRef(false);
  const isMountedRef = useRef(true);

  statusRef.current = status;

  const clearReconnectTimer = useCallback(() => {
    if (reconnectTimerRef.current !== null) {
      window.clearTimeout(reconnectTimerRef.current);
      reconnectTimerRef.current = null;
    }
  }, []);

  const handleCharacteristicValueChanged = useCallback((event: Event) => {
    const target = event.target as unknown as { value?: DataView | null };
    if (!target?.value) return;

    const bpm = parseHeartRateMeasurement(target.value);
    if (bpm === null) return;

    setSummary((prev) => recordHeartRateSample(prev, bpm));
  }, []);

  const detachCharacteristic = useCallback(() => {
    if (!characteristicRef.current) return;
    characteristicRef.current.removeEventListener(
      "characteristicvaluechanged",
      handleCharacteristicValueChanged,
    );
    characteristicRef.current.stopNotifications?.().catch(() => {
      /* noop */
    });
    characteristicRef.current = null;
  }, [handleCharacteristicValueChanged]);

  const disconnectGatt = useCallback(() => {
    detachCharacteristic();
    if (deviceRef.current?.gatt?.connected) {
      deviceRef.current.gatt.disconnect();
    }
  }, [detachCharacteristic]);

  const attachToDevice = useCallback(
    async (device: WebBluetoothDevice, options?: { silent?: boolean }) => {
      if (!device.gatt) {
        throw new Error("Dispositivo sem servidor GATT compatível.");
      }

      const server = await device.gatt.connect();
      const service = await server.getPrimaryService(HEART_RATE_SERVICE_UUID);
      const characteristic = await service.getCharacteristic(HEART_RATE_MEASUREMENT_CHAR_UUID);

      detachCharacteristic();
      await characteristic.startNotifications();
      characteristic.addEventListener(
        "characteristicvaluechanged",
        handleCharacteristicValueChanged,
      );

      characteristicRef.current = characteristic;
      attemptCountRef.current = 0;
      clearReconnectTimer();
      saveLastBleDeviceId(device.id);

      if (!isMountedRef.current) return;
      setDeviceName(device.name || "Monitor Cardíaco BLE");
      setStatus("connected");
      setCanReconnect(false);
      setReconnectAttempt(0);
      setErrorMessage(null);

      if (!options?.silent) {
        toast({
          title: "Monitor cardíaco conectado",
          description: `${device.name || "Sensor BLE"} pronto para leitura em tempo real.`,
        });
      }
    },
    [clearReconnectTimer, detachCharacteristic, handleCharacteristicValueChanged],
  );

  const attemptSilentReconnectRef = useRef<(resetCounter?: boolean) => Promise<void>>(
    async () => undefined,
  );
  const handleDisconnectedRef = useRef<() => void>(() => undefined);

  const resolveKnownDevice = useCallback(async (): Promise<WebBluetoothDevice | null> => {
    if (deviceRef.current?.gatt) {
      return deviceRef.current;
    }

    const storedId = loadLastBleDeviceId();
    const bluetooth = getBrowserBluetooth();
    if (!storedId || !bluetooth?.getDevices) return null;

    try {
      const devices = await bluetooth.getDevices();
      const found = devices.find((d) => d.id === storedId);
      if (found?.gatt) {
        found.addEventListener("gattserverdisconnected", () => handleDisconnectedRef.current());
        deviceRef.current = found;
        return found;
      }
    } catch {
      // Navegador bloqueou ou não suportou getDevices()
    }
    return null;
  }, []);

  const scheduleNextReconnect = useCallback(() => {
    clearReconnectTimer();
    const nextAttemptIndex = attemptCountRef.current;
    if (nextAttemptIndex >= MAX_HR_RECONNECT_ATTEMPTS) {
      if (isMountedRef.current) {
        setStatus("disconnected");
        setCanReconnect(Boolean(deviceRef.current?.gatt || loadLastBleDeviceId()));
        setReconnectAttempt(0);
        toast({
          title: "Sensor Bluetooth desconectado",
          description:
            "Não foi possível reconectar automaticamente. O histórico de BPM foi preservado — toque em Reconectar quando a cinta estiver próxima.",
        });
      }
      return;
    }

    const delayMs = getReconnectDelayMs(nextAttemptIndex);
    if (isMountedRef.current) {
      setStatus("reconnecting");
      setReconnectAttempt(nextAttemptIndex + 1);
      setCanReconnect(true);
    }

    reconnectTimerRef.current = window.setTimeout(() => {
      reconnectTimerRef.current = null;
      void attemptSilentReconnectRef.current(false);
    }, delayMs);
  }, [clearReconnectTimer]);

  const attemptSilentReconnect = useCallback(
    async (resetCounter = false) => {
      if (isAttemptingRef.current || !isMountedRef.current) return;
      if (resetCounter) {
        attemptCountRef.current = 0;
        clearReconnectTimer();
      }

      const canTry = shouldAttemptAutoReconnect({
        manualDisconnect: manualDisconnectRef.current,
        isConnected: statusRef.current === "connected" && Boolean(deviceRef.current?.gatt?.connected),
        isConnecting: statusRef.current === "connecting",
        hasDevice: Boolean(deviceRef.current?.gatt),
        hasStoredDeviceId: Boolean(loadLastBleDeviceId()),
        attemptCount: attemptCountRef.current,
      });

      if (!canTry) return;

      isAttemptingRef.current = true;
      attemptCountRef.current += 1;

      if (isMountedRef.current) {
        setStatus("reconnecting");
        setReconnectAttempt(attemptCountRef.current);
      }

      try {
        const device = await resolveKnownDevice();
        if (!device?.gatt) {
          attemptCountRef.current = MAX_HR_RECONNECT_ATTEMPTS;
          if (isMountedRef.current) {
            setStatus("disconnected");
            setCanReconnect(false);
            setReconnectAttempt(0);
          }
          return;
        }

        if (manualDisconnectRef.current || !isMountedRef.current) return;
        await attachToDevice(device, { silent: true });
      } catch {
        if (!manualDisconnectRef.current && isMountedRef.current) {
          scheduleNextReconnect();
        }
      } finally {
        isAttemptingRef.current = false;
      }
    },
    [attachToDevice, clearReconnectTimer, resolveKnownDevice, scheduleNextReconnect],
  );

  attemptSilentReconnectRef.current = attemptSilentReconnect;

  const handleDisconnected = useCallback(() => {
    detachCharacteristic();
    if (!isMountedRef.current) return;

    if (manualDisconnectRef.current) {
      clearReconnectTimer();
      setStatus(isWebBluetoothSupported() ? "disconnected" : "unsupported");
      setCanReconnect(Boolean(deviceRef.current?.gatt));
      setReconnectAttempt(0);
      return;
    }

    // Queda involuntária: preserva todo o histórico e tenta reconectar com backoff
    attemptCountRef.current = 0;
    scheduleNextReconnect();
  }, [clearReconnectTimer, detachCharacteristic, scheduleNextReconnect]);

  handleDisconnectedRef.current = handleDisconnected;

  // Listener estável anexado uma única vez por dispositivo
  const deviceDisconnectListenerRef = useRef<() => void>(() => handleDisconnectedRef.current());

  // Reconexão imediata ao voltar para o FitTracker (ex.: depois de abrir WhatsApp no celular)
  useEffect(() => {
    const handleResume = () => {
      if (document.visibilityState === "hidden") return;
      if (manualDisconnectRef.current) return;
      const gattConnected = Boolean(deviceRef.current?.gatt?.connected);
      if (gattConnected) return;
      if (deviceRef.current?.gatt || loadLastBleDeviceId()) {
        void attemptSilentReconnectRef.current(true);
      }
    };

    document.addEventListener("visibilitychange", handleResume);
    window.addEventListener("focus", handleResume);

    // Tenta recuperar silenciosamente após recarga da página se já houve pareamento na sessão
    if (loadLastBleDeviceId() && isWebBluetoothSupported()) {
      void attemptSilentReconnectRef.current(true);
    }

    return () => {
      document.removeEventListener("visibilitychange", handleResume);
      window.removeEventListener("focus", handleResume);
    };
  }, []);

  // Limpeza real SOMENTE quando o Provider desmonta (logout / encerramento do app)
  useEffect(() => {
    isMountedRef.current = true;
    const listener = deviceDisconnectListenerRef.current;
    return () => {
      isMountedRef.current = false;
      manualDisconnectRef.current = true;
      clearReconnectTimer();
      if (deviceRef.current) {
        deviceRef.current.removeEventListener("gattserverdisconnected", listener);
      }
      disconnectGatt();
      clearLastBleDeviceId();
    };
  }, [clearReconnectTimer, disconnectGatt]);

  const connect = useCallback(async () => {
    const bluetooth = getBrowserBluetooth();
    if (!bluetooth) {
      setStatus("unsupported");
      return;
    }

    clearReconnectTimer();
    setErrorMessage(null);
    setStatus("connecting");
    setReconnectAttempt(0);
    manualDisconnectRef.current = false;

    try {
      const device = await bluetooth.requestDevice({
        filters: [{ services: [HEART_RATE_SERVICE_UUID] }],
        optionalServices: [HEART_RATE_SERVICE_UUID],
      });

      const listener = deviceDisconnectListenerRef.current;
      if (deviceRef.current && deviceRef.current !== device) {
        deviceRef.current.removeEventListener("gattserverdisconnected", listener);
        disconnectGatt();
      }

      deviceRef.current = device;
      device.removeEventListener("gattserverdisconnected", listener);
      device.addEventListener("gattserverdisconnected", listener);

      await attachToDevice(device);
    } catch (error) {
      const errName = error instanceof Error ? error.name : "";
      if (errName === "NotFoundError") {
        setStatus("disconnected");
        return;
      }

      const msg =
        error instanceof Error
          ? error.message
          : "Não foi possível conectar ao sensor cardíaco.";
      setErrorMessage(msg);
      setStatus("disconnected");
      toast({
        title: "Falha ao conectar Bluetooth",
        description: "Verifique se a cinta cardíaca está ativa e próxima ao dispositivo.",
        variant: "destructive",
      });
    }
  }, [attachToDevice, clearReconnectTimer, disconnectGatt]);

  const reconnect = useCallback(async () => {
    clearReconnectTimer();
    manualDisconnectRef.current = false;
    attemptCountRef.current = 0;
    setErrorMessage(null);
    setStatus("connecting");

    const device = await resolveKnownDevice();
    if (!device?.gatt) {
      await connect();
      return;
    }

    try {
      await attachToDevice(device);
    } catch {
      setCanReconnect(false);
      await connect();
    }
  }, [attachToDevice, clearReconnectTimer, connect, resolveKnownDevice]);

  const disconnect = useCallback(() => {
    manualDisconnectRef.current = true;
    clearReconnectTimer();
    attemptCountRef.current = 0;
    disconnectGatt();
    clearLastBleDeviceId();
    setStatus(isWebBluetoothSupported() ? "disconnected" : "unsupported");
    setCanReconnect(Boolean(deviceRef.current?.gatt));
    setReconnectAttempt(0);
  }, [clearReconnectTimer, disconnectGatt]);

  const resetSummary = useCallback(() => {
    setSummary({ ...INITIAL_HR_SUMMARY, recentSamples: [] });
  }, []);

  const hydrateSummaryIfEmpty = useCallback((draftSummary?: HeartRateSessionSummary | null) => {
    if (!draftSummary || draftSummary.sampleCount <= 0) return;
    setSummary((prev) => mergeRestoredHeartRateSummary(prev, draftSummary));
  }, []);

  const value = useMemo<BluetoothHeartRateContextValue>(
    () => ({
      status,
      deviceName,
      canReconnect,
      reconnectAttempt,
      summary,
      errorMessage,
      connect,
      reconnect,
      disconnect,
      resetSummary,
      hydrateSummaryIfEmpty,
    }),
    [
      status,
      deviceName,
      canReconnect,
      reconnectAttempt,
      summary,
      errorMessage,
      connect,
      reconnect,
      disconnect,
      resetSummary,
      hydrateSummaryIfEmpty,
    ],
  );

  return (
    <BluetoothHeartRateContext.Provider value={value}>
      {children}
    </BluetoothHeartRateContext.Provider>
  );
};

export default BluetoothHeartRateProvider;
