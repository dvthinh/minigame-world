import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Gamepad2, Volume2, VolumeX, Trophy, Sparkles } from 'lucide-react';
import { useGameSettings } from '../hooks/useGameSettings';
import { useHighScores } from '../hooks/useHighScores';
import { getAllGames } from '../services/gameRegistry';

export default function Header() {
  const location = useLocation();
  const { settings, toggleSound } = useGameSettings();
  const { scores } = useHighScores();
  const games = getAllGames();

  const totalBestScore = Object.values(scores).reduce((sum, rec) => sum + (rec.bestScore || 0), 0);

  return (
    <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-arcade-950/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        {/* Brand Logo */}
        <Link
          to="/"
          className="group flex items-center gap-2.5 focus:outline-none"
          aria-label="MiniGame World Home"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 via-purple-500 to-cyan-400 p-0.5 shadow-glow transition-transform group-hover:scale-105">
            <div className="flex h-full w-full items-center justify-center rounded-[10px] bg-arcade-950">
              <Gamepad2 className="h-5 w-5 text-cyan-300" />
            </div>
          </div>
          <div className="leading-tight">
            <span className="font-display text-lg font-extrabold tracking-tight text-white sm:text-xl">
              MiniGame <span className="bg-gradient-to-r from-indigo-400 to-cyan-300 bg-clip-text text-transparent">World</span>
            </span>
            <p className="hidden text-[11px] font-medium text-slate-400 sm:block">
              Instant HTML5 Arcade
            </p>
          </div>
        </Link>

        {/* Navigation Links */}
        <nav className="hidden items-center gap-1 md:flex" aria-label="Main navigation">
          <Link
            to="/"
            className={`rounded-lg px-3.5 py-2 text-sm font-semibold transition-colors ${
              location.pathname === '/'
                ? 'bg-indigo-500/15 text-indigo-300'
                : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
            }`}
          >
            Portal
          </Link>
          {games.map((game) => (
            <Link
              key={game.id}
              to={`/game/${game.id}`}
              className={`rounded-lg px-3.5 py-2 text-sm font-semibold transition-colors ${
                location.pathname === `/game/${game.id}`
                  ? 'bg-cyan-500/15 text-cyan-300'
                  : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
              }`}
            >
              {game.name}
            </Link>
          ))}
        </nav>

        {/* Right Controls */}
        <div className="flex items-center gap-2 sm:gap-3">
          {totalBestScore > 0 && (
            <div
              className="hidden items-center gap-1.5 rounded-full border border-amber-500/25 bg-amber-500/10 px-3 py-1.5 text-xs font-bold text-amber-300 sm:flex"
              title="Combined Best Score across all games"
            >
              <Trophy className="h-3.5 w-3.5" />
              <span>{totalBestScore.toLocaleString()}</span>
            </div>
          )}

          <button
            type="button"
            onClick={toggleSound}
            className={`flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-all ${
              settings.soundEnabled
                ? 'border-indigo-500/30 bg-indigo-500/15 text-indigo-200 hover:bg-indigo-500/25'
                : 'border-slate-700 bg-slate-900 text-slate-400 hover:text-slate-200'
            }`}
            aria-label={settings.soundEnabled ? 'Mute sound effects' : 'Enable sound effects'}
            title={settings.soundEnabled ? 'Sound On' : 'Sound Off'}
          >
            {settings.soundEnabled ? (
              <>
                <Volume2 className="h-4 w-4 text-cyan-300" />
                <span className="hidden sm:inline">Sound On</span>
              </>
            ) : (
              <>
                <VolumeX className="h-4 w-4 text-slate-500" />
                <span className="hidden sm:inline">Muted</span>
              </>
            )}
          </button>

          <Link
            to="/game/bubble-shooter?play=1"
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-500 to-cyan-500 px-3.5 py-2 text-xs font-bold text-slate-950 shadow-glow transition-transform hover:scale-[1.03] active:scale-[0.98]"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Quick Play</span>
          </Link>
        </div>
      </div>
    </header>
  );
}
