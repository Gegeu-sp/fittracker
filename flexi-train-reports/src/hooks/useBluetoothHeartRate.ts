import { createContext, useContext } from "react";
import type { HeartRateSessionSummary } from "@/lib/heartRateBluetooth";

export type BluetoothConnectionStatus =
  | "unsupported"
  | "disconnected"
  | "connecting"
  | "reconnecting"
  | "connected";

export interface BluetoothHeartRateContextValue {
  status: BluetoothConnectionStatus;
  deviceName: string | null;
  canReconnect: boolean;
  reconnectAttempt: number;
  summary: HeartRateSessionSummary;
  errorMessage: string | null;
  connect: () => Promise<void>;
  reconnect: () => Promise<void>;
  disconnect: () => void;
  resetSummary: () => void;
  hydrateSummaryIfEmpty: (draftSummary?: HeartRateSessionSummary | null) => void;
}

export const BluetoothHeartRateContext =
  createContext<BluetoothHeartRateContextValue | null>(null);

export function useBluetoothHeartRate(): BluetoothHeartRateContextValue {
  const ctx = useContext(BluetoothHeartRateContext);
  if (!ctx) {
    throw new Error(
      "useBluetoothHeartRate deve ser utilizado dentro de BluetoothHeartRateProvider.",
    );
  }
  return ctx;
}
