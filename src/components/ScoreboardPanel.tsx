import React from 'react';
import { Trophy } from 'lucide-react';
import { GameStats } from '../game/types';

interface ScoreboardPanelProps {
  stats: GameStats;
  onResetHighScore: () => void;
}

const PixelIcon: React.FC<{ color: string; rows: string[] }> = ({ color, rows }) => (
  <svg
    viewBox={`0 0 ${rows[0].length} ${rows.length}`}
    className="w-6 h-4 shrink-0"
    aria-hidden="true"
  >
    {rows.map((line, r) =>
      line.split('').map((ch, c) =>
        ch === '#' ? <rect key={`${r}-${c}`} x={c} y={r} width={1} height={1} fill={color} /> : null
      )
    )}
  </svg>
);

const SQUID_MINI = [
  '...##...',
  '..####..',
  '.######.',
  '##.##.##',
  '########',
  '.#.##.#.',
];

const CRAB_MINI = [
  '..#.....#..',
  '..#######..',
  '.##.###.##.',
  '###########',
  '#.#######.#',
  '...##.##...',
];

const OCTOPUS_MINI = [
  '....####....',
  '.##########.',
  '###..##..###',
  '############',
  '..##.##.##..',
];

const UFO_MINI = [
  '....######....',
  '..##########..',
  '.##.##.##.##.#',
  '##############',
  '..##..##..##..',
];

const SHIP_MINI = [
  '....#....',
  '...###...',
  '.#######.',
  '#########',
];

export const ScoreboardPanel: React.FC<ScoreboardPanelProps> = ({ stats, onResetHighScore }) => {
  return (
    <aside
      id="scoreboard"
      aria-label="Arcade scoreboard and controls"
      className="rounded-2xl border border-purple-400/20 bg-[#150B29]/95 p-5 flex flex-col gap-5"
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-purple-400/15 pb-3">
        <h2 className="text-base font-bold tracking-tight text-white">Scoreboard</h2>
        <Trophy className="w-4 h-4 text-pink-400" aria-hidden="true" />
      </div>

      {/* High Score Counter */}
      <div className="flex flex-col gap-1">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-purple-300/75">High Score</span>
          {stats.isNewRecord && stats.score > 0 && (
            <span className="text-xs font-semibold text-pink-400">New Best</span>
          )}
        </div>
        <div className="text-3xl font-mono font-bold tabular-nums tracking-tight text-pink-400">
          {stats.highScore.toLocaleString()}
        </div>
      </div>

      {/* Current Score, Wave & Lives */}
      <div className="grid grid-cols-2 gap-4 border-t border-purple-400/15 pt-4">
        <div>
          <div className="text-xs font-medium text-purple-300/75 mb-1">Current Score</div>
          <div className="text-xl font-mono font-bold tabular-nums text-white">
            {stats.score.toLocaleString()}
          </div>
        </div>
        <div>
          <div className="text-xs font-medium text-purple-300/75 mb-1">Wave</div>
          <div className="text-xl font-mono font-bold tabular-nums text-purple-100">
            {String(stats.wave).padStart(2, '0')}
          </div>
        </div>
      </div>

      {/* Lives Indicator (Icons + Explicit Count) */}
      <div className="flex items-center justify-between border-t border-purple-400/15 pt-4">
        <span className="text-xs font-medium text-purple-300/75">Shield Ships</span>
        <div className="flex items-center gap-2.5">
          <div className="flex items-center gap-1.5">
            {Array.from({ length: 3 }, (_, idx) => (
              <div
                key={idx}
                className={idx < stats.lives ? 'opacity-100' : 'opacity-20'}
              >
                <PixelIcon color="#F5EEFF" rows={SHIP_MINI} />
              </div>
            ))}
          </div>
          <span className="text-xs font-mono tabular-nums text-purple-200">
            {stats.lives} / 3
          </span>
        </div>
      </div>

      {/* Invader Point Values */}
      <div className="border-t border-purple-400/15 pt-4">
        <div className="text-xs font-medium text-purple-300/75 mb-3">Target Values</div>
        <div className="flex flex-col gap-2.5 text-xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5 text-purple-100">
              <PixelIcon color="#FB923C" rows={UFO_MINI} />
              <span>Mystery Saucer</span>
            </div>
            <span className="font-mono tabular-nums text-orange-300">50–300 pts</span>
          </div>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5 text-purple-100">
              <PixelIcon color="#FF3B9A" rows={SQUID_MINI} />
              <span>Command Squid</span>
            </div>
            <span className="font-mono tabular-nums text-pink-300">30 pts</span>
          </div>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5 text-purple-100">
              <PixelIcon color="#C084FC" rows={CRAB_MINI} />
              <span>Orbital Crab</span>
            </div>
            <span className="font-mono tabular-nums text-purple-300">20 pts</span>
          </div>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5 text-purple-100">
              <PixelIcon color="#F9A8D4" rows={OCTOPUS_MINI} />
              <span>Scout Octopus</span>
            </div>
            <span className="font-mono tabular-nums text-pink-200">10 pts</span>
          </div>
        </div>
      </div>

      {/* Controls Summary */}
      <div className="border-t border-purple-400/15 pt-4">
        <div className="text-xs font-medium text-purple-300/75 mb-2.5">Keyboard Controls</div>
        <div className="flex flex-col gap-1.5 text-xs text-purple-200/80">
          <div className="flex items-center justify-between">
            <span>Move Ship</span>
            <span className="font-mono text-purple-100">← → / A D</span>
          </div>
          <div className="flex items-center justify-between">
            <span>Fire Laser</span>
            <span className="font-mono text-purple-100">Space / W</span>
          </div>
          <div className="flex items-center justify-between">
            <span>Pause Arcade</span>
            <span className="font-mono text-purple-100">P / Esc</span>
          </div>
          <div className="flex items-center justify-between">
            <span>Play / Pause Music</span>
            <span className="font-mono text-purple-100">M</span>
          </div>
        </div>
      </div>

      {stats.highScore > 0 && (
        <button
          type="button"
          onClick={onResetHighScore}
          className="text-left text-xs text-purple-300/60 hover:text-pink-300 transition-colors cursor-pointer pt-1"
        >
          Reset saved high score
        </button>
      )}
    </aside>
  );
};
