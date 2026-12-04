import React, { useEffect, useRef, useState } from 'react';
import {
  Disc3,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { synthEngine } from '../audio/synthEngine';
import { SYNTH_TRACKS } from '../audio/tracks';

interface MusicPlayerDeckProps {
  currentTrackIndex: number;
  isPlaying: boolean;
  elapsedSeconds: number;
  musicVolume: number;
  sfxEnabled: boolean;
  onTogglePlay: () => void;
  onPrevTrack: () => void;
  onNextTrack: () => void;
  onSelectTrack: (index: number) => void;
  onSeek: (seconds: number) => void;
  onVolumeChange: (volume: number) => void;
  onToggleSfx: () => void;
}

function formatTime(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export const MusicPlayerDeck: React.FC<MusicPlayerDeckProps> = ({
  currentTrackIndex,
  isPlaying,
  elapsedSeconds,
  musicVolume,
  sfxEnabled,
  onTogglePlay,
  onPrevTrack,
  onNextTrack,
  onSelectTrack,
  onSeek,
  onVolumeChange,
  onToggleSfx,
}) => {
  const track = SYNTH_TRACKS[currentTrackIndex] ?? SYNTH_TRACKS[0];
  const [imageFailed, setImageFailed] = useState(false);
  const [bars, setBars] = useState<number[]>(() => Array(16).fill(8));
  const freqBufferRef = useRef<Uint8Array<ArrayBuffer>>(new Uint8Array(new ArrayBuffer(32)));

  useEffect(() => {
    setImageFailed(false);
  }, [track.coverImage]);

  useEffect(() => {
    let rafId = 0;
    const updateBars = () => {
      if (isPlaying) {
        synthEngine.getFrequencyData(freqBufferRef.current);
        const data = freqBufferRef.current;
        const nextBars = Array.from({ length: 16 }, (_, idx) => {
          const val = data[idx] ?? 0;
          return Math.max(8, Math.round((val / 255) * 100));
        });
        setBars(nextBars);
      } else {
        setBars((prev) => {
          if (prev.every((v) => v <= 8)) return prev;
          return prev.map((v) => Math.max(8, Math.round(v * 0.8)));
        });
      }
      rafId = window.requestAnimationFrame(updateBars);
    };
    rafId = window.requestAnimationFrame(updateBars);
    return () => window.cancelAnimationFrame(rafId);
  }, [isPlaying]);

  const progressPct = Math.min(100, Math.max(0, (elapsedSeconds / track.durationSeconds) * 100));

  const handleProgressClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    onSeek(Math.round(ratio * track.durationSeconds));
  };

  return (
    <section
      id="synth-deck"
      aria-label="Synthwave music player"
      className="rounded-2xl border border-purple-400/20 bg-[#150B29]/95 p-5 flex flex-col gap-5"
    >
      {/* Deck Header */}
      <div className="flex items-center justify-between border-b border-purple-400/15 pb-3">
        <h2 className="text-base font-bold tracking-tight text-white">Synthwave Deck</h2>
        <span className="text-xs font-mono tabular-nums text-purple-300/75">
          {String(currentTrackIndex + 1).padStart(2, '0')} / {String(SYNTH_TRACKS.length).padStart(2, '0')}
        </span>
      </div>

      {/* Album Artwork + Now Playing Info */}
      <div className="flex items-center gap-4">
        <div className="relative w-20 h-20 rounded-xl overflow-hidden border border-pink-400/30 bg-[#22123F] shrink-0">
          {!imageFailed ? (
            <img
              src={track.coverImage}
              alt={`${track.title} album artwork`}
              referrerPolicy="no-referrer"
              onError={() => setImageFailed(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-purple-900 via-fuchsia-900 to-pink-700">
              <Disc3 className="w-8 h-8 text-pink-200" aria-hidden="true" />
            </div>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <h3 className="text-base font-bold text-white truncate">{track.title}</h3>
          <p className="text-sm text-purple-200/80 truncate mt-0.5">{track.artist}</p>
          <p className="text-xs font-mono text-purple-300/65 mt-1.5 truncate">
            {track.bpm} BPM · {track.musicalKey}
          </p>
        </div>
      </div>

      {/* Live Spectrum Visualizer */}
      <div
        aria-hidden="true"
        className="h-10 flex items-end gap-1 px-1 pt-2 border-b border-purple-400/15 pb-2"
      >
        {bars.map((heightPct, idx) => (
          <div
            key={idx}
            className="flex-1 rounded-t-sm transition-transform duration-75"
            style={{
              height: `${heightPct}%`,
              background:
                idx % 2 === 0
                  ? 'linear-gradient(to top, #9333EA, #FF3B9A)'
                  : 'linear-gradient(to top, #7E22CE, #F472B6)',
            }}
          />
        ))}
      </div>

      {/* Progress Scrubber */}
      <div className="flex flex-col gap-1.5">
        <div
          role="slider"
          tabIndex={0}
          aria-label="Track progress"
          aria-valuemin={0}
          aria-valuemax={track.durationSeconds}
          aria-valuenow={Math.round(elapsedSeconds)}
          onClick={handleProgressClick}
          onKeyDown={(e) => {
            if (e.key === 'ArrowRight') onSeek(Math.min(track.durationSeconds, elapsedSeconds + 10));
            if (e.key === 'ArrowLeft') onSeek(Math.max(0, elapsedSeconds - 10));
          }}
          className="h-2 w-full rounded-full bg-purple-950/90 border border-purple-400/20 overflow-hidden cursor-pointer focus-visible:outline-2 focus-visible:outline-pink-400"
        >
          <div
            className="h-full bg-gradient-to-r from-purple-400 to-pink-500 transition-[width] duration-150"
            style={{ width: `${progressPct}%` }}
          />
        </div>
        <div className="flex items-center justify-between text-xs font-mono tabular-nums text-purple-300/75">
          <span>{formatTime(elapsedSeconds)}</span>
          <span>{formatTime(track.durationSeconds)}</span>
        </div>
      </div>

      {/* Transport Controls: Skip Back / Play-Pause / Skip Next */}
      <div className="flex items-center justify-center gap-4">
        <button
          type="button"
          onClick={onPrevTrack}
          aria-label="Previous track"
          className="w-10 h-10 rounded-lg border border-purple-400/25 bg-[#1E1038] hover:bg-[#2B174D] text-purple-100 flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-pink-400"
        >
          <SkipBack className="w-4 h-4" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={onTogglePlay}
          aria-label={isPlaying ? 'Pause music' : 'Play music'}
          className="w-12 h-12 rounded-xl bg-pink-500 hover:bg-pink-400 text-white flex items-center justify-center transition-colors shadow-[0_0_20px_rgba(255,59,154,0.4)] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pink-300"
        >
          {isPlaying ? (
            <Pause className="w-5 h-5 fill-current" aria-hidden="true" />
          ) : (
            <Play className="w-5 h-5 fill-current ml-0.5" aria-hidden="true" />
          )}
        </button>

        <button
          type="button"
          onClick={onNextTrack}
          aria-label="Next track"
          className="w-10 h-10 rounded-lg border border-purple-400/25 bg-[#1E1038] hover:bg-[#2B174D] text-purple-100 flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-pink-400"
        >
          <SkipForward className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>

      {/* Volume & SFX Balance */}
      <div className="flex items-center justify-between gap-3 border-t border-purple-400/15 pt-4">
        <div className="flex items-center gap-2.5 flex-1 min-w-0">
          <Volume2 className="w-4 h-4 text-purple-300/80 shrink-0" aria-hidden="true" />
          <input
            type="range"
            min={0}
            max={100}
            value={Math.round(musicVolume * 100)}
            onChange={(e) => onVolumeChange(Number(e.target.value) / 100)}
            aria-label="Music volume"
            className="vapor-slider w-full"
          />
        </div>

        <button
          type="button"
          onClick={onToggleSfx}
          aria-pressed={sfxEnabled}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            sfxEnabled
              ? 'border-pink-400/35 bg-pink-500/15 text-pink-200 hover:bg-pink-500/25'
              : 'border-purple-400/20 bg-[#1E1038] text-purple-300/70 hover:text-purple-100'
          }`}
        >
          {sfxEnabled ? (
            <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
          ) : (
            <VolumeX className="w-3.5 h-3.5" aria-hidden="true" />
          )}
          {sfxEnabled ? 'SFX On' : 'SFX Off'}
        </button>
      </div>

      {/* 3-Track Playlist */}
      <div className="border-t border-purple-400/15 pt-4">
        <div className="text-xs font-medium text-purple-300/75 mb-2.5">Playlist</div>
        <div className="divide-y divide-purple-400/10">
          {SYNTH_TRACKS.map((item, idx) => {
            const active = idx === currentTrackIndex;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTrack(idx)}
                className={`w-full flex items-center gap-3 py-2.5 px-2 rounded-lg text-left transition-colors cursor-pointer ${
                  active
                    ? 'bg-pink-500/12 text-white'
                    : 'hover:bg-purple-500/10 text-purple-100/85'
                }`}
              >
                <span className="text-xs font-mono tabular-nums text-purple-300/70 w-5 shrink-0">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <img
                  src={item.coverImage}
                  alt=""
                  referrerPolicy="no-referrer"
                  className="w-9 h-9 rounded-md object-cover border border-purple-400/20 shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <div className={`text-sm font-medium truncate ${active ? 'text-pink-200' : 'text-white'}`}>
                    {item.title}
                  </div>
                  <div className="text-xs text-purple-300/65 truncate">{item.artist}</div>
                </div>
                <span className="text-xs font-mono tabular-nums text-purple-300/70 shrink-0">
                  {formatTime(item.durationSeconds)}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};
