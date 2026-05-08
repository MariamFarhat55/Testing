"use client";

import { useRef, useState, useCallback } from "react";
import { Maximize2, Minimize2, RefreshCw, Loader2 } from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

type GameIframeContainerProps = {
  src: string;
  title: string;
};

export default function GameIframeContainer({
  src,
  title,
}: GameIframeContainerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  /* Fullscreen toggle */
  const toggleFullscreen = useCallback(async () => {
    if (!containerRef.current) return;

    if (!document.fullscreenElement) {
      try {
        await containerRef.current.requestFullscreen();
        setIsFullscreen(true);
      } catch {
        // Fullscreen not supported, ignore
      }
    } else {
      await document.exitFullscreen();
      setIsFullscreen(false);
    }
  }, []);

  /* Reload iframe */
  const reloadIframe = useCallback(() => {
    if (!iframeRef.current) return;
    setIsLoading(true);
    iframeRef.current.src = src;
  }, [src]);

  /* Fullscreen change listener */
  if (typeof window !== "undefined") {
    document.addEventListener("fullscreenchange", () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    });
  }

  return (
    <div
      ref={containerRef}
      className="relative bg-zinc-100"
    >
      {/* Loading overlay */}
      {isLoading && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-zinc-50/90 backdrop-blur-sm">
          <Loader2 className="h-8 w-8 animate-spin text-blue-500" />
          <p className="text-sm font-bold text-zinc-500">جارٍ تحميل اللعبة...</p>
        </div>
      )}

      {/* Floating controls */}
      <div className="absolute end-3 top-3 z-20 flex items-center gap-1.5">
        <TooltipProvider delayDuration={200}>
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                onClick={reloadIframe}
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-zinc-200/80 bg-white/90 text-zinc-600 shadow-sm backdrop-blur-sm transition-colors hover:bg-blue-50 hover:text-blue-600"
                aria-label="إعادة تحميل"
              >
                <RefreshCw className="h-4 w-4" />
              </button>
            </TooltipTrigger>
            <TooltipContent side="bottom" className="text-xs">
              إعادة تحميل
            </TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                onClick={toggleFullscreen}
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-zinc-200/80 bg-white/90 text-zinc-600 shadow-sm backdrop-blur-sm transition-colors hover:bg-blue-50 hover:text-blue-600"
                aria-label={isFullscreen ? "إنهاء الشاشة الكاملة" : "شاشة كاملة"}
              >
                {isFullscreen ? (
                  <Minimize2 className="h-4 w-4" />
                ) : (
                  <Maximize2 className="h-4 w-4" />
                )}
              </button>
            </TooltipTrigger>
            <TooltipContent side="bottom" className="text-xs">
              {isFullscreen ? "إنهاء الشاشة الكاملة" : "شاشة كاملة"}
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </div>

      {/* Iframe */}
      <iframe
        ref={iframeRef}
        src={src}
        title={title}
        onLoad={() => setIsLoading(false)}
        className="block w-full border-0"
        style={{ height: isFullscreen ? "100vh" : "70vh", minHeight: "480px" }}
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; fullscreen"
        sandbox="allow-scripts allow-same-origin allow-popups allow-forms allow-modals"
      />
    </div>
  );
}
