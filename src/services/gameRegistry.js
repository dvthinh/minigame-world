import BubbleShooter from '../games/bubble-shooter/BubbleShooter.jsx';
import BlockPuzzle from '../games/block-puzzle/BlockPuzzle.jsx';
import Game2048 from '../games/game-2048/Game2048.jsx';

const BUBBLE_SHOOTER_THUMB =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 380">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#111a36"/>
      <stop offset="100%" stop-color="#1e1b4b"/>
    </linearGradient>
    <radialGradient id="red" cx="35%" cy="30%" r="70%"><stop offset="0%" stop-color="#fda4af"/><stop offset="45%" stop-color="#f43f5e"/><stop offset="100%" stop-color="#9f1239"/></radialGradient>
    <radialGradient id="blue" cx="35%" cy="30%" r="70%"><stop offset="0%" stop-color="#7dd3fc"/><stop offset="45%" stop-color="#0ea5e9"/><stop offset="100%" stop-color="#075985"/></radialGradient>
    <radialGradient id="green" cx="35%" cy="30%" r="70%"><stop offset="0%" stop-color="#6ee7b7"/><stop offset="45%" stop-color="#10b981"/><stop offset="100%" stop-color="#065f46"/></radialGradient>
    <radialGradient id="gold" cx="35%" cy="30%" r="70%"><stop offset="0%" stop-color="#fde68a"/><stop offset="45%" stop-color="#f59e0b"/><stop offset="100%" stop-color="#92400e"/></radialGradient>
    <radialGradient id="purple" cx="35%" cy="30%" r="70%"><stop offset="0%" stop-color="#c4b5fd"/><stop offset="45%" stop-color="#8b5cf6"/><stop offset="100%" stop-color="#4c1d95"/></radialGradient>
  </defs>
  <rect width="640" height="380" fill="url(#bg)"/>
  <circle cx="530" cy="70" r="130" fill="#6366f1" opacity="0.16"/>
  <circle cx="110" cy="320" r="140" fill="#22d3ee" opacity="0.12"/>
  <rect x="130" y="18" width="380" height="344" rx="20" fill="#0b1122" stroke="#6366f1" stroke-opacity="0.45" stroke-width="2.5"/>
  <rect x="130" y="18" width="380" height="8" rx="4" fill="#22d3ee"/>
  <!-- Top Egg Grid Row 1 -->
  <ellipse cx="176" cy="64" rx="22" ry="25" fill="url(#red)"/><ellipse cx="224" cy="64" rx="22" ry="25" fill="url(#red)"/><ellipse cx="272" cy="64" rx="22" ry="25" fill="url(#blue)"/><ellipse cx="320" cy="64" rx="22" ry="25" fill="url(#gold)"/><ellipse cx="368" cy="64" rx="22" ry="25" fill="url(#green)"/><ellipse cx="416" cy="64" rx="22" ry="25" fill="url(#green)"/><ellipse cx="464" cy="64" rx="22" ry="25" fill="url(#purple)"/>
  <!-- Row 2 -->
  <ellipse cx="200" cy="108" rx="22" ry="25" fill="url(#blue)"/><ellipse cx="248" cy="108" rx="22" ry="25" fill="url(#blue)"/><ellipse cx="296" cy="108" rx="22" ry="25" fill="url(#gold)"/><ellipse cx="344" cy="108" rx="22" ry="25" fill="url(#red)"/><ellipse cx="392" cy="108" rx="22" ry="25" fill="url(#green)"/><ellipse cx="440" cy="108" rx="22" ry="25" fill="url(#purple)"/>
  <!-- Row 3 -->
  <ellipse cx="224" cy="152" rx="22" ry="25" fill="url(#gold)"/><ellipse cx="272" cy="152" rx="22" ry="25" fill="url(#gold)"/><ellipse cx="368" cy="152" rx="22" ry="25" fill="url(#red)"/><ellipse cx="416" cy="152" rx="22" ry="25" fill="url(#purple)"/>
  <!-- Dotted Trajectory with wall bounce -->
  <path d="M 320 318 L 494 210 L 395 162" fill="none" stroke="#7dd3fc" stroke-width="4" stroke-dasharray="6 10" stroke-linecap="round" opacity="0.85"/>
  <circle cx="395" cy="162" r="22" fill="none" stroke="#7dd3fc" stroke-width="2.5" stroke-dasharray="5 5" opacity="0.75"/>
  <!-- Danger line -->
  <line x1="142" y1="264" x2="498" y2="264" stroke="#fb7185" stroke-width="2" stroke-dasharray="8 6" opacity="0.65"/>
  <!-- Cannon Launcher -->
  <path d="M 284 348 A 38 38 0 0 1 356 348 Z" fill="#1e293b" stroke="#64748b" stroke-width="2"/>
  <g transform="translate(320,318) rotate(58)">
    <rect x="-12" y="-44" width="24" height="42" rx="8" fill="#475569" stroke="#cbd5e1" stroke-width="1.5"/>
    <polygon points="0,-38 6,-26 -6,-26" fill="#22d3ee"/>
  </g>
  <ellipse cx="320" cy="318" rx="20" ry="23" fill="url(#blue)"/>
  <circle cx="212" cy="326" r="20" fill="#0f172a" stroke="#475569" stroke-width="2"/>
  <ellipse cx="212" cy="326" rx="14" ry="16" fill="url(#gold)"/>
</svg>`);

const BLOCK_PUZZLE_THUMB =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 380">
  <defs>
    <linearGradient id="bg2" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#0b132b"/>
      <stop offset="100%" stop-color="#172554"/>
    </linearGradient>
    <linearGradient id="cCyan" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#67e8f9"/><stop offset="100%" stop-color="#0891b2"/></linearGradient>
    <linearGradient id="cAmb" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fde68a"/><stop offset="100%" stop-color="#d97706"/></linearGradient>
    <linearGradient id="cInd" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#a5b4fc"/><stop offset="100%" stop-color="#4338ca"/></linearGradient>
    <linearGradient id="cRose" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fda4af"/><stop offset="100%" stop-color="#e11d48"/></linearGradient>
    <linearGradient id="cEm" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#6ee7b7"/><stop offset="100%" stop-color="#059669"/></linearGradient>
    <linearGradient id="cVio" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#d8b4fe"/><stop offset="100%" stop-color="#7e22ce"/></linearGradient>
  </defs>
  <rect width="640" height="380" fill="url(#bg2)"/>
  <circle cx="120" cy="80" r="140" fill="#06b6d4" opacity="0.14"/>
  <circle cx="540" cy="300" r="150" fill="#a855f7" opacity="0.14"/>
  <!-- Falling-block playfield -->
  <rect x="176" y="18" width="212" height="344" rx="16" fill="#0d152b" stroke="#22d3ee" stroke-opacity="0.45" stroke-width="2.5"/>
  <!-- Falling T-piece near top -->
  <g transform="translate(248,48)">
    <rect x="34" y="0" width="30" height="30" rx="6" fill="url(#cVio)"/>
    <rect x="0" y="34" width="30" height="30" rx="6" fill="url(#cVio)"/>
    <rect x="34" y="34" width="30" height="30" rx="6" fill="url(#cVio)"/>
    <rect x="68" y="34" width="30" height="30" rx="6" fill="url(#cVio)"/>
  </g>
  <!-- Motion trail arrows -->
  <path d="M 297 126 L 297 166" stroke="#d8b4fe" stroke-width="3" stroke-dasharray="5 6" stroke-linecap="round" opacity="0.7"/>
  <!-- Ghost landing preview -->
  <g transform="translate(248,176)" opacity="0.55">
    <rect x="34" y="0" width="30" height="30" rx="6" fill="none" stroke="#d8b4fe" stroke-width="2" stroke-dasharray="4 3"/>
    <rect x="0" y="34" width="30" height="30" rx="6" fill="none" stroke="#d8b4fe" stroke-width="2" stroke-dasharray="4 3"/>
    <rect x="34" y="34" width="30" height="30" rx="6" fill="none" stroke="#d8b4fe" stroke-width="2" stroke-dasharray="4 3"/>
    <rect x="68" y="34" width="30" height="30" rx="6" fill="none" stroke="#d8b4fe" stroke-width="2" stroke-dasharray="4 3"/>
  </g>
  <!-- Stacked bottom blocks -->
  <g transform="translate(188,244)">
    <rect x="0" y="76" width="30" height="30" rx="6" fill="url(#cCyan)"/>
    <rect x="34" y="76" width="30" height="30" rx="6" fill="url(#cCyan)"/>
    <rect x="68" y="76" width="30" height="30" rx="6" fill="url(#cCyan)"/>
    <rect x="102" y="76" width="30" height="30" rx="6" fill="url(#cCyan)"/>
    <rect x="136" y="76" width="30" height="30" rx="6" fill="url(#cInd)"/>
    <rect x="156" y="76" width="30" height="30" rx="6" fill="url(#cInd)"/>
    <rect x="0" y="42" width="30" height="30" rx="6" fill="url(#cAmb)"/>
    <rect x="34" y="42" width="30" height="30" rx="6" fill="url(#cAmb)"/>
    <rect x="102" y="42" width="30" height="30" rx="6" fill="url(#cEm)"/>
    <rect x="136" y="42" width="30" height="30" rx="6" fill="url(#cEm)"/>
    <rect x="156" y="42" width="30" height="30" rx="6" fill="url(#cRose)"/>
    <rect x="0" y="8" width="30" height="30" rx="6" fill="url(#cAmb)"/>
    <rect x="34" y="8" width="30" height="30" rx="6" fill="url(#cAmb)"/>
    <rect x="136" y="8" width="30" height="30" rx="6" fill="url(#cRose)"/>
    <rect x="156" y="8" width="30" height="30" rx="6" fill="url(#cRose)"/>
  </g>
  <!-- Next queue side panel -->
  <rect x="412" y="34" width="112" height="190" rx="16" fill="#111a34" stroke="#6366f1" stroke-opacity="0.4" stroke-width="2"/>
  <text x="468" y="62" text-anchor="middle" fill="#a5b4fc" font-family="sans-serif" font-size="13" font-weight="700">NEXT</text>
  <g transform="translate(432,82)">
    <rect x="0" y="0" width="22" height="22" rx="5" fill="url(#cCyan)"/>
    <rect x="25" y="0" width="22" height="22" rx="5" fill="url(#cCyan)"/>
    <rect x="50" y="0" width="22" height="22" rx="5" fill="url(#cCyan)"/>
  </g>
  <g transform="translate(442,138)">
    <rect x="0" y="0" width="22" height="22" rx="5" fill="url(#cAmb)"/>
    <rect x="25" y="0" width="22" height="22" rx="5" fill="url(#cAmb)"/>
    <rect x="0" y="25" width="22" height="22" rx="5" fill="url(#cAmb)"/>
    <rect x="25" y="25" width="22" height="22" rx="5" fill="url(#cAmb)"/>
  </g>
</svg>`);

const GAME_2048_THUMB =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 380">
  <defs>
    <linearGradient id="bg3" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#111827"/>
      <stop offset="100%" stop-color="#1f1638"/>
    </linearGradient>
    <linearGradient id="t2048" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fde047"/><stop offset="100%" stop-color="#d97706"/></linearGradient>
    <linearGradient id="t1024" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#34d399"/><stop offset="100%" stop-color="#059669"/></linearGradient>
    <linearGradient id="t512" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#2dd4bf"/><stop offset="100%" stop-color="#0d9488"/></linearGradient>
    <linearGradient id="t256" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#38bdf8"/><stop offset="100%" stop-color="#0284c7"/></linearGradient>
    <linearGradient id="t128" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#818cf8"/><stop offset="100%" stop-color="#4f46e5"/></linearGradient>
    <linearGradient id="t64" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#a78bfa"/><stop offset="100%" stop-color="#7c3aed"/></linearGradient>
    <linearGradient id="t32" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fb7185"/><stop offset="100%" stop-color="#e11d48"/></linearGradient>
    <linearGradient id="t8" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fb923c"/><stop offset="100%" stop-color="#ea580c"/></linearGradient>
  </defs>
  <rect width="640" height="380" fill="url(#bg3)"/>
  <circle cx="520" cy="80" r="150" fill="#f59e0b" opacity="0.16"/>
  <circle cx="120" cy="310" r="140" fill="#6366f1" opacity="0.16"/>
  <rect x="155" y="25" width="330" height="330" rx="22" fill="#0d1428" stroke="#f59e0b" stroke-opacity="0.45" stroke-width="2.5"/>
  <g transform="translate(173,43)" font-family="sans-serif" font-weight="800" text-anchor="middle" dominant-baseline="central">
    <!-- Row 1 -->
    <rect x="0" y="0" width="66" height="66" rx="12" fill="url(#t2048)"/><text x="33" y="34" fill="#090d1a" font-size="22">2048</text>
    <rect x="76" y="0" width="66" height="66" rx="12" fill="url(#t1024)"/><text x="109" y="34" fill="#fff" font-size="20">1024</text>
    <rect x="152" y="0" width="66" height="66" rx="12" fill="url(#t512)"/><text x="185" y="34" fill="#fff" font-size="22">512</text>
    <rect x="228" y="0" width="66" height="66" rx="12" fill="url(#t256)"/><text x="261" y="34" fill="#fff" font-size="22">256</text>
    <!-- Row 2 -->
    <rect x="0" y="76" width="66" height="66" rx="12" fill="url(#t128)"/><text x="33" y="110" fill="#fff" font-size="22">128</text>
    <rect x="76" y="76" width="66" height="66" rx="12" fill="url(#t64)"/><text x="109" y="110" fill="#fff" font-size="24">64</text>
    <rect x="152" y="76" width="66" height="66" rx="12" fill="url(#t32)"/><text x="185" y="110" fill="#fff" font-size="24">32</text>
    <rect x="228" y="76" width="66" height="66" rx="12" fill="#1e293b"/><text x="261" y="110" fill="#cbd5e1" font-size="24">4</text>
    <!-- Row 3 -->
    <rect x="0" y="152" width="66" height="66" rx="12" fill="url(#t8)"/><text x="33" y="186" fill="#fff" font-size="26">8</text>
    <rect x="76" y="152" width="66" height="66" rx="12" fill="#273654"/><text x="109" y="186" fill="#f8fafc" font-size="26">4</text>
    <rect x="152" y="152" width="66" height="66" rx="12" fill="#1e293b"/><text x="185" y="186" fill="#e2e8f0" font-size="26">2</text>
    <rect x="228" y="152" width="66" height="66" rx="12" fill="#16203a"/>
    <!-- Row 4 -->
    <rect x="0" y="228" width="66" height="66" rx="12" fill="#1e293b"/><text x="33" y="262" fill="#e2e8f0" font-size="26">2</text>
    <rect x="76" y="228" width="66" height="66" rx="12" fill="#16203a"/>
    <rect x="152" y="228" width="66" height="66" rx="12" fill="#16203a"/>
    <rect x="228" y="228" width="66" height="66" rx="12" fill="#16203a"/>
  </g>
</svg>`);

/**
 * Centralized Game Registry.
 * Adding a new game only requires creating its module under src/games/<id>/
 * and registering its metadata + React component here.
 */
const REGISTERED_GAMES = [
  {
    id: 'bubble-shooter',
    name: 'Bubble Shooter',
    localName: 'Bắn Trứng',
    tagline: 'Aim, bounce off walls, match 3+ colorful eggs, and trigger giant drops!',
    description:
      'Step up to the egg cannon in this classic arcade shooter. Aim carefully using wall reflections to cluster 3 or more matching colorful eggs, detach huge hanging bunches for bonus gravity drops, and keep the ceiling from reaching the danger line as levels accelerate.',
    thumbnail: BUBBLE_SHOOTER_THUMB,
    category: 'Arcade',
    difficulty: 'Medium',
    featured: true,
    popular: true,
    addedAt: '2026-12-10',
    accent: 'from-indigo-500 via-purple-500 to-rose-500',
    badgeColor: 'text-rose-300 bg-rose-500/15 border-rose-500/30',
    component: BubbleShooter,
    instructions: [
      'Move your mouse or drag on touch screens to aim the egg launcher.',
      'Use wall bounces to reach tricky upper clusters and drop disconnected eggs for huge bonus points.',
      'Match 3 or more eggs of the same color to pop them and build combo streaks.',
      'Watch the "New Row In" counter: consecutive misses push a new row down from the top.',
      'Tap the Next Egg nest (or press W / Up Arrow) to swap your current and upcoming egg.',
      'Do not let any eggs cross the red danger line at the bottom!',
    ],
    controls: [
      { key: 'Mouse / Touch', action: 'Aim & Shoot' },
      { key: 'A / D or Arrows', action: 'Fine-tune Aim' },
      { key: 'Space / Click', action: 'Fire Egg' },
      { key: 'W / Tap Next', action: 'Swap Egg' },
      { key: 'P / R', action: 'Pause / Restart' },
    ],
  },
  {
    id: 'block-puzzle',
    name: 'Block Puzzle',
    localName: 'Xếp Hình',
    tagline: 'Rotate and guide falling blocks with arrow keys to clear full horizontal lines!',
    description:
      'Blocks automatically fall from the top of the 10×20 board! Use the arrow keys to rotate pieces into the right orientation, shift them left or right, speed up their descent, and clear multiple lines at once as speed ramps up each level.',
    thumbnail: BLOCK_PUZZLE_THUMB,
    category: 'Puzzle',
    difficulty: 'Medium',
    featured: true,
    popular: true,
    addedAt: '2026-12-12',
    accent: 'from-cyan-500 via-indigo-500 to-emerald-500',
    badgeColor: 'text-cyan-300 bg-cyan-500/15 border-cyan-500/30',
    component: BlockPuzzle,
    instructions: [
      'Geometric blocks automatically fall from the top of the board as soon as the game begins.',
      'Press the Up Arrow (↑) or W to rotate the falling block and change its direction.',
      'Use Left (←) and Right (→) Arrows to position the block horizontally before it lands.',
      'Hold Down Arrow (↓) to fall faster, or press Space to instantly hard-drop onto the ghost guide.',
      'Complete full horizontal rows to clear them, build combos, and level up for higher scores.',
      'Press C (or Shift) to hold a piece for later; the game ends if blocks stack up to the top.',
    ],
    controls: [
      { key: '↑ / W / Tap', action: 'Rotate Piece (Đổi hướng)' },
      { key: '← / → or A / D', action: 'Move Left / Right' },
      { key: '↓ / S', action: 'Soft Drop (Faster Fall)' },
      { key: 'Space', action: 'Hard Drop (Instant Land)' },
      { key: 'C / Shift', action: 'Hold / Swap Piece' },
      { key: 'P / R', action: 'Pause / Restart' },
    ],
  },
  {
    id: 'game-2048',
    name: '2048',
    localName: 'Ghép Số 2048',
    tagline: 'Slide & merge matching number tiles on a 4×4 grid to forge the 2048 tile!',
    description:
      'Put your logic and planning to the test in the addictive number-merging classic 2048. Slide all tiles smoothly across the 4×4 board, merge equal numbers to double their value, build high-value chains toward 2048 and beyond, and use Undo wisely when tight corners appear.',
    thumbnail: GAME_2048_THUMB,
    category: 'Puzzle',
    difficulty: 'Easy',
    featured: true,
    popular: true,
    addedAt: '2026-12-16',
    accent: 'from-amber-400 via-orange-500 to-rose-500',
    badgeColor: 'text-amber-300 bg-amber-500/15 border-amber-500/30',
    component: Game2048,
    instructions: [
      'Use the Arrow keys, WASD, or swipe across the board to slide every tile in one direction.',
      'When two tiles with the same number collide, they merge into a single tile with double the value.',
      'After every valid move, a new tile (2 or 4) appears in an empty cell.',
      'Reach the golden 2048 tile to win — then keep playing in endless mode to chase 4096+ and beat your best score!',
      'Made a slip? Press U (or Z) or tap Undo to step back one move.',
      'The game ends when the 4×4 board is full and no adjacent tiles can merge.',
    ],
    controls: [
      { key: 'Arrows / WASD', action: 'Slide All Tiles' },
      { key: 'Swipe / Buttons', action: 'Touch & Click Slide' },
      { key: 'U / Z', action: 'Undo Last Move' },
      { key: 'P / R', action: 'Pause / Restart' },
    ],
  },
];

export const UPCOMING_GAMES_ROADMAP = [
  { name: 'Snake Classic', category: 'Arcade' },
  { name: 'Sudoku', category: 'Puzzle' },
  { name: 'Flappy Dash', category: 'Arcade' },
  { name: 'Memory Match', category: 'Brain' },
  { name: 'Minesweeper', category: 'Classic' },
  { name: 'Chess Blitz', category: 'Board' },
  { name: 'Turbo Drift', category: 'Racing' },
  { name: 'Solitaire', category: 'Card' },
];

export function registerGame(gameDefinition) {
  if (!gameDefinition?.id || !gameDefinition?.component) {
    throw new Error('Game definition must include at least `id` and `component`.');
  }
  const existingIdx = REGISTERED_GAMES.findIndex((g) => g.id === gameDefinition.id);
  if (existingIdx >= 0) {
    REGISTERED_GAMES[existingIdx] = gameDefinition;
  } else {
    REGISTERED_GAMES.push(gameDefinition);
  }
}

export function getAllGames() {
  return [...REGISTERED_GAMES];
}

export function getGameById(id) {
  return REGISTERED_GAMES.find((g) => g.id === id) || null;
}

export function getFeaturedGames() {
  return REGISTERED_GAMES.filter((g) => g.featured);
}

export function getPopularGames() {
  return REGISTERED_GAMES.filter((g) => g.popular);
}

export function getRecentlyAddedGames() {
  return [...REGISTERED_GAMES].sort((a, b) => (b.addedAt || '').localeCompare(a.addedAt || ''));
}

export function getCategories() {
  const cats = new Set(REGISTERED_GAMES.map((g) => g.category));
  return ['All', ...Array.from(cats)];
}

export function searchGames(query = '', category = 'All') {
  const q = query.trim().toLowerCase();
  return REGISTERED_GAMES.filter((game) => {
    const matchesCat = category === 'All' || game.category === category;
    if (!matchesCat) return false;
    if (!q) return true;
    return (
      game.name.toLowerCase().includes(q) ||
      (game.localName && game.localName.toLowerCase().includes(q)) ||
      game.category.toLowerCase().includes(q) ||
      game.tagline.toLowerCase().includes(q)
    );
  });
}

export function getRelatedGames(currentGameId) {
  return REGISTERED_GAMES.filter((g) => g.id !== currentGameId);
}
