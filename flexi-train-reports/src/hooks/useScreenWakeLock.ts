import { useEffect, useRef, useState } from "react";

interface WakeLockSentinelLike {
  released: boolean;
  release: () => Promise<void>;
  addEventListener?: (type: "release", listener: () => void) => void;
}

interface NavigatorWithWakeLock {
  wakeLock?: {
    request: (type: "screen") => Promise<WakeLockSentinelLike>;
  };
}

/**
 * Encapsulates the Screen Wake Lock API with graceful degradation when
 * unavailable and automatic re-acquisition on tab visibility restore.
 */
export function useScreenWakeLock(enabled: boolean): {
  isSupported: boolean;
  isActive: boolean;
} {
  const isSupported =
    typeof navigator !== "undefined" &&
    Boolean((navigator as NavigatorWithWakeLock).wakeLock?.request);

  const [isActive, setIsActive] = useState(false);
  const sentinelRef = useRef<WakeLockSentinelLike | null>(null);

  useEffect(() => {
    if (!isSupported || !enabled) {
      if (sentinelRef.current && !sentinelRef.current.released) {
        sentinelRef.current.release().catch(() => {
          /* noop */
        });
      }
      sentinelRef.current = null;
      setIsActive(false);
      return;
    }

    let cancelled = false;

    const acquire = async () => {
      try {
        const nav = navigator as NavigatorWithWakeLock;
        if (!nav.wakeLock?.request) return;
        const sentinel = await nav.wakeLock.request("screen");
        if (cancelled) {
          sentinel.release().catch(() => {
            /* noop */
          });
          return;
        }
        sentinelRef.current = sentinel;
        setIsActive(true);
        sentinel.addEventListener?.("release", () => {
          if (!cancelled) setIsActive(false);
        });
      } catch {
        if (!cancelled) setIsActive(false);
      }
    };

    const handleVisibilityChange = () => {
      if (
        document.visibilityState === "visible" &&
        enabled &&
        (!sentinelRef.current || sentinelRef.current.released)
      ) {
        void acquire();
      }
    };

    void acquire();
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      if (sentinelRef.current && !sentinelRef.current.released) {
        sentinelRef.current.release().catch(() => {
          /* noop */
        });
      }
      sentinelRef.current = null;
      setIsActive(false);
    };
  }, [enabled, isSupported]);

  return { isSupported, isActive };
}
