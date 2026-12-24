# MiniGame World — Modern HTML5 Online Game Portal

**MiniGame World** is a production-ready, zero-download HTML5 online gaming portal built with **React**, **Vite**, **Tailwind CSS**, **TypeScript**, and the **HTML5 Canvas API**. Players can browse, search, and jump straight into smooth 60 FPS browser games across desktop, tablet, and mobile devices.

---

## Playable Games Included

### 1. Bubble Shooter (`Bắn Trứng`)
- Egg-themed HTML5 Canvas arcade shooter with glossy, color-patterned eggs (also colorblind-friendly).
- Accurate hexagonal grid alignment with automatic row parity preservation when new rows descend.
- Dotted aiming trajectory with live wall-bounce reflection preview.
- Swept sub-stepped collision detection to eliminate tunneling.
- Match-3+ flood-fill popping, gravity drops for detached clusters, combo multipliers, level scaling, next-egg swap, miss counter, and danger line game-over detection.
- **Controls:** Mouse aim & click, Touch drag & release, `A`/`D` or Arrow keys to aim, `Space` to shoot, `W` or tap Next nest to swap, `P` to pause, `R` to restart.

### 2. Block Puzzle (`Xếp Hình`)
- Classic falling-block 10×20 puzzle where pieces automatically descend from the top when the game starts.
- Smooth clockwise/counter-clockwise rotation with wall kicks, ghost landing guide, 3-piece Next queue, Hold piece slot, and progressive speed levels.
- Multi-line clears (Single, Double, Triple, Quad), combo multipliers, lock delay, particle bursts, and automatic top-out game-over detection.
- **Controls:** `↑` / `W` to rotate (đổi hướng hình), `←` / `→` to move left/right, `↓` to soft drop, `Space` to hard drop, `C` / `Shift` to hold, `P` pause, `R` restart, plus touch swipe/tap gestures and on-screen mobile buttons.

### 3. 2048 (`Ghép Số 2048`)
- Smooth 4×4 sliding-tile puzzle with cubic-eased glide animations, merge pop bursts, high-contrast neon tile tiers, and floating merge score popups.
- Celebrates reaching the golden **2048** tile while letting players continue into endless mode (4096, 8192+).
- Includes 1-step **Undo** (`U` / `Z` or on-screen button), automatic best-score saving, and full-board no-move game-over detection.
- **Controls:** Arrow keys / `WASD`, touch/mouse swipes on the canvas, or on-screen directional buttons; `U` / `Z` Undo, `P` Pause, `R` Restart.

### 4. G-Man Toilet (`G-Man Toilet: Bắn Laser`)
- Hilarious side-scrolling neon arcade jetpack shooter starring a cartoon **G-Man Toilet** firing golden eye lasers!
- Battle waves of **Cameramen**, bass-blasting **Speakermen**, and giant **TV-Man Bosses** across a parallax night skyline.
- Grab **Golden Plunger Shield**, **Triple Laser Roll**, and **Flush Charge** power-ups, and unleash the screen-clearing **G-Man Hyper Beam** at 100% charge!
- **Controls:** Arrow keys / `WASD` or Mouse/Touch drag to fly, Auto-Fire eye lasers, `Space` / `E` / button for Hyper Beam, `P` Pause, `R` Restart.

---

## Features

- **Instant Gameplay:** Click *Play Now* and play immediately without registration or page reloads.
- **Portal Homepage:** Featured games, Popular games, Recently added, Recently played, Personal best scores summary, live search by name, and category filtering.
- **Game Detail & Play Interface:** Responsive high-DPI Canvas, live scoreboard, Start / Pause / Resume / Restart controls, Sound on/off, Full-screen play mode, instructions, controls guide, and related games.
- **Synthesized Web Audio SFX:** Procedural Web Audio API effects (shoot, bounce, pop, drop, pickup, place, line clear arpeggios, game over) with zero external audio assets and no autoplay prior to user interaction.
- **Future-Ready Storage Layer:** Persists best scores, play history, recently played games, and preferences in `LocalStorage` behind a swappable `StorageAdapter` interface ready for backend databases and user accounts.
- **Modular Game Registry:** Add future titles (2048, Snake, Sudoku, Flappy Bird, Memory Match, Chess, Minesweeper, Racing, Card Games) simply by creating a game module and registering it in `src/services/gameRegistry.js`.

---

## Project Structure

```text
minigame-world/
├── index.html
├── package.json
├── vite.config.js
├── tailwind.config.js
├── postcss.config.js
├── tsconfig.json
├── tests/
│   └── run-tests.mjs               # Automated game engine & logic tests
└── src/
    ├── main.jsx
    ├── App.jsx
    ├── styles/
    │   └── index.css
    ├── components/
    │   ├── Header.jsx
    │   ├── Footer.jsx
    │   ├── GameCard.jsx
    │   ├── GameContainer.jsx
    │   └── ScoreBoard.jsx
    ├── pages/
    │   ├── Home.jsx
    │   └── GamePage.jsx
    ├── hooks/
    │   ├── useGameSettings.js
    │   └── useHighScores.js
    ├── services/
    │   ├── gameRegistry.js         # Centralized Game Registry
    │   ├── storage.ts              # Swappable StorageAdapter (LocalStorage)
    │   └── sound.ts                # Procedural Web Audio API sound engine
    └── games/
        ├── bubble-shooter/
        │   ├── BubbleShooter.jsx
        │   ├── engine.js
        │   ├── renderer.js
        │   ├── collision.js
        │   └── scoring.js
        └── block-puzzle/
            ├── BlockPuzzle.jsx
            ├── engine.js
            ├── board.js
            ├── shapes.js
            └── scoring.js
```

---

## Getting Started

### Prerequisites
- **Node.js** v16.18+ (or Node 18 / 20 LTS)
- **npm** v8+

### Installation

```bash
cd minigame-world
npm install
```

### Development Server

```bash
npm run dev
```

Open the local URL printed by Vite (typically `http://localhost:5173`).

### Run Automated Engine Tests

```bash
npm test
```

Tests verify hex-grid parity, wall reflections, match-3 popping, gravity drops, 10×10 placement collision, simultaneous row/column clears, combo scoring, tray regeneration, and game-over detection.

### Production Build

```bash
npm run build
```

Preview the compiled production bundle locally:

```bash
npm run preview
```

---

## Adding a New Game

The portal architecture is fully decoupled from individual game engines. To add a new game (for example, `snake`):

1. Create a folder `src/games/snake/` containing your Canvas engine modules and a React wrapper component (e.g. `SnakeGame.jsx`) that accepts `{ onScoreChange, onStatusChange, onGameOver, onMetricsChange, controlsRef, isFullscreen }`.
2. Register the game in `src/services/gameRegistry.js`:

```js
import SnakeGame from '../games/snake/SnakeGame.jsx';

// Add to REGISTERED_GAMES or call registerGame({...})
registerGame({
  id: 'snake',
  name: 'Snake Classic',
  tagline: 'Eat apples, grow longer, and dodge walls!',
  description: '...',
  thumbnail: '...',
  category: 'Arcade',
  difficulty: 'Easy',
  featured: false,
  popular: true,
  addedAt: '2026-12-20',
  badgeColor: 'text-emerald-300 bg-emerald-500/15 border-emerald-500/30',
  component: SnakeGame,
  instructions: ['Use Arrow keys or swipe to steer...'],
  controls: [{ key: 'Arrows / Swipe', action: 'Steer Snake' }],
});
```

No edits to `Home.jsx`, `GamePage.jsx`, `GameContainer.jsx`, or `App.jsx` are needed — the new game automatically appears in search, category filters, scoreboards, and full-screen play.

---

## Deployment Instructions

`npm run build` outputs a static single-page application to `dist/`.

### Vercel
1. Connect your repository to Vercel (or run `npx vercel`).
2. Set **Build Command** to `npm run build` and **Output Directory** to `dist`.
3. Add a SPA rewrite rule in `vercel.json` so `/game/:gameId` routes resolve cleanly:
   ```json
   {
     "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }]
   }
   ```

### Netlify
1. Set **Build Command** to `npm run build` and **Publish Directory** to `dist`.
2. Add `public/_redirects` containing `/* /index.html 200`.

### Cloudflare Pages / Static Nginx
- Upload the `dist/` directory and configure SPA fallback to `index.html`.
