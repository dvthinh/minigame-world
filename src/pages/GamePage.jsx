import React, { useMemo } from 'react';
import { useParams, useSearchParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Trophy,
  BookOpen,
  Keyboard,
  Sliders,
  Sparkles,
  Gamepad2,
} from 'lucide-react';
import GameContainer from '../components/GameContainer.jsx';
import GameCard from '../components/GameCard.jsx';
import { getGameById, getRelatedGames } from '../services/gameRegistry';
import { useHighScores } from '../hooks/useHighScores';
import { useGameSettings } from '../hooks/useGameSettings';

export default function GamePage() {
  const { gameId } = useParams();
  const [searchParams] = useSearchParams();
  const autoStart = searchParams.get('play') !== '0';

  const game = useMemo(() => getGameById(gameId), [gameId]);
  const relatedGames = useMemo(() => (game ? getRelatedGames(game.id) : []), [game]);
  const { scores, gameRecord } = useHighScores(game?.id || null);
  const { settings, updateSettings } = useGameSettings();

  if (!game) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-20 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-500/15 text-indigo-300">
          <Gamepad2 className="h-8 w-8" />
        </div>
        <h1 className="mt-5 font-display text-3xl font-extrabold text-white">Game Not Found</h1>
        <p className="mt-2 text-slate-400">
          We couldn&apos;t find a game with ID &ldquo;{gameId}&rdquo;. Pick a playable title from the
          portal.
        </p>
        <Link
          to="/"
          className="mt-6 inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-indigo-500 to-cyan-400 px-6 py-3 text-sm font-extrabold text-slate-950"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to MiniGame World
        </Link>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
      {/* Breadcrumb */}
      <div className="mb-4 flex items-center justify-between">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-400 transition-colors hover:text-cyan-300"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to all games
        </Link>
        <div className="flex items-center gap-2">
          <span className="rounded-full border border-slate-700 bg-arcade-900 px-3 py-1 text-xs font-semibold text-slate-300">
            {game.category}
          </span>
          <span className={`rounded-full border px-3 py-1 text-xs font-semibold ${game.badgeColor}`}>
            Difficulty: {game.difficulty}
          </span>
        </div>
      </div>

      {/* Main Play Area + Game Detail Sidebar */}
      <div className="grid items-start gap-6 lg:grid-cols-12">
        {/* Live Game Interface */}
        <div className="lg:col-span-7 xl:col-span-8">
          <GameContainer game={game} autoStart={autoStart} />
        </div>

        {/* Game Detail Info, Instructions & Preferences */}
        <aside className="space-y-5 lg:col-span-5 xl:col-span-4">
          {/* Overview Card */}
          <div className="overflow-hidden rounded-3xl border border-slate-800/90 bg-arcade-900/90">
            <img
              src={game.thumbnail}
              alt={`${game.name} preview`}
              className="h-40 w-full object-cover"
            />
            <div className="p-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-xl font-extrabold text-white">{game.name}</h2>
                {game.localName && (
                  <span className="rounded-lg bg-indigo-500/15 px-2.5 py-0.5 text-xs font-bold text-indigo-300">
                    {game.localName}
                  </span>
                )}
              </div>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-300">{game.description}</p>

              {/* Personal Stats Summary */}
              <div className="mt-4 grid grid-cols-2 gap-3 rounded-2xl border border-slate-800 bg-arcade-950/75 p-3.5">
                <div>
                  <span className="flex items-center gap-1 text-[11px] font-semibold uppercase text-amber-300/80">
                    <Trophy className="h-3.5 w-3.5" />
                    Best Score
                  </span>
                  <p className="mt-0.5 font-display text-xl font-extrabold text-amber-300">
                    {(gameRecord?.bestScore || 0).toLocaleString()}
                  </p>
                </div>
                <div>
                  <span className="text-[11px] font-semibold uppercase text-slate-400">
                    Completed Runs
                  </span>
                  <p className="mt-0.5 font-display text-xl font-extrabold text-white">
                    {gameRecord?.gamesPlayed || 0}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Gameplay Assists / Settings */}
          <div className="rounded-3xl border border-slate-800/90 bg-arcade-900/90 p-5">
            <h3 className="flex items-center gap-2 font-display text-base font-bold text-white">
              <Sliders className="h-4 w-4 text-cyan-400" />
              Game Preferences
            </h3>
            <div className="mt-3.5 space-y-3">
              {game.id === 'bubble-shooter' && (
                <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-800 bg-arcade-950/70 px-3.5 py-2.5">
                  <span className="text-sm font-medium text-slate-200">Show Aim Trajectory</span>
                  <input
                    type="checkbox"
                    checked={settings.showTrajectory}
                    onChange={(e) => updateSettings({ showTrajectory: e.target.checked })}
                    className="h-4 w-4 accent-cyan-400"
                  />
                </label>
              )}
              {game.id === 'block-puzzle' && (
                <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-800 bg-arcade-950/70 px-3.5 py-2.5">
                  <span className="text-sm font-medium text-slate-200">Show Placement Preview</span>
                  <input
                    type="checkbox"
                    checked={settings.showPlacementHints}
                    onChange={(e) => updateSettings({ showPlacementHints: e.target.checked })}
                    className="h-4 w-4 accent-cyan-400"
                  />
                </label>
              )}
              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-800 bg-arcade-950/70 px-3.5 py-2.5">
                <span className="text-sm font-medium text-slate-200">Sound Effects</span>
                <input
                  type="checkbox"
                  checked={settings.soundEnabled}
                  onChange={(e) => updateSettings({ soundEnabled: e.target.checked })}
                  className="h-4 w-4 accent-indigo-400"
                />
              </label>
            </div>
          </div>

          {/* How to Play Instructions */}
          <div className="rounded-3xl border border-slate-800/90 bg-arcade-900/90 p-5">
            <h3 className="flex items-center gap-2 font-display text-base font-bold text-white">
              <BookOpen className="h-4 w-4 text-indigo-400" />
              How to Play
            </h3>
            <ol className="mt-3 space-y-2 text-sm text-slate-300">
              {game.instructions.map((step, index) => (
                <li key={step} className="flex gap-2.5">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-indigo-500/20 text-[11px] font-bold text-indigo-300">
                    {index + 1}
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </div>

          {/* Controls */}
          <div className="rounded-3xl border border-slate-800/90 bg-arcade-900/90 p-5">
            <h3 className="flex items-center gap-2 font-display text-base font-bold text-white">
              <Keyboard className="h-4 w-4 text-emerald-400" />
              Controls
            </h3>
            <div className="mt-3 space-y-2">
              {game.controls.map((item) => (
                <div
                  key={item.key}
                  className="flex items-center justify-between rounded-xl border border-slate-800/80 bg-arcade-950/70 px-3 py-2 text-xs"
                >
                  <span className="font-bold text-cyan-300">{item.key}</span>
                  <span className="text-slate-300">{item.action}</span>
                </div>
              ))}
            </div>
          </div>
        </aside>
      </div>

      {/* Related Games */}
      {relatedGames.length > 0 && (
        <section className="mt-12">
          <h2 className="flex items-center gap-2 font-display text-xl font-extrabold text-white">
            <Sparkles className="h-5 w-5 text-cyan-400" />
            More Games You&apos;ll Enjoy
          </h2>
          <div className="mt-5 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {relatedGames.map((rel) => (
              <GameCard
                key={rel.id}
                game={rel}
                bestScore={scores[rel.id]?.bestScore || 0}
                gamesPlayed={scores[rel.id]?.gamesPlayed || 0}
              />
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
