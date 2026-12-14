import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "@/hooks/use-toast";
import {
  getBrowserBluetooth,
  HEART_RATE_MEASUREMENT_CHAR_UUID,
  HEART_RATE_SERVICE_UUID,
  INITIAL_HR_SUMMARY,
  isWebBluetoothSupported,
  parseHeartRateMeasurement,
  recordHeartRateSample,
  type HeartRateSessionSummary,
  type WebBluetoothDevice,
  type WebBluetoothRemoteGATTCharacteristic,
} from "@/lib/heartRateBluetooth";

export type BluetoothConnectionStatus =
  | "unsupported"
  | "disconnected"
  | "connecting"
  | "connected";

export function useBluetoothHeartRate() {
  const [status, setStatus] = useState<BluetoothConnectionStatus>(() =>
    isWebBluetoothSupported() ? "disconnected" : "unsupported"
  );
  const [deviceName, setDeviceName] = useState<string | null>(null);
  const [summary, setSummary] = useState<HeartRateSessionSummary>(INITIAL_HR_SUMMARY);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const deviceRef = useRef<WebBluetoothDevice | null>(null);
  const characteristicRef = useRef<WebBluetoothRemoteGATTCharacteristic | null>(null);
  const manualDisconnectRef = useRef(false);

  const handleCharacteristicValueChanged = useCallback((event: Event) => {
    const target = event.target as unknown as { value?: DataView | null };
    if (!target?.value) return;

    const bpm = parseHeartRateMeasurement(target.value);
    if (bpm === null) return;

    setSummary((prev) => recordHeartRateSample(prev, bpm));
  }, []);

  const cleanupConnection = useCallback(() => {
    if (characteristicRef.current) {
      characteristicRef.current.removeEventListener(
        "characteristicvaluechanged",
        handleCharacteristicValueChanged
      );
      characteristicRef.current.stopNotifications?.().catch(() => {
        /* noop */
      });
      characteristicRef.current = null;
    }

    if (deviceRef.current?.gatt?.connected) {
      deviceRef.current.gatt.disconnect();
    }
  }, [handleCharacteristicValueChanged]);

  const handleDisconnected = useCallback(() => {
    if (characteristicRef.current) {
      characteristicRef.current.removeEventListener(
        "characteristicvaluechanged",
        handleCharacteristicValueChanged
      );
      characteristicRef.current = null;
    }

    setStatus("disconnected");
    if (!manualDisconnectRef.current) {
      toast({
        title: "Sensor Bluetooth desconectado",
        description: "O histórico de BPM coletado nesta sessão foi preservado.",
      });
    }
    manualDisconnectRef.current = false;
  }, [handleCharacteristicValueChanged]);

  useEffect(() => {
    return () => {
      manualDisconnectRef.current = true;
      if (deviceRef.current) {
        deviceRef.current.removeEventListener("gattserverdisconnected", handleDisconnected);
      }
      cleanupConnection();
    };
  }, [cleanupConnection, handleDisconnected]);

  const connect = useCallback(async () => {
    const bluetooth = getBrowserBluetooth();
    if (!bluetooth) {
      setStatus("unsupported");
      return;
    }

    setErrorMessage(null);
    setStatus("connecting");
    manualDisconnectRef.current = false;

    try {
      const device = await bluetooth.requestDevice({
        filters: [{ services: [HEART_RATE_SERVICE_UUID] }],
        optionalServices: [HEART_RATE_SERVICE_UUID],
      });

      if (deviceRef.current && deviceRef.current !== device) {
        deviceRef.current.removeEventListener("gattserverdisconnected", handleDisconnected);
        cleanupConnection();
      }

      deviceRef.current = device;
      device.addEventListener("gattserverdisconnected", handleDisconnected);

      if (!device.gatt) {
        throw new Error("Dispositivo sem servidor GATT compatível.");
      }

      const server = await device.gatt.connect();
      const service = await server.getPrimaryService(HEART_RATE_SERVICE_UUID);
      const characteristic = await service.getCharacteristic(HEART_RATE_MEASUREMENT_CHAR_UUID);

      await characteristic.startNotifications();
      characteristic.addEventListener(
        "characteristicvaluechanged",
        handleCharacteristicValueChanged
      );

      characteristicRef.current = characteristic;
      setDeviceName(device.name || "Monitor Cardíaco BLE");
      setStatus("connected");

      toast({
        title: "Monitor cardíaco conectado",
        description: `${device.name || "Sensor BLE"} pronto para leitura em tempo real.`,
      });
    } catch (error) {
      const errName = error instanceof Error ? error.name : "";
      // Usuário fechou a janela do seletor Bluetooth sem escolher dispositivo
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
  }, [cleanupConnection, handleCharacteristicValueChanged, handleDisconnected]);

  const disconnect = useCallback(() => {
    manualDisconnectRef.current = true;
    cleanupConnection();
    setStatus(isWebBluetoothSupported() ? "disconnected" : "unsupported");
  }, [cleanupConnection]);

  const resetSummary = useCallback(() => {
    setSummary(INITIAL_HR_SUMMARY);
  }, []);

  return {
    status,
    deviceName,
    summary,
    errorMessage,
    connect,
    disconnect,
    resetSummary,
  };
}
