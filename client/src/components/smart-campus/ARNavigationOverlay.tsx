import { useEffect, useRef } from "react";
import { Camera, Navigation2 } from "lucide-react";
import { CyberButton } from "@/components/FuturisticUI";
import type { RouteOption } from "@shared/smart-campus";

// This AR overlay is camera-based and lightweight by design so it runs on common phones during demos.
// It does not require a full headset, but it still presents directional cues over live video.

interface ARNavigationOverlayProps {
  open: boolean;
  route: RouteOption | null;
  onClose: () => void;
}

export function ARNavigationOverlay({ open, route, onClose }: ARNavigationOverlayProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    if (!open || !videoRef.current) return;
    let stream: MediaStream | null = null;

    navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false })
      .then((mediaStream) => {
        stream = mediaStream;
        if (videoRef.current) {
          videoRef.current.srcObject = mediaStream;
          videoRef.current.play().catch(() => undefined);
        }
      })
      .catch(() => undefined);

    return () => {
      stream?.getTracks().forEach((track) => track.stop());
      if (videoRef.current) videoRef.current.srcObject = null;
    };
  }, [open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[1300] bg-black/90">
      <video ref={videoRef} className="absolute inset-0 h-full w-full object-cover opacity-80" muted playsInline />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(0,240,255,0.18),transparent_35%),linear-gradient(180deg,rgba(0,0,0,0.15),rgba(0,0,0,0.65))]" />

      <div className="absolute left-1/2 top-20 -translate-x-1/2 rounded-full border border-primary/30 bg-black/45 px-5 py-3 text-center backdrop-blur-md">
        <p className="text-xs uppercase tracking-[0.4em] text-primary/80">AR Navigation</p>
        <p className="mt-2 text-sm text-foreground">{route?.steps[0]?.instruction ?? "Point your camera down the path to begin."}</p>
      </div>

      <div className="absolute inset-x-0 top-1/2 flex -translate-y-1/2 justify-center">
        <div className="relative flex h-44 w-44 items-center justify-center rounded-full border border-primary/30 bg-primary/10 shadow-[0_0_60px_rgba(0,240,255,0.22)]">
          <div className="absolute inset-4 animate-pulse rounded-full border border-primary/20" />
          <Navigation2 className="h-20 w-20 animate-[float_2.2s_ease-in-out_infinite] text-primary" />
        </div>
      </div>

      <div className="absolute bottom-8 left-1/2 flex w-[min(92vw,720px)] -translate-x-1/2 items-end justify-between gap-4 rounded-[28px] border border-white/10 bg-black/45 p-5 backdrop-blur-xl">
        <div className="flex items-center gap-3">
          <div className="rounded-2xl border border-primary/20 bg-primary/10 p-3 text-primary">
            <Camera className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs uppercase tracking-[0.3em] text-primary/80">Next Turn</p>
            <p className="mt-2 text-lg font-semibold text-foreground">{route?.steps[1]?.title ?? "Continue forward"}</p>
            <p className="text-sm text-muted-foreground">{Math.round(route?.distanceMeters ?? 0)} meters remaining</p>
          </div>
        </div>
        <CyberButton variant="danger" onClick={onClose}>
          Exit AR
        </CyberButton>
      </div>
    </div>
  );
}
