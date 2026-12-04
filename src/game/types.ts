export type GameState = 'TITLE_MENU' | 'PLAYING' | 'PAUSED' | 'WAVE_CLEAR' | 'GAME_OVER';

export type DifficultyMode = 'normal' | 'turbo';

export interface GameStats {
  score: number;
  highScore: number;
  isNewRecord: boolean;
  wave: number;
  lives: number;
  shotsFired: number;
  shotsHit: number;
  invadersDefeated: number;
}
