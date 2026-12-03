import { useCallback, useEffect, useRef, useState } from 'react';
import { HarborSoundscape } from './audio/soundscape';
import { BellIcon, GitHubIcon, PauseIcon, PlayIcon } from './components/Icons';
import { InkCanvasStage, type InkCanvasStageHandle } from './components/InkCanvasStage';
import { ReadingChrome } from './components/ReadingChrome';
import { STORY_CHAPTERS, STORY_META } from './data/story';
import { useScrollChoreography } from './hooks/useScrollChoreography';

function readInitialReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function App() {
  const stageRef = useRef<InkCanvasStageHandle | null>(null);
  const soundRef = useRef<HarborSoundscape | null>(null);

  const [scrollProgress, setScrollProgress] = useState(0);
  const [activeChapterId, setActiveChapterId] = useState('cover');
  const [autoScroll, setAutoScroll] = useState(false);
  const [soundOn, setSoundOn] = useState(false);
  const [calmMotion, setCalmMotion] = useState<boolean>(readInitialReducedMotion);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [bellStrikes, setBellStrikes] = useState(0);

  useScrollChoreography(calmMotion);

  // Initialize and clean up Web Audio engine
  useEffect(() => {
    const soundscape = new HarborSoundscape();
    soundRef.current = soundscape;
    return () => {
      soundscape.dispose();
      soundRef.current = null;
    };
  }, []);

  // Track prefers-reduced-motion live changes
  useEffect(() => {
    if (!window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (event: MediaQueryListEvent) => {
      setCalmMotion(event.matches);
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // Throttled rAF scroll tracker driving 3D camera, chapter indicator, and sound mood
  useEffect(() => {
    let ticking = false;

    const measureScroll = () => {
      ticking = false;
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const progress = Math.max(0, Math.min(1, window.scrollY / maxScroll));
      setScrollProgress(progress);
      soundRef.current?.updateScrollMood(progress);

      // Determine active chapter from DOM positions
      const viewportMid = window.scrollY + window.innerHeight * 0.42;
      let current = 'cover';
      for (const chapter of STORY_CHAPTERS) {
        const el = document.getElementById(chapter.id);
        if (el && el.offsetTop <= viewportMid) {
          current = chapter.id;
        }
      }
      setActiveChapterId(current);
    };

    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(measureScroll);
      }
    };

    measureScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  // Auto-scroll cinematic reading mode (pauses immediately on manual wheel, touch, or arrow key)
  useEffect(() => {
    if (!autoScroll) return;

    let rafId = 0;
    let lastTime = performance.now();

    const stopAuto = () => {
      setAutoScroll(false);
    };

    const step = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      if (window.scrollY >= maxScroll - 2) {
        setAutoScroll(false);
        return;
      }
      const pxPerSecond = calmMotion ? 56 : 74;
      window.scrollBy({ top: pxPerSecond * dt, behavior: 'auto' });
      rafId = window.requestAnimationFrame(step);
    };

    const onKeyInterrupt = (event: KeyboardEvent) => {
      if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End', ' '].includes(event.key)) {
        stopAuto();
      }
    };

    window.addEventListener('wheel', stopAuto, { passive: true });
    window.addEventListener('touchstart', stopAuto, { passive: true });
    window.addEventListener('keydown', onKeyInterrupt);
    rafId = window.requestAnimationFrame(step);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('wheel', stopAuto);
      window.removeEventListener('touchstart', stopAuto);
      window.removeEventListener('keydown', onKeyInterrupt);
    };
  }, [autoScroll, calmMotion]);

  const handleToggleSound = useCallback(async () => {
    const next = !soundOn;
    setSoundOn(next);
    if (soundRef.current) {
      await soundRef.current.setEnabled(next);
      soundRef.current.updateScrollMood(scrollProgress);
    }
  }, [soundOn, scrollProgress]);

  const handleSelectChapter = useCallback(
    (chapterId: string) => {
      setAutoScroll(false);
      const target = document.getElementById(chapterId);
      if (target) {
        target.scrollIntoView({ behavior: calmMotion ? 'auto' : 'smooth', block: 'start' });
      }
    },
    [calmMotion],
  );

  const handleStrikeBell = useCallback(() => {
    setBellStrikes((prev) => prev + 1);
    stageRef.current?.triggerBellStrike();
    soundRef.current?.playBellStrike();
  }, []);

  return (
    <>
      <InkCanvasStage ref={stageRef} scrollProgress={scrollProgress} calmMotion={calmMotion} />

      <ReadingChrome
        activeChapterId={activeChapterId}
        autoScroll={autoScroll}
        soundOn={soundOn}
        calmMotion={calmMotion}
        drawerOpen={drawerOpen}
        onToggleAutoScroll={() => setAutoScroll((prev) => !prev)}
        onToggleSound={() => {
          void handleToggleSound();
        }}
        onToggleCalmMotion={() => setCalmMotion((prev) => !prev)}
        onSetDrawerOpen={setDrawerOpen}
        onSelectChapter={handleSelectChapter}
      />

      <main id="story-content" className="story-main">
        {/* Opening Cover Spread */}
        <section id="cover" className="story-cover" aria-labelledby="cover-heading">
          <div className="story-cover-inner">
            <div className="cover-plate">
              <p className="cover-dateline">Banda Strait, November 1978</p>
              <h1 id="cover-heading" className="cover-title">
                {STORY_META.title}
              </h1>
              <p className="cover-premise">{STORY_META.premise}</p>
              <div className="cover-actions">
                <a
                  className="action-primary"
                  href="#low-water"
                  onClick={(event) => {
                    event.preventDefault();
                    handleSelectChapter('low-water');
                  }}
                >
                  Begin Chapter I
                </a>
                <button
                  type="button"
                  className="action-secondary"
                  aria-pressed={autoScroll}
                  onClick={() => setAutoScroll((prev) => !prev)}
                >
                  {autoScroll ? <PauseIcon /> : <PlayIcon />}
                  <span>{autoScroll ? 'Pause auto-scroll' : 'Read with auto-scroll'}</span>
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Five Scroll-Driven Literary Chapters */}
        {STORY_CHAPTERS.map((chapter) => {
          const isDawn = chapter.id === 'first-light';
          return (
            <section
              key={chapter.id}
              id={chapter.id}
              className="story-chapter"
              aria-labelledby={`heading-${chapter.id}`}
            >
              <div
                className="chapter-opener-wrap"
                data-motion={chapter.openerMotion}
              >
                <div className={`chapter-opener ${isDawn ? 'chapter-opener-dawn' : ''}`}>
                  <p className="chapter-meta">{chapter.timeStamp}</p>
                  <h2 id={`heading-${chapter.id}`} className="chapter-heading">
                    <span className="chapter-roman">{chapter.roman}</span>
                    {chapter.title}
                  </h2>
                </div>
              </div>

              <div className="beats-stream">
                {chapter.beats.map((beat) => {
                  const isWide = beat.frame === 'raw-kinetic';
                  return (
                    <div key={beat.id} className={`beat-row beat-row-${beat.align}`}>
                      <div
                        className={`beat-motion-shell ${isWide ? 'beat-motion-shell-wide' : ''} frame-${beat.frame}`}
                        data-motion={beat.motion}
                        data-tilt={beat.tiltDeg ?? 0}
                      >
                        <article className={`story-panel panel-${beat.tone}`}>
                          {beat.paragraphs.map((text, idx) => (
                            <p key={idx}>{text}</p>
                          ))}
                          {beat.spokenLine && (
                            <blockquote
                              className="story-spoken"
                              data-motion={beat.align === 'right' ? 'slide-left' : 'slide-right'}
                              data-motion-role="inner"
                            >
                              {beat.spokenLine}
                            </blockquote>
                          )}
                        </article>
                      </div>
                    </div>
                  );
                })}
              </div>

              {chapter.interactiveBell && (
                <div className="bell-stage-wrap" data-motion="rise-parallax">
                  <div className="bell-stage-panel">
                    <h3 className="bell-stage-heading">Sound the submerged bell</h3>
                    <p className="bell-stage-copy">
                      Strike the bronze rim to send a shockwave through the ink sea and signal the boats waiting beyond the reef.
                    </p>
                    <div className="bell-action-row">
                      <button
                        type="button"
                        className="action-primary"
                        onClick={handleStrikeBell}
                      >
                        <BellIcon />
                        <span>Strike the bell</span>
                      </button>
                      <p className="bell-status-note" role="status" aria-live="polite">
                        {bellStrikes === 0
                          ? soundOn
                            ? 'Soundscape active. Strike to ring the bronze bell.'
                            : 'Enable Sound in the top bar to hear the bronze resonance.'
                          : bellStrikes === 1
                            ? 'One ring carried across the reef.'
                            : `${bellStrikes} rings carried across the reef.`}
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </section>
          );
        })}

        {/* Closing Archival Colophon */}
        <footer className="story-footer">
          <div className="colophon-plate">
            <h2 className="colophon-heading">{STORY_META.colophonTitle}</h2>
            <p className="colophon-text">{STORY_META.colophonNote}</p>
            <div className="colophon-actions">
              <a
                className="colophon-link"
                href="#cover"
                onClick={(event) => {
                  event.preventDefault();
                  handleSelectChapter('cover');
                }}
              >
                Return to harbor
              </a>
            </div>
            <div className="colophon-credit">
              <p className="colophon-copyright">
                Created by {STORY_META.author}. &copy; {new Date().getFullYear()} {STORY_META.author}. All rights reserved.
              </p>
              <a
                className="colophon-profile-link"
                href={STORY_META.authorGithubUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                <GitHubIcon />
                <span>GitHub (@{STORY_META.author})</span>
              </a>
            </div>
          </div>
        </footer>
      </main>
    </>
  );
}

export default App;
