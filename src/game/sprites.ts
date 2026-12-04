// 2-frame pixel-art bitmaps for classic Space Invaders archetypes

export const SQUID_FRAMES: string[][] = [
  [
    '...##...',
    '..####..',
    '.######.',
    '##.##.##',
    '########',
    '..#..#..',
    '.#.##.#.',
    '#.#..#.#',
  ],
  [
    '...##...',
    '..####..',
    '.######.',
    '##.##.##',
    '########',
    '.#.##.#.',
    '#......#',
    '.#....#.',
  ],
];

export const CRAB_FRAMES: string[][] = [
  [
    '..#.....#..',
    '...#...#...',
    '..#######..',
    '.##.###.##.',
    '###########',
    '#.#######.#',
    '#.#.....#.#',
    '...##.##...',
  ],
  [
    '..#.....#..',
    '#..#...#..#',
    '#.#######.#',
    '###.###.###',
    '###########',
    '.#########.',
    '..#.....#..',
    '.#.......#.',
  ],
];

export const OCTOPUS_FRAMES: string[][] = [
  [
    '....####....',
    '.##########.',
    '############',
    '###..##..###',
    '############',
    '...##..##...',
    '..##.##.##..',
    '##........##',
  ],
  [
    '....####....',
    '.##########.',
    '############',
    '###..##..###',
    '############',
    '..###..###..',
    '.##..##..##.',
    '..##....##..',
  ],
];

export const UFO_SPRITE: string[] = [
  '.....######.....',
  '...##########...',
  '..############..',
  '.##.##.##.##.##.',
  '################',
  '..###..##..###..',
  '...#........#...',
];

export const PLAYER_SPRITE: string[] = [
  '......#......',
  '.....###.....',
  '.....###.....',
  '.###########.',
  '#############',
  '#############',
  '#############',
];

export const BUNKER_TEMPLATE: string[] = [
  '...##########...',
  '..############..',
  '.##############.',
  '################',
  '################',
  '################',
  '################',
  '#####......#####',
  '####........####',
  '###..........###',
];

export function drawBitmap(
  ctx: CanvasRenderingContext2D,
  bitmap: string[],
  x: number,
  y: number,
  pixelSize: number,
  color: string,
  glowColor?: string
): void {
  ctx.save();
  ctx.fillStyle = color;
  if (glowColor) {
    ctx.shadowColor = glowColor;
    ctx.shadowBlur = 8;
  }
  for (let row = 0; row < bitmap.length; row++) {
    const line = bitmap[row];
    for (let col = 0; col < line.length; col++) {
      if (line[col] === '#') {
        ctx.fillRect(
          Math.round(x + col * pixelSize),
          Math.round(y + row * pixelSize),
          pixelSize,
          pixelSize
        );
      }
    }
  }
  ctx.restore();
}
