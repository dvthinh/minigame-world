import React from 'react';
import { Link } from 'react-router-dom';
import { Play, Trophy, Sparkles, Info } from 'lucide-react';

export default function GameCard({ game, bestScore = 0, gamesPlayed = 0, compact = false }) {
  return (
    <article className="group relative flex flex-col overflow-hidden rounded-2xl border border-slate-800/90 bg-arcade-900/90 shadow-lg transition-all duration-300 hover:-translate-y-1 hover:border-indigo-500/45 hover:shadow-glow">
      {/* Thumbnail */}
      <Link
        to={`/game/${game.id}`}
        className="relative block overflow-hidden bg-slate-950"
        style={{ aspectRatio: compact ? '16 / 9' : '16 / 10' }}
      >
        <img
          src={game.thumbnail}
          alt={`${game.name} thumbnail`}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          loading="lazy"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-arcade-950/90 via-transparent to-transparent" />

        {/* Top badges */}
        <div className="absolute left-3 top-3 flex items-center gap-2">
          <span className="rounded-full border border-white/15 bg-arcade-950/80 px-2.5 py-0.5 text-[11px] font-semibold text-slate-200 backdrop-blur-sm">
            {game.category}
          </span>
          <span
            className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold backdrop-blur-sm ${game.badgeColor}`}
          >
            {game.difficulty}
          </span>
        </div>

        {bestScore > 0 && (
          <div className="absolute right-3 top-3 flex items-center gap-1 rounded-full border border-amber-400/30 bg-arcade-950/85 px-2.5 py-0.5 text-[11px] font-bold text-amber-300 backdrop-blur-sm">
            <Trophy className="h-3 w-3" />
            <span>{bestScore.toLocaleString()}</span>
          </div>
        )}

        {/* Hover play overlay */}
        <div className="absolute inset-0 flex items-center justify-center bg-indigo-950/35 opacity-0 backdrop-blur-[1px] transition-opacity duration-300 group-hover:opacity-100">
          <span className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-extrabold text-slate-950 shadow-xl">
            <Play className="h-4 w-4 fill-slate-950" />
            Play Now
          </span>
        </div>
      </Link>

      {/* Body */}
      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <Link to={`/game/${game.id}`} className="focus:outline-none">
              <h3 className="font-display text-lg font-bold text-white transition-colors group-hover:text-cyan-300">
                {game.name}
              </h3>
            </Link>
            {game.localName && (
              <p className="text-xs font-medium text-indigo-300/80">{game.localName}</p>
            )}
          </div>
          {game.featured && !compact && (
            <span className="inline-flex items-center gap-1 rounded-lg bg-indigo-500/15 px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-indigo-300">
              <Sparkles className="h-3 w-3" />
              Featured
            </span>
          )}
        </div>

        <p className="mt-2.5 line-clamp-2 flex-1 text-sm text-slate-400">{game.tagline}</p>

        <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-800/80 pt-3.5">
          <div className="text-xs text-slate-400">
            {bestScore > 0 ? (
              <span>
                Best: <strong className="text-amber-300">{bestScore.toLocaleString()}</strong>
                {gamesPlayed > 0 ? ` • ${gamesPlayed} plays` : ''}
              </span>
            ) : (
              <span>Instant browser play</span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <Link
              to={`/game/${game.id}?play=0`}
              className="inline-flex items-center justify-center rounded-xl border border-slate-700/80 bg-slate-800/70 p-2 text-slate-300 transition-colors hover:border-slate-600 hover:text-white"
              title="Game details & instructions"
              aria-label={`Details for ${game.name}`}
            >
              <Info className="h-4 w-4" />
            </Link>
            <Link
              to={`/game/${game.id}?play=1`}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-500 to-cyan-500 px-3.5 py-2 text-xs font-extrabold text-slate-950 shadow-sm transition-transform hover:scale-[1.03] active:scale-[0.98]"
            >
              <Play className="h-3.5 w-3.5 fill-slate-950" />
              Play Now
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}
