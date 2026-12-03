import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { InkStageEngine, isWebGLAvailable } from '../scene/InkStageEngine';

export interface InkCanvasStageHandle {
  triggerBellStrike: () => void;
}

interface InkCanvasStageProps {
  scrollProgress: number;
  calmMotion: boolean;
}

type StageStatus = 'loading' | 'ready' | 'fallback';

export const InkCanvasStage = forwardRef<InkCanvasStageHandle, InkCanvasStageProps>(
  function InkCanvasStage({ scrollProgress, calmMotion }, ref) {
    const hostRef = useRef<HTMLDivElement | null>(null);
    const engineRef = useRef<InkStageEngine | null>(null);
    const [status, setStatus] = useState<StageStatus>('loading');

    useImperativeHandle(ref, () => ({
      triggerBellStrike: () => {
        engineRef.current?.triggerBellStrike();
      },
    }));

    useEffect(() => {
      const container = hostRef.current;
      if (!container) return;

      if (!isWebGLAvailable()) {
        setStatus('fallback');
        return;
      }

      let engine: InkStageEngine | null = null;
      try {
        engine = new InkStageEngine(container);
        engineRef.current = engine;
        setStatus('ready');
      } catch {
        setStatus('fallback');
      }

      return () => {
        engine?.dispose();
        engineRef.current = null;
      };
    }, []);

    useEffect(() => {
      engineRef.current?.setState({ scrollProgress, calmMotion });
    }, [scrollProgress, calmMotion]);

    return (
      <>
        {status === 'fallback' ? (
          <div className="ink-stage-fallback" aria-hidden="true" />
        ) : (
          <div className="ink-stage-layer" aria-hidden="true">
            <div ref={hostRef} className="ink-stage-canvas" />
          </div>
        )}

        <div className="ink-stage-vignette" aria-hidden="true" />

        {status === 'loading' && (
          <div className="stage-status-banner" role="status" aria-live="polite">
            Preparing sumi-e ink plates for the harbor stage...
          </div>
        )}

        {status === 'fallback' && (
          <div className="stage-status-banner" role="status" aria-live="polite">
            WebGL is unavailable on this browser. Reading in archival print mode.
          </div>
        )}
      </>
    );
  },
);
