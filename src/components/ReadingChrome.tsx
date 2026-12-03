import { useEffect, useRef } from 'react';
import { STORY_CHAPTERS, STORY_META } from '../data/story';
import {
  ChapterListIcon,
  CloseIcon,
  PauseIcon,
  PlayIcon,
  SoundOffIcon,
  SoundOnIcon,
  WaveMotionIcon,
} from './Icons';

interface ReadingChromeProps {
  activeChapterId: string;
  autoScroll: boolean;
  soundOn: boolean;
  calmMotion: boolean;
  drawerOpen: boolean;
  onToggleAutoScroll: () => void;
  onToggleSound: () => void;
  onToggleCalmMotion: () => void;
  onSetDrawerOpen: (open: boolean) => void;
  onSelectChapter: (chapterId: string) => void;
}

export function ReadingChrome({
  activeChapterId,
  autoScroll,
  soundOn,
  calmMotion,
  drawerOpen,
  onToggleAutoScroll,
  onToggleSound,
  onToggleCalmMotion,
  onSetDrawerOpen,
  onSelectChapter,
}: ReadingChromeProps) {
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const triggerBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!drawerOpen) return;
    closeBtnRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onSetDrawerOpen(false);
        triggerBtnRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [drawerOpen, onSetDrawerOpen]);

  return (
    <>
      <a className="skip-link" href="#story-content">
        Skip to story
      </a>

      <header className="reading-header">
        <div className="reading-header-inner">
          <a
            className="brand-mark"
            href="#cover"
            onClick={(event) => {
              event.preventDefault();
              onSelectChapter('cover');
            }}
          >
            <span className="brand-seal" aria-hidden="true">
              N
            </span>
            <span>{STORY_META.title}</span>
          </a>

          <div className="chrome-controls">
            <button
              type="button"
              className="chrome-btn"
              aria-pressed={autoScroll}
              aria-label={autoScroll ? 'Pause auto-scroll' : 'Start auto-scroll'}
              onClick={onToggleAutoScroll}
            >
              {autoScroll ? <PauseIcon /> : <PlayIcon />}
              <span className="chrome-btn-text">{autoScroll ? 'Pause scroll' : 'Auto-scroll'}</span>
            </button>

            <button
              type="button"
              className="chrome-btn"
              aria-pressed={soundOn}
              aria-label={soundOn ? 'Mute harbor soundscape' : 'Enable harbor soundscape'}
              onClick={onToggleSound}
            >
              {soundOn ? <SoundOnIcon /> : <SoundOffIcon />}
              <span className="chrome-btn-text">{soundOn ? 'Sound on' : 'Sound off'}</span>
            </button>

            <button
              type="button"
              className="chrome-btn"
              aria-pressed={calmMotion}
              aria-label={calmMotion ? 'Restore storm motion' : 'Switch to calm motion'}
              onClick={onToggleCalmMotion}
            >
              <WaveMotionIcon />
              <span className="chrome-btn-text">{calmMotion ? 'Calm motion' : 'Storm motion'}</span>
            </button>

            <button
              ref={triggerBtnRef}
              type="button"
              className="chrome-btn chrome-btn-chapters"
              aria-expanded={drawerOpen}
              aria-controls="mobile-chapter-drawer"
              onClick={() => onSetDrawerOpen(true)}
            >
              <ChapterListIcon />
              <span className="chrome-btn-text">Chapters</span>
            </button>
          </div>
        </div>
      </header>

      {/* Desktop vertical ink-thread chapter navigation */}
      <nav className="chapter-rail" aria-label="Story chapters">
        <div className="chapter-rail-track">
          <a
            className="chapter-rail-link"
            href="#cover"
            aria-current={activeChapterId === 'cover' ? 'location' : undefined}
            onClick={(event) => {
              event.preventDefault();
              onSelectChapter('cover');
            }}
          >
            <span className="chapter-rail-label">Prologue</span>
            <span className="chapter-rail-tick" aria-hidden="true" />
          </a>

          {STORY_CHAPTERS.map((chapter) => (
            <a
              key={chapter.id}
              className="chapter-rail-link"
              href={`#${chapter.id}`}
              aria-current={activeChapterId === chapter.id ? 'location' : undefined}
              onClick={(event) => {
                event.preventDefault();
                onSelectChapter(chapter.id);
              }}
            >
              <span className="chapter-rail-label">
                {chapter.roman}. {chapter.title}
              </span>
              <span className="chapter-rail-tick" aria-hidden="true" />
            </a>
          ))}
        </div>
      </nav>

      {/* Mobile & tablet custom chapter drawer */}
      {drawerOpen && (
        <>
          <div
            className="drawer-backdrop"
            aria-hidden="true"
            onClick={() => {
              onSetDrawerOpen(false);
              triggerBtnRef.current?.focus();
            }}
          />
          <aside
            id="mobile-chapter-drawer"
            className="chapter-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Jump to chapter"
          >
            <div className="chapter-drawer-head">
              <h2 className="chapter-drawer-title">Chapters</h2>
              <button
                ref={closeBtnRef}
                type="button"
                className="chrome-btn"
                aria-label="Close chapters drawer"
                onClick={() => {
                  onSetDrawerOpen(false);
                  triggerBtnRef.current?.focus();
                }}
              >
                <CloseIcon />
              </button>
            </div>

            <nav aria-label="Chapter index">
              <ul className="chapter-drawer-list">
                <li>
                  <a
                    className="chapter-drawer-link"
                    href="#cover"
                    aria-current={activeChapterId === 'cover' ? 'location' : undefined}
                    onClick={(event) => {
                      event.preventDefault();
                      onSelectChapter('cover');
                      onSetDrawerOpen(false);
                    }}
                  >
                    <span className="chapter-drawer-roman">0</span>
                    <span>Prologue</span>
                  </a>
                </li>
                {STORY_CHAPTERS.map((chapter) => (
                  <li key={chapter.id}>
                    <a
                      className="chapter-drawer-link"
                      href={`#${chapter.id}`}
                      aria-current={activeChapterId === chapter.id ? 'location' : undefined}
                      onClick={(event) => {
                        event.preventDefault();
                        onSelectChapter(chapter.id);
                        onSetDrawerOpen(false);
                      }}
                    >
                      <span className="chapter-drawer-roman">{chapter.roman}</span>
                      <span>{chapter.title}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          </aside>
        </>
      )}
    </>
  );
}
