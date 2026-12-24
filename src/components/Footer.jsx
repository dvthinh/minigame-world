import React from 'react';
import { Link } from 'react-router-dom';
import { Gamepad2, Zap, ShieldCheck, Smartphone } from 'lucide-react';
import { getAllGames } from '../services/gameRegistry';

export default function Footer() {
  const games = getAllGames();
  return (
    <footer className="mt-16 border-t border-slate-800/80 bg-arcade-950/90">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <div className="grid gap-8 md:grid-cols-3">
          <div>
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-cyan-400">
                <Gamepad2 className="h-5 w-5 text-slate-950" />
              </div>
              <span className="font-display text-lg font-extrabold text-white">MiniGame World</span>
            </div>
            <p className="mt-3 max-w-xs text-sm text-slate-400">
              Instant HTML5 browser gaming portal. Play fast, smooth arcade and puzzle games right in
              your browser — zero downloads, zero sign-up friction.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <h3 className="font-display text-xs font-bold uppercase tracking-wider text-slate-300">
                Playable Now
              </h3>
              <ul className="mt-3 space-y-2 text-slate-400">
                {games.map((game) => (
                  <li key={game.id}>
                    <Link to={`/game/${game.id}`} className="transition-colors hover:text-cyan-300">
                      {game.name} {game.localName ? `(${game.localName})` : ''}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="font-display text-xs font-bold uppercase tracking-wider text-slate-300">
                Platform
              </h3>
              <ul className="mt-3 space-y-2 text-slate-400">
                <li className="flex items-center gap-1.5">
                  <Zap className="h-3.5 w-3.5 text-amber-400" />
                  60 FPS HTML5 Canvas
                </li>
                <li className="flex items-center gap-1.5">
                  <Smartphone className="h-3.5 w-3.5 text-cyan-400" />
                  Desktop &amp; Mobile Touch
                </li>
                <li className="flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                  Auto-saved Best Scores
                </li>
              </ul>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-arcade-900/70 p-4">
            <h3 className="font-display text-sm font-bold text-white">Modular Game Architecture</h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
              Built with a centralized Game Registry so upcoming titles like 2048, Snake, Sudoku,
              Memory Match, and Chess plug in cleanly without changing portal layouts.
            </p>
          </div>
        </div>

        <div className="mt-8 flex flex-col items-center justify-between gap-2 border-t border-slate-800/70 pt-6 text-xs text-slate-500 sm:flex-row">
          <p>© {new Date().getFullYear()} MiniGame World. Built with React, Vite, Tailwind CSS &amp; HTML5 Canvas.</p>
          <p>All scores &amp; preferences saved locally in your browser.</p>
        </div>
      </div>
    </footer>
  );
}
