import React, { useEffect, useRef } from 'react';
import { Play, RotateCcw } from 'lucide-react';
import { synthEngine } from '../audio/synthEngine';
import {
  BUNKER_TEMPLATE,
  CRAB_FRAMES,
  OCTOPUS_FRAMES,
  PLAYER_SPRITE,
  SQUID_FRAMES,
  UFO_SPRITE,
  drawBitmap,
} from './sprites';
import { DifficultyMode, GameState, GameStats } from './types';

export const CANVAS_WIDTH = 560;
export const CANVAS_HEIGHT = 600;

interface Invader {
  id: number;
  row: number;
  col: number;
  x: number;
  y: number;
  width: number;
  height: number;
  points: number;
  color: string;
  alive: boolean;
}

interface Bullet {
  x: number;
  y: number;
  vy: number;
  width: number;
  height: number;
  color: string;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

interface FloatingText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
}

interface Bunker {
  x: number;
  y: number;
  cellSize: number;
  grid: boolean[][];
}

interface Ufo {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  width: number;
  height: number;
  points: number;
}

interface Star {
  x: number;
  y: number;
  size: number;
  alpha: number;
  twinkleSpeed: number;
}

interface TouchInputState {
  left: boolean;
  right: boolean;
  fire: boolean;
}

interface SpaceInvadersCanvasProps {
  gameState: GameState;
  difficulty: DifficultyMode;
  stats: GameStats;
  resetToken: number;
  touchInputRef: React.MutableRefObject<TouchInputState>;
  onStartGame: () => void;
  onResumeGame: () => void;
  onRestartGame: () => void;
  onTogglePause: () => void;
  onSetDifficulty: (mode: DifficultyMode) => void;
  onStatsChange: (updater: (prev: GameStats) => GameStats) => void;
  onGameStateChange: (next: GameState) => void;
}

export const SpaceInvadersCanvas: React.FC<SpaceInvadersCanvasProps> = ({
  gameState,
  difficulty,
  stats,
  resetToken,
  touchInputRef,
  onStartGame,
  onResumeGame,
  onRestartGame,
  onTogglePause,
  onSetDifficulty,
  onStatsChange,
  onGameStateChange,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const gameStateRef = useRef<GameState>(gameState);
  const difficultyRef = useRef<DifficultyMode>(difficulty);
  const waveRef = useRef<number>(stats.wave);

  gameStateRef.current = gameState;
  difficultyRef.current = difficulty;
  waveRef.current = stats.wave;

  const keysRef = useRef<{ left: boolean; right: boolean; fire: boolean }>({
    left: false,
    right: false,
    fire: false,
  });

  // Mutable simulation state inside ref for 60fps loop without React re-render overhead
  const simRef = useRef<{
    playerX: number;
    playerY: number;
    playerWidth: number;
    playerHeight: number;
    playerCooldown: number;
    playerInvulnTimer: number;
    invaders: Invader[];
    invaderDir: 1 | -1;
    invaderFrame: 0 | 1;
    stepTimer: number;
    playerBullets: Bullet[];
    enemyBullets: Bullet[];
    enemyShootTimer: number;
    bunkers: Bunker[];
    ufo: Ufo;
    ufoSpawnTimer: number;
    particles: Particle[];
    floatingTexts: FloatingText[];
    stars: Star[];
    shakeTimer: number;
    waveClearTimer: number;
    initialized: boolean;
  }>({
    playerX: CANVAS_WIDTH / 2 - 20,
    playerY: CANVAS_HEIGHT - 54,
    playerWidth: 39,
    playerHeight: 21,
    playerCooldown: 0,
    playerInvulnTimer: 0,
    invaders: [],
    invaderDir: 1,
    invaderFrame: 0,
    stepTimer: 0,
    playerBullets: [],
    enemyBullets: [],
    enemyShootTimer: 0.9,
    bunkers: [],
    ufo: { active: false, x: 0, y: 34, vx: 115, width: 48, height: 21, points: 100 },
    ufoSpawnTimer: 11,
    particles: [],
    floatingTexts: [],
    stars: Array.from({ length: 48 }, () => ({
      x: Math.random() * CANVAS_WIDTH,
      y: Math.random() * (CANVAS_HEIGHT - 130),
      size: Math.random() > 0.78 ? 2 : 1,
      alpha: 0.25 + Math.random() * 0.55,
      twinkleSpeed: 1 + Math.random() * 2.5,
    })),
    shakeTimer: 0,
    waveClearTimer: 0,
    initialized: false,
  });

  const createBunkers = (): Bunker[] => {
    const cellSize = 3;
    const bunkerWidth = BUNKER_TEMPLATE[0].length * cellSize;
    const count = 4;
    const marginX = 56;
    const usableWidth = CANVAS_WIDTH - marginX * 2;
    const spacing = (usableWidth - bunkerWidth * count) / (count - 1);

    return Array.from({ length: count }, (_, idx) => ({
      x: Math.round(marginX + idx * (bunkerWidth + spacing)),
      y: CANVAS_HEIGHT - 126,
      cellSize,
      grid: BUNKER_TEMPLATE.map((row) => row.split('').map((ch) => ch === '#')),
    }));
  };

  const createWaveInvaders = (wave: number): Invader[] => {
    const list: Invader[] = [];
    const rows = 5;
    const cols = 11;
    const cellW = 40;
    const cellH = 34;
    const startX = 56;
    const startY = Math.min(72 + (wave - 1) * 12, 132);
    let id = 0;

    for (let r = 0; r < rows; r++) {
      const points = r === 0 ? 30 : r <= 2 ? 20 : 10;
      const color = r === 0 ? '#FF3B9A' : r <= 2 ? '#C084FC' : '#F9A8D4';
      const spriteWidth = r === 0 ? 24 : r <= 2 ? 33 : 36;
      const spriteHeight = 24;

      for (let c = 0; c < cols; c++) {
        list.push({
          id: id++,
          row: r,
          col: c,
          x: startX + c * cellW + Math.floor((36 - spriteWidth) / 2),
          y: startY + r * cellH,
          width: spriteWidth,
          height: spriteHeight,
          points,
          color,
          alive: true,
        });
      }
    }
    return list;
  };

  const resetArena = (wave = 1, keepBunkers = false) => {
    const sim = simRef.current;
    sim.playerX = CANVAS_WIDTH / 2 - sim.playerWidth / 2;
    sim.playerCooldown = 0;
    sim.playerInvulnTimer = 0;
    sim.invaders = createWaveInvaders(wave);
    sim.invaderDir = 1;
    sim.invaderFrame = 0;
    sim.stepTimer = 0;
    sim.playerBullets = [];
    sim.enemyBullets = [];
    sim.enemyShootTimer = 0.85;
    if (!keepBunkers) {
      sim.bunkers = createBunkers();
    }
    sim.ufo.active = false;
    sim.ufoSpawnTimer = 10 + Math.random() * 6;
    sim.particles = [];
    sim.floatingTexts = [];
    sim.shakeTimer = 0;
    sim.waveClearTimer = 0;
    sim.initialized = true;
  };

  // Reset full board when resetToken increments
  useEffect(() => {
    resetArena(1, false);
  }, [resetToken]);

  // Keyboard listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        keysRef.current.left = true;
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        keysRef.current.right = true;
      } else if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        if (gameStateRef.current === 'PLAYING') {
          e.preventDefault();
          keysRef.current.fire = true;
        } else if (gameStateRef.current === 'TITLE_MENU' && e.code === 'Space') {
          e.preventDefault();
          onStartGame();
        }
      } else if (e.code === 'KeyP' || e.code === 'Escape') {
        if (gameStateRef.current === 'PLAYING' || gameStateRef.current === 'PAUSED') {
          e.preventDefault();
          onTogglePause();
        }
      } else if (e.code === 'Enter') {
        if (gameStateRef.current === 'TITLE_MENU') {
          onStartGame();
        } else if (gameStateRef.current === 'GAME_OVER') {
          onRestartGame();
        }
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        keysRef.current.left = false;
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        keysRef.current.right = false;
      } else if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        keysRef.current.fire = false;
      }
    };

    const handleBlur = () => {
      keysRef.current.left = false;
      keysRef.current.right = false;
      keysRef.current.fire = false;
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleBlur);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
    };
  }, [onStartGame, onRestartGame, onTogglePause]);

  // Main 60fps simulation & render loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = CANVAS_WIDTH * dpr;
    canvas.height = CANVAS_HEIGHT * dpr;

    if (!simRef.current.initialized) {
      resetArena(1, false);
    }

    let rafId = 0;
    let lastTime = performance.now();

    const spawnParticles = (x: number, y: number, color: string, count = 14) => {
      const sim = simRef.current;
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 45 + Math.random() * 140;
        sim.particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 0.32 + Math.random() * 0.25,
          maxLife: 0.55,
          color,
          size: Math.random() > 0.5 ? 3 : 2,
        });
      }
    };

    const damageBunkerAt = (bunker: Bunker, hitX: number, hitY: number, radiusCells = 2): boolean => {
      const col = Math.floor((hitX - bunker.x) / bunker.cellSize);
      const row = Math.floor((hitY - bunker.y) / bunker.cellSize);
      if (row < 0 || row >= bunker.grid.length || col < 0 || col >= bunker.grid[0].length) {
        return false;
      }
      if (!bunker.grid[row][col]) {
        return false;
      }
      for (let dr = -radiusCells; dr <= radiusCells; dr++) {
        for (let dc = -radiusCells; dc <= radiusCells; dc++) {
          const rr = row + dr;
          const cc = col + dc;
          if (
            rr >= 0 &&
            rr < bunker.grid.length &&
            cc >= 0 &&
            cc < bunker.grid[0].length &&
            dr * dr + dc * dc <= radiusCells * radiusCells + 1
          ) {
            if (Math.random() > 0.16) {
              bunker.grid[rr][cc] = false;
            }
          }
        }
      }
      bunker.grid[row][col] = false;
      return true;
    };

    const updateSimulation = (dt: number) => {
      const sim = simRef.current;
      const state = gameStateRef.current;
      const isTurbo = difficultyRef.current === 'turbo';

      // Particles & floating texts update gently even during wave clear
      sim.particles = sim.particles.filter((p) => {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.life -= dt;
        return p.life > 0;
      });
      sim.floatingTexts = sim.floatingTexts.filter((ft) => {
        ft.y -= 26 * dt;
        ft.life -= dt;
        return ft.life > 0;
      });

      if (sim.shakeTimer > 0) {
        sim.shakeTimer = Math.max(0, sim.shakeTimer - dt);
      }

      if (state === 'WAVE_CLEAR') {
        sim.waveClearTimer -= dt;
        if (sim.waveClearTimer <= 0) {
          const nextWave = waveRef.current + 1;
          onStatsChange((prev) => ({
            ...prev,
            wave: nextWave,
            score: prev.score + 100 * prev.wave,
            highScore: Math.max(prev.highScore, prev.score + 100 * prev.wave),
            isNewRecord: prev.score + 100 * prev.wave > prev.highScore ? true : prev.isNewRecord,
          }));
          resetArena(nextWave, true);
          onGameStateChange('PLAYING');
        }
        return;
      }

      if (state !== 'PLAYING') return;

      // 1. Player Movement & Firing
      const moveLeft = keysRef.current.left || touchInputRef.current.left;
      const moveRight = keysRef.current.right || touchInputRef.current.right;
      const wantFire = keysRef.current.fire || touchInputRef.current.fire;

      const playerSpeed = isTurbo ? 330 : 275;
      if (moveLeft && !moveRight) {
        sim.playerX = Math.max(18, sim.playerX - playerSpeed * dt);
      } else if (moveRight && !moveLeft) {
        sim.playerX = Math.min(CANVAS_WIDTH - sim.playerWidth - 18, sim.playerX + playerSpeed * dt);
      }

      sim.playerCooldown = Math.max(0, sim.playerCooldown - dt);
      sim.playerInvulnTimer = Math.max(0, sim.playerInvulnTimer - dt);

      const maxBullets = isTurbo ? 3 : 2;
      if (wantFire && sim.playerCooldown <= 0 && sim.playerBullets.length < maxBullets) {
        sim.playerBullets.push({
          x: sim.playerX + sim.playerWidth / 2 - 2,
          y: sim.playerY - 10,
          vy: -480,
          width: 4,
          height: 12,
          color: '#FDF4FF',
        });
        sim.playerCooldown = isTurbo ? 0.17 : 0.23;
        synthEngine.playLaser();
        onStatsChange((prev) => ({ ...prev, shotsFired: prev.shotsFired + 1 }));
      }

      // 2. UFO Spawning & Movement
      if (!sim.ufo.active) {
        sim.ufoSpawnTimer -= dt;
        if (sim.ufoSpawnTimer <= 0) {
          const fromLeft = Math.random() > 0.5;
          const ufoRewards = [50, 100, 150, 300];
          sim.ufo = {
            active: true,
            x: fromLeft ? -50 : CANVAS_WIDTH + 6,
            y: 30,
            vx: fromLeft ? (isTurbo ? 145 : 115) : -(isTurbo ? 145 : 115),
            width: 48,
            height: 21,
            points: ufoRewards[Math.floor(Math.random() * ufoRewards.length)],
          };
        }
      } else {
        sim.ufo.x += sim.ufo.vx * dt;
        if (sim.ufo.x < -70 || sim.ufo.x > CANVAS_WIDTH + 70) {
          sim.ufo.active = false;
          sim.ufoSpawnTimer = 12 + Math.random() * 8;
        }
      }

      // 3. Invaders Discrete March Tempo (accelerates as invaders fall)
      const livingInvaders = sim.invaders.filter((inv) => inv.alive);
      if (livingInvaders.length === 0) {
        synthEngine.playWaveClear();
        sim.waveClearTimer = 1.85;
        onGameStateChange('WAVE_CLEAR');
        return;
      }

      const ratioRemaining = livingInvaders.length / 55;
      const waveFactor = Math.max(0.42, 1 - (waveRef.current - 1) * 0.08);
      const turboFactor = isTurbo ? 0.72 : 1;
      const stepInterval = Math.max(0.065, (0.075 + ratioRemaining * 0.44) * waveFactor * turboFactor);

      sim.stepTimer += dt;
      if (sim.stepTimer >= stepInterval) {
        sim.stepTimer = 0;
        sim.invaderFrame = sim.invaderFrame === 0 ? 1 : 0;

        const stepX = 11 * sim.invaderDir;
        let hitEdge = false;
        for (const inv of livingInvaders) {
          const nextX = inv.x + stepX;
          if (nextX <= 14 || nextX + inv.width >= CANVAS_WIDTH - 14) {
            hitEdge = true;
            break;
          }
        }

        if (hitEdge) {
          sim.invaderDir = sim.invaderDir === 1 ? -1 : 1;
          for (const inv of livingInvaders) {
            inv.y += 18;
          }
        } else {
          for (const inv of livingInvaders) {
            inv.x += stepX;
          }
        }

        // Erode bunkers if invaders march into them, or trigger Game Over if invaders reach player line
        for (const inv of livingInvaders) {
          if (inv.y + inv.height >= sim.playerY) {
            synthEngine.playPlayerHit();
            onStatsChange((prev) => ({ ...prev, lives: 0 }));
            onGameStateChange('GAME_OVER');
            return;
          }
          for (const bunker of sim.bunkers) {
            for (let bx = inv.x; bx <= inv.x + inv.width; bx += 6) {
              for (let by = inv.y; by <= inv.y + inv.height; by += 6) {
                damageBunkerAt(bunker, bx, by, 1);
              }
            }
          }
        }
      }

      // 4. Invader Firing Logic (bottom-most living invader in random column)
      sim.enemyShootTimer -= dt;
      if (sim.enemyShootTimer <= 0) {
        const columnsMap = new Map<number, Invader>();
        for (const inv of livingInvaders) {
          const existing = columnsMap.get(inv.col);
          if (!existing || inv.row > existing.row) {
            columnsMap.set(inv.col, inv);
          }
        }
        const shooters = Array.from(columnsMap.values());
        if (shooters.length > 0) {
          const shooter = shooters[Math.floor(Math.random() * shooters.length)];
          sim.enemyBullets.push({
            x: shooter.x + shooter.width / 2 - 2,
            y: shooter.y + shooter.height + 2,
            vy: (isTurbo ? 275 : 220) + Math.min(80, (waveRef.current - 1) * 14),
            width: 4,
            height: 11,
            color: '#FB923C',
          });
        }
        const baseCooldown = isTurbo ? 0.55 : 0.88;
        sim.enemyShootTimer = Math.max(0.28, baseCooldown - (waveRef.current - 1) * 0.06) + Math.random() * 0.45;
      }

      // 5. Update Player Bullets & Check Hits
      const remainingPlayerBullets: Bullet[] = [];
      for (const bullet of sim.playerBullets) {
        bullet.y += bullet.vy * dt;
        if (bullet.y + bullet.height < 0) continue;

        let consumed = false;

        // Check bunker collision
        for (const bunker of sim.bunkers) {
          if (damageBunkerAt(bunker, bullet.x + bullet.width / 2, bullet.y + 2, 2)) {
            spawnParticles(bullet.x + 2, bullet.y, '#C084FC', 5);
            consumed = true;
            break;
          }
        }
        if (consumed) continue;

        // Check UFO collision
        if (
          sim.ufo.active &&
          bullet.x < sim.ufo.x + sim.ufo.width &&
          bullet.x + bullet.width > sim.ufo.x &&
          bullet.y < sim.ufo.y + sim.ufo.height &&
          bullet.y + bullet.height > sim.ufo.y
        ) {
          consumed = true;
          const pts = sim.ufo.points;
          sim.ufo.active = false;
          sim.ufoSpawnTimer = 14 + Math.random() * 6;
          synthEngine.playUfoHit();
          spawnParticles(sim.ufo.x + sim.ufo.width / 2, sim.ufo.y + 10, '#FB923C', 20);
          sim.floatingTexts.push({
            x: sim.ufo.x + sim.ufo.width / 2,
            y: sim.ufo.y + 8,
            text: `+${pts}`,
            color: '#FB923C',
            life: 1.0,
          });
          onStatsChange((prev) => {
            const nextScore = prev.score + pts;
            const beatRecord = nextScore > prev.highScore;
            return {
              ...prev,
              score: nextScore,
              highScore: beatRecord ? nextScore : prev.highScore,
              isNewRecord: prev.isNewRecord || beatRecord,
              shotsHit: prev.shotsHit + 1,
            };
          });
          continue;
        }

        // Check Invader collision
        for (const inv of sim.invaders) {
          if (!inv.alive) continue;
          if (
            bullet.x < inv.x + inv.width &&
            bullet.x + bullet.width > inv.x &&
            bullet.y < inv.y + inv.height &&
            bullet.y + bullet.height > inv.y
          ) {
            inv.alive = false;
            consumed = true;
            synthEngine.playInvaderHit(inv.row);
            spawnParticles(inv.x + inv.width / 2, inv.y + inv.height / 2, inv.color, 14);
            sim.floatingTexts.push({
              x: inv.x + inv.width / 2,
              y: inv.y,
              text: `+${inv.points}`,
              color: inv.color,
              life: 0.7,
            });
            onStatsChange((prev) => {
              const nextScore = prev.score + inv.points;
              const beatRecord = nextScore > prev.highScore;
              return {
                ...prev,
                score: nextScore,
                highScore: beatRecord ? nextScore : prev.highScore,
                isNewRecord: prev.isNewRecord || beatRecord,
                shotsHit: prev.shotsHit + 1,
                invadersDefeated: prev.invadersDefeated + 1,
              };
            });
            break;
          }
        }

        if (!consumed) {
          remainingPlayerBullets.push(bullet);
        }
      }
      sim.playerBullets = remainingPlayerBullets;

      // 6. Update Enemy Bullets & Check Collisions
      const remainingEnemyBullets: Bullet[] = [];
      for (const bullet of sim.enemyBullets) {
        bullet.y += bullet.vy * dt;
        if (bullet.y > CANVAS_HEIGHT) continue;

        let consumed = false;

        // Bunker hit
        for (const bunker of sim.bunkers) {
          if (damageBunkerAt(bunker, bullet.x + bullet.width / 2, bullet.y + bullet.height - 2, 2)) {
            spawnParticles(bullet.x + 2, bullet.y + bullet.height, '#FB923C', 5);
            consumed = true;
            break;
          }
        }
        if (consumed) continue;

        // Player hit
        if (
          sim.playerInvulnTimer <= 0 &&
          bullet.x < sim.playerX + sim.playerWidth - 4 &&
          bullet.x + bullet.width > sim.playerX + 4 &&
          bullet.y < sim.playerY + sim.playerHeight &&
          bullet.y + bullet.height > sim.playerY + 4
        ) {
          consumed = true;
          synthEngine.playPlayerHit();
          sim.shakeTimer = 0.28;
          sim.playerInvulnTimer = 1.35;
          spawnParticles(sim.playerX + sim.playerWidth / 2, sim.playerY + 10, '#FF3B9A', 24);
          onStatsChange((prev) => {
            const nextLives = Math.max(0, prev.lives - 1);
            if (nextLives === 0) {
              onGameStateChange('GAME_OVER');
            }
            return { ...prev, lives: nextLives };
          });
          continue;
        }

        if (!consumed) {
          remainingEnemyBullets.push(bullet);
        }
      }
      sim.enemyBullets = remainingEnemyBullets;
    };

    const renderScene = (now: number) => {
      const sim = simRef.current;
      ctx.save();
      ctx.scale(dpr, dpr);

      // Subtle screen shake on player impact
      if (sim.shakeTimer > 0) {
        const mag = sim.shakeTimer * 18;
        ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
      }

      // Deep midnight violet CRT canvas backdrop
      const bgGrad = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
      bgGrad.addColorStop(0, '#090414');
      bgGrad.addColorStop(0.68, '#130826');
      bgGrad.addColorStop(1, '#1E0B36');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

      // Soft vaporwave horizon sun glow behind lower third
      const horizonY = CANVAS_HEIGHT - 96;
      const sunGrad = ctx.createRadialGradient(
        CANVAS_WIDTH / 2,
        horizonY,
        12,
        CANVAS_WIDTH / 2,
        horizonY,
        150
      );
      sunGrad.addColorStop(0, 'rgba(255, 59, 154, 0.24)');
      sunGrad.addColorStop(0.5, 'rgba(192, 132, 252, 0.08)');
      sunGrad.addColorStop(1, 'rgba(19, 8, 38, 0)');
      ctx.fillStyle = sunGrad;
      ctx.fillRect(0, horizonY - 150, CANVAS_WIDTH, 220);

      // Perspective vaporwave floor grid lines
      ctx.save();
      ctx.strokeStyle = 'rgba(244, 114, 182, 0.16)';
      ctx.lineWidth = 1;
      const floorTop = CANVAS_HEIGHT - 58;
      ctx.beginPath();
      ctx.moveTo(0, floorTop);
      ctx.lineTo(CANVAS_WIDTH, floorTop);
      ctx.stroke();

      for (let i = -6; i <= 6; i++) {
        ctx.beginPath();
        ctx.moveTo(CANVAS_WIDTH / 2 + i * 36, floorTop);
        ctx.lineTo(CANVAS_WIDTH / 2 + i * 95, CANVAS_HEIGHT);
        ctx.stroke();
      }
      for (let row = 1; row <= 3; row++) {
        const y = floorTop + row * row * 6.5;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(CANVAS_WIDTH, y);
        ctx.stroke();
      }
      ctx.restore();

      // Twinkling starfield
      const t = now * 0.001;
      for (const star of sim.stars) {
        const twinkle = 0.55 + 0.45 * Math.sin(t * star.twinkleSpeed + star.x);
        ctx.fillStyle = `rgba(245, 238, 255, ${(star.alpha * twinkle).toFixed(2)})`;
        ctx.fillRect(star.x, star.y, star.size, star.size);
      }

      // Bunkers
      ctx.fillStyle = '#A855F7';
      for (const bunker of sim.bunkers) {
        for (let r = 0; r < bunker.grid.length; r++) {
          for (let c = 0; c < bunker.grid[r].length; c++) {
            if (bunker.grid[r][c]) {
              ctx.fillRect(
                bunker.x + c * bunker.cellSize,
                bunker.y + r * bunker.cellSize,
                bunker.cellSize,
                bunker.cellSize
              );
            }
          }
        }
      }

      // UFO Saucer
      if (sim.ufo.active) {
        drawBitmap(ctx, UFO_SPRITE, sim.ufo.x, sim.ufo.y, 3, '#FB923C', 'rgba(251, 146, 60, 0.7)');
      }

      // Invaders
      for (const inv of sim.invaders) {
        if (!inv.alive) continue;
        const frames = inv.row === 0 ? SQUID_FRAMES : inv.row <= 2 ? CRAB_FRAMES : OCTOPUS_FRAMES;
        drawBitmap(ctx, frames[sim.invaderFrame], inv.x, inv.y, 3, inv.color, inv.color);
      }

      // Player Ship (blinks briefly when invulnerable after taking a hit)
      const showPlayer = sim.playerInvulnTimer <= 0 || Math.floor(sim.playerInvulnTimer * 16) % 2 === 0;
      if (showPlayer && gameStateRef.current !== 'GAME_OVER') {
        drawBitmap(
          ctx,
          PLAYER_SPRITE,
          sim.playerX,
          sim.playerY,
          3,
          '#F5EEFF',
          'rgba(255, 59, 154, 0.75)'
        );
        // Pink thruster accents
        ctx.fillStyle = '#FF3B9A';
        ctx.fillRect(Math.round(sim.playerX + 6), Math.round(sim.playerY + 21), 6, 3);
        ctx.fillRect(Math.round(sim.playerX + sim.playerWidth - 12), Math.round(sim.playerY + 21), 6, 3);
      }

      // Player Bullets
      for (const bullet of sim.playerBullets) {
        ctx.save();
        ctx.fillStyle = bullet.color;
        ctx.shadowColor = '#FF3B9A';
        ctx.shadowBlur = 10;
        ctx.fillRect(Math.round(bullet.x), Math.round(bullet.y), bullet.width, bullet.height);
        ctx.restore();
      }

      // Enemy Bullets
      for (const bullet of sim.enemyBullets) {
        ctx.save();
        ctx.fillStyle = bullet.color;
        ctx.shadowColor = '#FB923C';
        ctx.shadowBlur = 8;
        ctx.fillRect(Math.round(bullet.x), Math.round(bullet.y), bullet.width, bullet.height);
        ctx.restore();
      }

      // Particles
      for (const p of sim.particles) {
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
      }
      ctx.globalAlpha = 1;

      // Floating score popups
      ctx.font = '700 13px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      for (const ft of sim.floatingTexts) {
        ctx.globalAlpha = Math.min(1, ft.life * 1.4);
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, ft.x, ft.y);
      }
      ctx.globalAlpha = 1;

      ctx.restore();
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      updateSimulation(dt);
      renderScene(now);
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [onGameStateChange, onStatsChange, touchInputRef]);

  const accuracy =
    stats.shotsFired > 0 ? Math.round((stats.shotsHit / stats.shotsFired) * 100) : 0;

  return (
    <div className="relative w-full max-w-[600px] mx-auto">
      {/* CRT Monitor Bezel */}
      <div className="relative rounded-2xl border border-pink-400/25 bg-[#090414] p-2.5 sm:p-3 shadow-[0_0_50px_rgba(255,59,154,0.12)]">
        <div className="relative w-full aspect-[560/600] rounded-xl overflow-hidden border border-purple-400/20 bg-[#090414]">
          <canvas
            ref={canvasRef}
            className="block w-full h-full"
            aria-label="Space Invaders arcade playfield"
          />

          {/* Authentic CRT Scanlines Overlay */}
          <div
            aria-hidden="true"
            className="vapor-scanlines-crt pointer-events-none absolute inset-0 z-10"
          />

          {/* Title Menu Overlay */}
          {gameState === 'TITLE_MENU' && (
            <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#090414]/82 px-6 text-center backdrop-blur-[2px]">
              <p className="text-xs font-medium tracking-widest text-pink-300/90 uppercase mb-2">
                1986 Synthwave Arcade
              </p>
              <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white mb-3">
                Vapor Invaders
              </h2>
              <p className="max-w-sm text-sm text-purple-200/80 leading-relaxed mb-6">
                Defend the neon horizon against five rows of descending invaders. Use arrow keys or
                A / D to move and Space to fire.
              </p>

              {/* Difficulty Segmented Control */}
              <div
                className="flex items-center gap-1 p-1 rounded-lg bg-[#1A0F2E] border border-purple-400/20 mb-6"
                role="group"
                aria-label="Difficulty mode"
              >
                <button
                  type="button"
                  onClick={() => onSetDifficulty('normal')}
                  className={`px-4 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    difficulty === 'normal'
                      ? 'bg-pink-500 text-white'
                      : 'text-purple-200/75 hover:text-white'
                  }`}
                >
                  Normal Speed
                </button>
                <button
                  type="button"
                  onClick={() => onSetDifficulty('turbo')}
                  className={`px-4 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    difficulty === 'turbo'
                      ? 'bg-pink-500 text-white'
                      : 'text-purple-200/75 hover:text-white'
                  }`}
                >
                  Turbo Wave
                </button>
              </div>

              <button
                type="button"
                onClick={onStartGame}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-pink-500 hover:bg-pink-400 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 shadow-[0_0_24px_rgba(255,59,154,0.45)] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pink-300"
              >
                <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                Start Game
              </button>
            </div>
          )}

          {/* Paused Overlay */}
          {gameState === 'PAUSED' && (
            <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#090414]/80 px-6 text-center backdrop-blur-[2px]">
              <h2 className="text-2xl font-bold text-white mb-2">Game Paused</h2>
              <p className="text-sm text-purple-200/75 mb-6">
                Wave {stats.wave} · Score {stats.score.toLocaleString()}
              </p>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={onResumeGame}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-pink-500 hover:bg-pink-400 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                  Resume
                </button>
                <button
                  type="button"
                  onClick={onRestartGame}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-purple-400/30 bg-[#1A0F2E] hover:bg-[#271842] text-purple-100 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" aria-hidden="true" />
                  Restart
                </button>
              </div>
            </div>
          )}

          {/* Wave Clear Overlay */}
          {gameState === 'WAVE_CLEAR' && (
            <div className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#090414]/45 px-6 text-center">
              <p className="text-xs font-medium tracking-widest text-pink-300 uppercase mb-1">
                Sector Cleared
              </p>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-white mb-1">
                Wave {stats.wave} Complete
              </h2>
              <p className="text-sm font-mono tabular-nums text-purple-200">
                +{100 * stats.wave} Wave Bonus
              </p>
            </div>
          )}

          {/* Game Over Overlay */}
          {gameState === 'GAME_OVER' && (
            <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#090414]/88 px-6 text-center backdrop-blur-[2px]">
              <p className="text-xs font-medium tracking-widest text-pink-400 uppercase mb-1">
                {stats.isNewRecord && stats.score > 0 ? 'New High Score' : 'Game Over'}
              </p>
              <h2 className="text-3xl font-extrabold text-white mb-4">Horizon Breached</h2>

              <div className="grid grid-cols-3 gap-6 border-y border-purple-400/20 py-4 px-2 mb-6 w-full max-w-xs">
                <div>
                  <div className="text-xs text-purple-300/70 mb-1">Score</div>
                  <div className="text-lg font-mono font-bold tabular-nums text-white">
                    {stats.score.toLocaleString()}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-purple-300/70 mb-1">Wave</div>
                  <div className="text-lg font-mono font-bold tabular-nums text-pink-300">
                    {stats.wave}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-purple-300/70 mb-1">Accuracy</div>
                  <div className="text-lg font-mono font-bold tabular-nums text-purple-100">
                    {accuracy}%
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={onRestartGame}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-pink-500 hover:bg-pink-400 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 shadow-[0_0_24px_rgba(255,59,154,0.4)] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pink-300"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                Play Again
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
