import React from 'react';
import { Trophy, Flame, Layers, Sparkles } from 'lucide-react';

export default function ScoreBoard({ score = 0, bestScore = 0, metrics = {}, gameId }) {
  const isNewRecord = score > 0 && score >= bestScore && bestScore > 0;

  return (
    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
      {/* Current Score */}
      <div className="rounded-xl border border-slate-800 bg-arcade-900/90 px-3.5 py-2.5">
        <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          <span>Score</span>
          {isNewRecord && <Sparkles className="h-3.5 w-3.5 text-amber-400" />}
        </div>
        <p className="mt-0.5 font-display text-xl font-extrabold text-white sm:text-2xl">
          {score.toLocaleString()}
        </p>
      </div>

      {/* Best Score */}
      <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 px-3.5 py-2.5">
        <div className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-amber-300/80">
          <Trophy className="h-3.5 w-3.5" />
          <span>Best</span>
        </div>
        <p className="mt-0.5 font-display text-xl font-extrabold text-amber-300 sm:text-2xl">
          {Math.max(score, bestScore).toLocaleString()}
        </p>
      </div>

      {/* Game-specific live stats */}
      {gameId === 'bubble-shooter' ? (
        <>
          <div className="rounded-xl border border-slate-800 bg-arcade-900/90 px-3.5 py-2.5">
            <div className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              <Layers className="h-3.5 w-3.5 text-indigo-400" />
              <span>Level</span>
            </div>
            <p className="mt-0.5 font-display text-xl font-extrabold text-indigo-300 sm:text-2xl">
              {metrics.level ?? 1}
            </p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-arcade-900/90 px-3.5 py-2.5">
            <div className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              <Flame className="h-3.5 w-3.5 text-rose-400" />
              <span>Combo</span>
            </div>
            <p className="mt-0.5 font-display text-xl font-extrabold text-rose-300 sm:text-2xl">
              {metrics.combo ? `x${metrics.combo}` : '—'}
            </p>
          </div>
        </>
      ) : gameId === 'game-2048' ? (
        <>
          <div className="rounded-xl border border-slate-800 bg-arcade-900/90 px-3.5 py-2.5">
            <div className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              <Sparkles className="h-3.5 w-3.5 text-amber-400" />
              <span>Max Tile</span>
            </div>
            <p className="mt-0.5 font-display text-xl font-extrabold text-amber-300 sm:text-2xl">
              {metrics.maxTile ?? 2}
            </p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-arcade-900/90 px-3.5 py-2.5">
            <div className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              <Layers className="h-3.5 w-3.5 text-cyan-400" />
              <span>Moves</span>
            </div>
            <p className="mt-0.5 font-display text-xl font-extrabold text-cyan-300 sm:text-2xl">
              {metrics.moves ?? 0}
            </p>
          </div>
        </>
      ) : gameId === 'gman-toilet' ? (
        <>
          <div className="rounded-xl border border-slate-800 bg-arcade-900/90 px-3.5 py-2.5">
            <div className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              <Layers className="h-3.5 w-3.5 text-yellow-400" />
              <span>Wave</span>
            </div>
            <p className="mt-0.5 font-display text-xl font-extrabold text-yellow-300 sm:text-2xl">
              {metrics.wave ?? 1}
            </p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-arcade-900/90 px-3.5 py-2.5">
            <div className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              <Flame className="h-3.5 w-3.5 text-rose-400" />
              <span>Flushed</span>
            </div>
            <p className="mt-0.5 font-display text-xl font-extrabold text-rose-300 sm:text-2xl">
              {metrics.defeated ?? 0}
            </p>
          </div>
        </>
      ) : (
        <>
          <div className="rounded-xl border border-slate-800 bg-arcade-900/90 px-3.5 py-2.5">
            <div className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              <Layers className="h-3.5 w-3.5 text-cyan-400" />
              <span>Lines</span>
            </div>
            <p className="mt-0.5 font-display text-xl font-extrabold text-cyan-300 sm:text-2xl">
              {metrics.linesCleared ?? 0}
            </p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-arcade-900/90 px-3.5 py-2.5">
            <div className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              <Flame className="h-3.5 w-3.5 text-emerald-400" />
              <span>Level</span>
            </div>
            <p className="mt-0.5 font-display text-xl font-extrabold text-emerald-300 sm:text-2xl">
              {metrics.level ?? 1}
            </p>
          </div>
        </>
      )}
    </div>
  );
}
