import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Crosshair, Pause, Play, RotateCcw } from 'lucide-react';
import { synthEngine } from './audio/synthEngine';
import { SYNTH_TRACKS } from './audio/tracks';
import { MusicPlayerDeck } from './components/MusicPlayerDeck';
import { ScoreboardPanel } from './components/ScoreboardPanel';
import { SpaceInvadersCanvas } from './game/SpaceInvadersCanvas';
import { DifficultyMode, GameState, GameStats } from './game/types';

const HIGH_SCORE_STORAGE_KEY = 'vapor_invaders_high_score';

function loadHighScore(): number {
  try {
    const raw = window.localStorage.getItem(HIGH_SCORE_STORAGE_KEY);
    const parsed = raw ? Number(raw) : 0;
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  } catch {
    return 0;
  }
}

function saveHighScore(score: number): void {
  try {
    window.localStorage.setItem(HIGH_SCORE_STORAGE_KEY, String(score));
  } catch {
    // Ignore storage errors in restricted environments
  }
}

export default function App() {
  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [difficulty, setDifficulty] = useState<DifficultyMode>('normal');
  const [resetToken, setResetToken] = useState(0);

  const [stats, setStats] = useState<GameStats>(() => ({
    score: 0,
    highScore: loadHighScore(),
    isNewRecord: false,
    wave: 1,
    lives: 3,
    shotsFired: 0,
    shotsHit: 0,
    invadersDefeated: 0,
  }));

  // Music Player State
  const [currentTrackIndex, setCurrentTrackIndex] = useState(0);
  const [isMusicPlaying, setIsMusicPlaying] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [musicVolume, setMusicVolume] = useState(0.65);
  const [sfxEnabled, setSfxEnabled] = useState(true);
  const userManuallyPausedRef = useRef(false);

  const touchInputRef = useRef({ left: false, right: false, fire: false });

  // Persist high score whenever it increases
  useEffect(() => {
    if (stats.highScore > 0) {
      saveHighScore(stats.highScore);
    }
  }, [stats.highScore]);

  // Track elapsed playback timer & auto-advance to next track at track end
  useEffect(() => {
    if (!isMusicPlaying) return;
    const interval = window.setInterval(() => {
      setElapsedSeconds((prev) => {
        const track = SYNTH_TRACKS[currentTrackIndex] ?? SYNTH_TRACKS[0];
        if (prev + 1 >= track.durationSeconds) {
          const nextIdx = (currentTrackIndex + 1) % SYNTH_TRACKS.length;
          setCurrentTrackIndex(nextIdx);
          synthEngine.selectTrack(nextIdx, true);
          return 0;
        }
        return prev + 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [isMusicPlaying, currentTrackIndex]);

  const handleToggleMusic = useCallback(() => {
    if (isMusicPlaying) {
      userManuallyPausedRef.current = true;
      synthEngine.pauseMusic();
      setIsMusicPlaying(false);
    } else {
      userManuallyPausedRef.current = false;
      synthEngine.startMusic(currentTrackIndex);
      setIsMusicPlaying(true);
    }
  }, [isMusicPlaying, currentTrackIndex]);

  const handleSelectTrack = useCallback((index: number) => {
    const normalized = ((index % SYNTH_TRACKS.length) + SYNTH_TRACKS.length) % SYNTH_TRACKS.length;
    userManuallyPausedRef.current = false;
    setCurrentTrackIndex(normalized);
    setElapsedSeconds(0);
    synthEngine.selectTrack(normalized, true);
    setIsMusicPlaying(true);
  }, []);

  const handlePrevTrack = useCallback(() => {
    if (elapsedSeconds > 4) {
      setElapsedSeconds(0);
      synthEngine.selectTrack(currentTrackIndex, isMusicPlaying);
      return;
    }
    handleSelectTrack(currentTrackIndex - 1);
  }, [currentTrackIndex, elapsedSeconds, handleSelectTrack, isMusicPlaying]);

  const handleNextTrack = useCallback(() => {
    handleSelectTrack(currentTrackIndex + 1);
  }, [currentTrackIndex, handleSelectTrack]);

  const handleSeek = useCallback((seconds: number) => {
    setElapsedSeconds(seconds);
  }, []);

  const handleVolumeChange = useCallback((vol: number) => {
    setMusicVolume(vol);
    synthEngine.setMusicVolume(vol);
  }, []);

  const handleToggleSfx = useCallback(() => {
    setSfxEnabled((prev) => {
      const next = !prev;
      synthEngine.setSfxEnabled(next);
      return next;
    });
  }, []);

  // Keyboard shortcut 'M' to toggle music anywhere
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.code === 'KeyM') {
        e.preventDefault();
        handleToggleMusic();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleToggleMusic]);

  const startFreshGame = useCallback(() => {
    setStats((prev) => ({
      score: 0,
      highScore: prev.highScore,
      isNewRecord: false,
      wave: 1,
      lives: 3,
      shotsFired: 0,
      shotsHit: 0,
      invadersDefeated: 0,
    }));
    setResetToken((n) => n + 1);
    setGameState('PLAYING');

    // Start synthwave soundtrack automatically when launching a game unless manually paused
    if (!isMusicPlaying && !userManuallyPausedRef.current) {
      synthEngine.startMusic(currentTrackIndex);
      setIsMusicPlaying(true);
    }
  }, [currentTrackIndex, isMusicPlaying]);

  const handleTogglePause = useCallback(() => {
    setGameState((prev) => {
      if (prev === 'PLAYING') return 'PAUSED';
      if (prev === 'PAUSED') return 'PLAYING';
      return prev;
    });
  }, []);

  const handleResetHighScore = useCallback(() => {
    saveHighScore(0);
    setStats((prev) => ({ ...prev, highScore: 0, isNewRecord: false }));
  }, []);

  const scrollToSection = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  return (
    <div className="relative min-h-screen flex flex-col bg-[#0B0616] text-[#F5EEFF] overflow-hidden">
      {/* Subtle 80s Vaporwave Horizon Background & Global Scanlines */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 75% 45% at 50% 10%, rgba(168, 85, 247, 0.22), transparent 70%), radial-gradient(ellipse 60% 40% at 50% 90%, rgba(255, 59, 154, 0.16), transparent 70%)',
          }}
        />
        <div className="vapor-horizon-grid absolute left-0 right-0 bottom-0 h-[44vh] opacity-55" />
        <div className="vapor-scanlines-global absolute inset-0 opacity-60" />
      </div>

      {/* Top Bar (3-zone contract: Wordmark — 4 concise links — 1 primary action) */}
      <header className="relative z-10 border-b border-purple-400/20 bg-[#0E071D]/85 backdrop-blur-md">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-8">
          <a
            href="#arcade-window"
            className="text-lg font-extrabold tracking-tight text-white whitespace-nowrap shrink-0"
          >
            Vapor Invaders
          </a>

          <nav
            aria-label="Primary sections"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-purple-200/80"
          >
            <button
              type="button"
              onClick={() => scrollToSection('arcade-window')}
              className="hover:text-pink-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Arcade
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('scoreboard')}
              className="hover:text-pink-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              High Score
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('synth-deck')}
              className="hover:text-pink-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Synth Deck
            </button>
            <button
              type="button"
              onClick={handleToggleMusic}
              className="hover:text-pink-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isMusicPlaying ? 'Pause Music' : 'Play Music'}
            </button>
          </nav>

          <div className="flex items-center shrink-0">
            {gameState === 'PLAYING' || gameState === 'PAUSED' ? (
              <button
                type="button"
                onClick={handleTogglePause}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-pink-500 hover:bg-pink-400 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {gameState === 'PLAYING' ? (
                  <>
                    <Pause className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                    Pause Game
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                    Resume Game
                  </>
                )}
              </button>
            ) : (
              <button
                type="button"
                onClick={startFreshGame}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-pink-500 hover:bg-pink-400 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {gameState === 'GAME_OVER' ? (
                  <>
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    Play Again
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                    Start Game
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main 3-Column Vaporwave Arcade Workstation */}
      <main className="relative z-10 flex-1 w-full max-w-[1360px] mx-auto px-4 sm:px-8 py-6 lg:py-8 flex items-center">
        <div className="w-full grid grid-cols-1 lg:grid-cols-[270px_minmax(0,1fr)_320px] gap-6 items-start">
          {/* Left Column: High Score & Arcade Telemetry (Order 2 on mobile, 1 on desktop) */}
          <div className="order-2 lg:order-1">
            <ScoreboardPanel stats={stats} onResetHighScore={handleResetHighScore} />
          </div>

          {/* Center Window: Space Invaders CRT Cabinet (Order 1 on mobile, 2 on desktop) */}
          <section
            id="arcade-window"
            aria-label="Space Invaders game window"
            className="order-1 lg:order-2 flex flex-col items-center gap-4"
          >
            {/* Compact Mobile Score Strip above canvas on small screens */}
            <div className="w-full max-w-[600px] flex lg:hidden items-center justify-between px-4 py-2.5 rounded-xl border border-purple-400/20 bg-[#150B29]/95 text-xs">
              <div>
                <span className="text-purple-300/75 mr-1.5">Score</span>
                <span className="font-mono font-bold tabular-nums text-white">
                  {stats.score.toLocaleString()}
                </span>
              </div>
              <div>
                <span className="text-purple-300/75 mr-1.5">Best</span>
                <span className="font-mono font-bold tabular-nums text-pink-400">
                  {stats.highScore.toLocaleString()}
                </span>
              </div>
              <div>
                <span className="text-purple-300/75 mr-1.5">Wave</span>
                <span className="font-mono font-bold tabular-nums text-purple-100">
                  {stats.wave}
                </span>
              </div>
            </div>

            <SpaceInvadersCanvas
              gameState={gameState}
              difficulty={difficulty}
              stats={stats}
              resetToken={resetToken}
              touchInputRef={touchInputRef}
              onStartGame={startFreshGame}
              onResumeGame={handleTogglePause}
              onRestartGame={startFreshGame}
              onTogglePause={handleTogglePause}
              onSetDifficulty={setDifficulty}
              onStatsChange={setStats}
              onGameStateChange={setGameState}
            />

            {/* Touch Controls Bar for mobile/tablet play */}
            <div className="w-full max-w-[600px] flex lg:hidden items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-label="Move left"
                  onPointerDown={() => {
                    touchInputRef.current.left = true;
                  }}
                  onPointerUp={() => {
                    touchInputRef.current.left = false;
                  }}
                  onPointerLeave={() => {
                    touchInputRef.current.left = false;
                  }}
                  onPointerCancel={() => {
                    touchInputRef.current.left = false;
                  }}
                  className="w-14 h-12 rounded-xl border border-purple-400/25 bg-[#150B29] active:bg-pink-500/30 text-white flex items-center justify-center select-none touch-none"
                >
                  <ArrowLeft className="w-5 h-5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label="Move right"
                  onPointerDown={() => {
                    touchInputRef.current.right = true;
                  }}
                  onPointerUp={() => {
                    touchInputRef.current.right = false;
                  }}
                  onPointerLeave={() => {
                    touchInputRef.current.right = false;
                  }}
                  onPointerCancel={() => {
                    touchInputRef.current.right = false;
                  }}
                  className="w-14 h-12 rounded-xl border border-purple-400/25 bg-[#150B29] active:bg-pink-500/30 text-white flex items-center justify-center select-none touch-none"
                >
                  <ArrowRight className="w-5 h-5" aria-hidden="true" />
                </button>
              </div>

              <button
                type="button"
                aria-label="Fire laser"
                onPointerDown={() => {
                  touchInputRef.current.fire = true;
                }}
                onPointerUp={() => {
                  touchInputRef.current.fire = false;
                }}
                onPointerLeave={() => {
                  touchInputRef.current.fire = false;
                }}
                onPointerCancel={() => {
                  touchInputRef.current.fire = false;
                }}
                className="flex-1 max-w-[180px] h-12 rounded-xl bg-pink-500 active:bg-pink-400 text-white font-semibold text-sm flex items-center justify-center gap-2 select-none touch-none"
              >
                <Crosshair className="w-4 h-4" aria-hidden="true" />
                Fire
              </button>
            </div>
          </section>

          {/* Right Column: Synthwave Music Player Deck (Order 3) */}
          <div className="order-3">
            <MusicPlayerDeck
              currentTrackIndex={currentTrackIndex}
              isPlaying={isMusicPlaying}
              elapsedSeconds={elapsedSeconds}
              musicVolume={musicVolume}
              sfxEnabled={sfxEnabled}
              onTogglePlay={handleToggleMusic}
              onPrevTrack={handlePrevTrack}
              onNextTrack={handleNextTrack}
              onSelectTrack={handleSelectTrack}
              onSeek={handleSeek}
              onVolumeChange={handleVolumeChange}
              onToggleSfx={handleToggleSfx}
            />
          </div>
        </div>
      </main>
    </div>
  );
}
