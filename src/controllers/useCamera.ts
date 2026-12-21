import Scanner from "qr-scanner";
import { useState, useEffect, useRef, useEffectEvent } from "react";

export function useCamera(scan: (m: string) => void) {
  const onScan = useEffectEvent(scan);
  const video = useRef<HTMLVideoElement>(null),
    [blocked, set] = useState(false),
    [counter, retry] = useState(0);
  useEffect(() => {
    let active = true;
    const camera = new Scanner(
      video.current!,
      (r) => {
        if (active && r.data !== "demo") {
          active = false;
          camera.stop();
          onScan(r.data);
        }
      },
      { preferredCamera: "environment", returnDetailedScanResult: true },
    );
    camera.start().catch(() => {
      if (active) set(true);
    });
    return () => {
      active = false;
      camera.destroy();
    };
  }, [counter]);
  return {
    video,
    blocked,
    retry: () => {
      set(false);
      retry(counter + 1);
    },
  };
}
