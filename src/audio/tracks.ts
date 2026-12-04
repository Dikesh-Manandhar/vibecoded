export interface SynthTrack {
  id: string;
  title: string;
  artist: string;
  album: string;
  bpm: number;
  musicalKey: string;
  durationSeconds: number;
  coverImage: string;
  accentColor: string;
  /** MIDI note numbers for 4-bar chord roots (16th-note resolution per bar) */
  bassSequence: number[];
  /** MIDI chords per bar (4 bars) */
  padChords: number[][];
  /** MIDI notes for 64-step (4-bar) lead melody, 0 = rest */
  leadSequence: number[];
  /** MIDI notes for 16-step arp accent per bar */
  arpOffsets: number[];
  /** Drum pattern style */
  groove: 'outrun' | 'arcade' | 'dreamwave';
}

export const SYNTH_TRACKS: SynthTrack[] = [
  {
    id: 'midnight-palm-drive',
    title: 'Midnight Palm Drive',
    artist: 'Cassette Mirage',
    album: 'Pacific Sunset 1984',
    bpm: 108,
    musicalKey: 'A Minor',
    durationSeconds: 132,
    coverImage: '/src/assets/images/track_midnight_palm_1796345287735.jpg',
    accentColor: '#FF3B9A',
    // Am - F - C - G
    bassSequence: [
      // Bar 1: Am (A1 = 33)
      33, 33, 45, 33, 33, 33, 45, 33, 33, 33, 45, 33, 33, 45, 36, 40,
      // Bar 2: F (F1 = 29)
      29, 29, 41, 29, 29, 29, 41, 29, 29, 29, 41, 29, 29, 41, 33, 36,
      // Bar 3: C (C2 = 36)
      36, 36, 48, 36, 36, 36, 48, 36, 36, 36, 48, 36, 36, 48, 40, 43,
      // Bar 4: G (G1 = 31)
      31, 31, 43, 31, 31, 31, 43, 31, 31, 31, 43, 31, 31, 43, 35, 38,
    ],
    padChords: [
      [57, 60, 64, 67], // Am7
      [53, 57, 60, 64], // Fmaj7
      [60, 64, 67, 71], // Cmaj7
      [55, 59, 62, 67], // G6
    ],
    leadSequence: [
      // Bar 1
      76, 0, 0, 0, 72, 0, 74, 0, 76, 0, 0, 79, 76, 0, 72, 0,
      // Bar 2
      69, 0, 0, 0, 72, 0, 74, 0, 72, 0, 0, 0, 69, 0, 0, 0,
      // Bar 3
      72, 0, 0, 0, 76, 0, 79, 0, 81, 0, 0, 79, 76, 0, 74, 0,
      // Bar 4
      74, 0, 0, 0, 71, 0, 74, 0, 79, 0, 76, 0, 74, 0, 72, 0,
    ],
    arpOffsets: [0, 7, 12, 7],
    groove: 'outrun',
  },
  {
    id: 'neon-sunset-arcade',
    title: 'Neon Sunset Arcade',
    artist: 'Laser Coast FM',
    album: 'Chrome Boulevard',
    bpm: 118,
    musicalKey: 'F# Minor',
    durationSeconds: 144,
    coverImage: '/src/assets/images/track_neon_arcade_1796345288588.jpg',
    accentColor: '#E879F9',
    // F#m - D - E - C#m
    bassSequence: [
      // Bar 1: F#1 = 30
      30, 30, 42, 30, 30, 42, 30, 42, 30, 30, 42, 30, 30, 42, 37, 42,
      // Bar 2: D2 = 38
      38, 38, 50, 38, 38, 50, 38, 50, 38, 38, 50, 38, 38, 50, 45, 50,
      // Bar 3: E2 = 40
      40, 40, 52, 40, 40, 52, 40, 52, 40, 40, 52, 40, 40, 52, 47, 52,
      // Bar 4: C#2 = 37
      37, 37, 49, 37, 37, 49, 37, 49, 37, 37, 49, 37, 37, 49, 44, 49,
    ],
    padChords: [
      [54, 57, 61, 64], // F#m7
      [50, 54, 57, 61], // Dmaj7
      [52, 56, 59, 64], // E6
      [49, 52, 56, 61], // C#m7
    ],
    leadSequence: [
      // Bar 1
      73, 0, 76, 0, 78, 0, 0, 76, 73, 0, 76, 0, 81, 0, 78, 0,
      // Bar 2
      78, 0, 76, 0, 74, 0, 73, 0, 74, 0, 76, 0, 78, 0, 0, 0,
      // Bar 3
      80, 0, 78, 0, 76, 0, 75, 0, 76, 0, 78, 0, 80, 0, 83, 0,
      // Bar 4
      81, 0, 80, 0, 76, 0, 73, 0, 76, 0, 0, 73, 71, 0, 73, 0,
    ],
    arpOffsets: [0, 4, 7, 12],
    groove: 'arcade',
  },
  {
    id: 'violet-horizon-1986',
    title: 'Violet Horizon 1986',
    artist: 'Velvet Mallwave',
    album: 'Plaza Echoes',
    bpm: 96,
    musicalKey: 'D Minor',
    durationSeconds: 128,
    coverImage: '/src/assets/images/track_violet_horizon_1796345288003.jpg',
    accentColor: '#C084FC',
    // Dm - Bb - C - Am
    bassSequence: [
      // Bar 1: D2 = 38
      38, 0, 38, 50, 38, 0, 50, 38, 38, 0, 38, 50, 38, 0, 45, 50,
      // Bar 2: Bb1 = 34
      34, 0, 34, 46, 34, 0, 46, 34, 34, 0, 34, 46, 34, 0, 41, 46,
      // Bar 3: C2 = 36
      36, 0, 36, 48, 36, 0, 48, 36, 36, 0, 36, 48, 36, 0, 43, 48,
      // Bar 4: A1 = 33
      33, 0, 33, 45, 33, 0, 45, 33, 33, 0, 33, 45, 33, 0, 40, 45,
    ],
    padChords: [
      [50, 53, 57, 60], // Dm7
      [46, 50, 53, 57], // Bbmaj7
      [48, 52, 55, 60], // C6
      [45, 48, 52, 55], // Am7
    ],
    leadSequence: [
      // Bar 1
      69, 0, 0, 72, 74, 0, 0, 0, 77, 0, 76, 0, 74, 0, 72, 0,
      // Bar 2
      70, 0, 0, 74, 77, 0, 0, 0, 74, 0, 0, 72, 70, 0, 69, 0,
      // Bar 3
      72, 0, 0, 76, 79, 0, 0, 0, 76, 0, 74, 0, 72, 0, 71, 0,
      // Bar 4
      69, 0, 0, 0, 72, 0, 76, 0, 74, 0, 0, 0, 72, 0, 69, 0,
    ],
    arpOffsets: [0, 7, 10, 12],
    groove: 'dreamwave',
  },
];
