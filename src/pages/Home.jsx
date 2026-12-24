import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  Play,
  Trophy,
  Clock,
  Flame,
  Sparkles,
  Grid2x2,
  X,
  ArrowRight,
  Rocket,
} from 'lucide-react';
import GameCard from '../components/GameCard.jsx';
import {
  getAllGames,
  getCategories,
  getFeaturedGames,
  getPopularGames,
  getRecentlyAddedGames,
  searchGames,
  getGameById,
  UPCOMING_GAMES_ROADMAP,
} from '../services/gameRegistry';
import { useHighScores } from '../hooks/useHighScores';

export default function Home() {
  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');

  const { scores, recentlyPlayed } = useHighScores();

  const categories = useMemo(() => getCategories(), []);
  const allGames = useMemo(() => getAllGames(), []);
  const featuredGames = useMemo(() => getFeaturedGames(), []);
  const popularGames = useMemo(() => getPopularGames(), []);
  const recentlyAddedGames = useMemo(() => getRecentlyAddedGames(), []);

  const filteredGames = useMemo(
    () => searchGames(query, selectedCategory),
    [query, selectedCategory]
  );

  const recentPlayedGames = useMemo(() => {
    return recentlyPlayed
      .map((entry) => {
        const game = getGameById(entry.gameId);
        return game ? { ...game, playedAt: entry.playedAt } : null;
      })
      .filter(Boolean);
  }, [recentlyPlayed]);

  const scoredGames = useMemo(() => {
    return allGames
      .map((game) => ({
        game,
        record: scores[game.id] || { bestScore: 0, gamesPlayed: 0, lastScore: 0 },
      }))
      .sort((a, b) => b.record.bestScore - a.record.bestScore);
  }, [allGames, scores]);

  const isFiltering = query.trim().length > 0 || selectedCategory !== 'All';

  return (
    <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-10">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl border border-indigo-500/25 bg-gradient-to-br from-arcade-900 via-arcade-900 to-indigo-950/80 p-6 shadow-2xl sm:p-10">
        <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-indigo-500/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-20 left-1/3 h-64 w-64 rounded-full bg-cyan-400/15 blur-3xl" />

        <div className="relative grid items-center gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-cyan-400/30 bg-cyan-400/10 px-3.5 py-1 text-xs font-bold text-cyan-300">
              <Sparkles className="h-3.5 w-3.5" />
              Instant Play • No Downloads • Desktop &amp; Mobile
            </div>

            <h1 className="mt-4 font-display text-3xl font-extrabold tracking-tight text-white sm:text-5xl">
              Play Modern{' '}
              <span className="bg-gradient-to-r from-indigo-400 via-cyan-300 to-emerald-300 bg-clip-text text-transparent">
                HTML5 Games
              </span>{' '}
              Instantly
            </h1>

            <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-300 sm:text-base">
              Welcome to <strong>MiniGame World</strong> — jump straight into smooth 60 FPS arcade
              and puzzle classics right in your browser. Aim &amp; pop eggs in Bubble Shooter or
              rotate falling blocks with arrow keys in Block Puzzle.
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link
                to="/game/bubble-shooter?play=1"
                className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-indigo-500 to-cyan-400 px-6 py-3 text-sm font-extrabold text-slate-950 shadow-glow transition-transform hover:scale-[1.03] active:scale-[0.98]"
              >
                <Play className="h-4 w-4 fill-slate-950" />
                Play Bubble Shooter
              </Link>
              <Link
                to="/game/block-puzzle?play=1"
                className="inline-flex items-center gap-2 rounded-2xl border border-cyan-400/35 bg-arcade-950/75 px-5 py-3 text-sm font-bold text-cyan-200 transition-all hover:border-cyan-300/60 hover:bg-arcade-800"
              >
                <Play className="h-4 w-4 text-cyan-300" />
                Block Puzzle
              </Link>
              <Link
                to="/game/game-2048?play=1"
                className="inline-flex items-center gap-2 rounded-2xl border border-amber-400/35 bg-arcade-950/75 px-5 py-3 text-sm font-bold text-amber-200 transition-all hover:border-amber-300/60 hover:bg-arcade-800"
              >
                <Play className="h-4 w-4 text-amber-300" />
                Play 2048
              </Link>
              <Link
                to="/game/gman-toilet?play=1"
                className="inline-flex items-center gap-2 rounded-2xl border border-yellow-400/40 bg-yellow-500/10 px-5 py-3 text-sm font-bold text-yellow-200 transition-all hover:border-yellow-300/70 hover:bg-yellow-500/20"
              >
                <Play className="h-4 w-4 text-yellow-300" />
                G-Man Toilet
              </Link>
            </div>
          </div>

          {/* Personal High Score Card */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-slate-700/70 bg-arcade-950/80 p-5 backdrop-blur-md">
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-2 font-display text-sm font-bold uppercase tracking-wider text-amber-300">
                  <Trophy className="h-4 w-4" />
                  Your Best Scores
                </h2>
                <span className="text-[11px] font-medium text-slate-400">Saved locally</span>
              </div>

              <div className="mt-4 space-y-3">
                {scoredGames.map(({ game, record }) => (
                  <Link
                    key={game.id}
                    to={`/game/${game.id}?play=1`}
                    className="flex items-center justify-between rounded-xl border border-slate-800 bg-arcade-900/90 px-3.5 py-2.5 transition-colors hover:border-indigo-500/40"
                  >
                    <div className="flex items-center gap-3">
                      <img
                        src={game.thumbnail}
                        alt={game.name}
                        className="h-10 w-14 rounded-lg object-cover"
                      />
                      <div>
                        <p className="text-sm font-bold text-white">{game.name}</p>
                        <p className="text-xs text-slate-400">
                          {record.gamesPlayed > 0
                            ? `${record.gamesPlayed} completed ${record.gamesPlayed === 1 ? 'run' : 'runs'}`
                            : record.bestScore > 0
                              ? 'High score recorded'
                              : 'Ready to set a record'}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-display text-lg font-extrabold text-amber-300">
                        {record.bestScore.toLocaleString()}
                      </p>
                      <p className="text-[10px] font-semibold uppercase text-slate-500">Best</p>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Search & Category Filter Bar */}
      <section className="mt-8 flex flex-col gap-4 rounded-2xl border border-slate-800/80 bg-arcade-900/70 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-md">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search games by name (e.g., Bubble, Block, Bắn Trứng)..."
            className="w-full rounded-xl border border-slate-700/80 bg-arcade-950 py-2.5 pl-10 pr-9 text-sm text-white placeholder-slate-500 transition-colors focus:border-cyan-400 focus:outline-none"
            aria-label="Search games"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
              aria-label="Clear search"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Game categories">
          <span className="mr-1 hidden items-center gap-1 text-xs font-semibold text-slate-400 md:inline-flex">
            <Grid2x2 className="h-3.5 w-3.5" />
            Category:
          </span>
          {categories.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedCategory(cat)}
                className={`rounded-xl px-3.5 py-2 text-xs font-bold transition-all ${
                  active
                    ? 'bg-gradient-to-r from-indigo-500 to-cyan-500 text-slate-950 shadow-sm'
                    : 'border border-slate-700/80 bg-arcade-950 text-slate-300 hover:border-slate-600 hover:text-white'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </section>

      {/* Filtered Search Results */}
      {isFiltering ? (
        <section className="mt-8">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl font-extrabold text-white">
              Matching Games ({filteredGames.length})
            </h2>
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setSelectedCategory('All');
              }}
              className="text-xs font-semibold text-cyan-300 hover:underline"
            >
              Reset filters
            </button>
          </div>

          {filteredGames.length === 0 ? (
            <div className="mt-6 rounded-2xl border border-slate-800 bg-arcade-900/60 p-10 text-center">
              <p className="font-display text-lg font-bold text-white">No games matched "{query}"</p>
              <p className="mt-1 text-sm text-slate-400">
                Try searching for Bubble Shooter or Block Puzzle, or switch back to All categories.
              </p>
            </div>
          ) : (
            <div className="mt-5 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {filteredGames.map((game) => (
                <GameCard
                  key={game.id}
                  game={game}
                  bestScore={scores[game.id]?.bestScore || 0}
                  gamesPlayed={scores[game.id]?.gamesPlayed || 0}
                />
              ))}
            </div>
          )}
        </section>
      ) : (
        <>
          {/* Recently Played Section (only when user has history) */}
          {recentPlayedGames.length > 0 && (
            <section className="mt-10">
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-2 font-display text-xl font-extrabold text-white sm:text-2xl">
                  <Clock className="h-5 w-5 text-cyan-400" />
                  Jump Back In — Recently Played
                </h2>
              </div>
              <div className="mt-4 grid gap-5 sm:grid-cols-2">
                {recentPlayedGames.map((game) => (
                  <GameCard
                    key={`recent-${game.id}`}
                    game={game}
                    bestScore={scores[game.id]?.bestScore || 0}
                    gamesPlayed={scores[game.id]?.gamesPlayed || 0}
                    compact
                  />
                ))}
              </div>
            </section>
          )}

          {/* Featured Games */}
          <section className="mt-10">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 font-display text-xl font-extrabold text-white sm:text-2xl">
                <Sparkles className="h-5 w-5 text-indigo-400" />
                Featured Games
              </h2>
              <span className="text-xs font-semibold text-slate-400">
                {featuredGames.length} playable now
              </span>
            </div>
            <div className="mt-5 grid gap-6 sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-4">
              {featuredGames.map((game) => (
                <GameCard
                  key={`featured-${game.id}`}
                  game={game}
                  bestScore={scores[game.id]?.bestScore || 0}
                  gamesPlayed={scores[game.id]?.gamesPlayed || 0}
                />
              ))}
            </div>
          </section>

          {/* Popular & Recently Added Row */}
          <section className="mt-12 grid gap-8 lg:grid-cols-2">
            {/* Popular Games */}
            <div className="rounded-3xl border border-slate-800/80 bg-arcade-900/50 p-5 sm:p-6">
              <h2 className="flex items-center gap-2 font-display text-lg font-extrabold text-white sm:text-xl">
                <Flame className="h-5 w-5 text-rose-400" />
                Popular Games
              </h2>
              <div className="mt-4 space-y-3">
                {popularGames.map((game, idx) => (
                  <Link
                    key={`pop-${game.id}`}
                    to={`/game/${game.id}?play=1`}
                    className="group flex items-center gap-4 rounded-2xl border border-slate-800 bg-arcade-950/75 p-3 transition-all hover:border-indigo-500/45"
                  >
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-500/15 font-display text-sm font-extrabold text-indigo-300">
                      #{idx + 1}
                    </span>
                    <img
                      src={game.thumbnail}
                      alt={game.name}
                      className="h-14 w-20 shrink-0 rounded-xl object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-display text-base font-bold text-white group-hover:text-cyan-300">
                        {game.name}
                      </p>
                      <p className="truncate text-xs text-slate-400">
                        {game.category} • {game.difficulty}
                      </p>
                    </div>
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-indigo-500/15 px-3 py-1.5 text-xs font-bold text-indigo-200 transition-colors group-hover:bg-cyan-400 group-hover:text-slate-950">
                      Play
                      <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </Link>
                ))}
              </div>
            </div>

            {/* Recently Added */}
            <div className="rounded-3xl border border-slate-800/80 bg-arcade-900/50 p-5 sm:p-6">
              <h2 className="flex items-center gap-2 font-display text-lg font-extrabold text-white sm:text-xl">
                <Rocket className="h-5 w-5 text-emerald-400" />
                Recently Added
              </h2>
              <div className="mt-4 space-y-3">
                {recentlyAddedGames.map((game) => (
                  <Link
                    key={`new-${game.id}`}
                    to={`/game/${game.id}?play=0`}
                    className="group flex items-center gap-4 rounded-2xl border border-slate-800 bg-arcade-950/75 p-3 transition-all hover:border-cyan-500/45"
                  >
                    <img
                      src={game.thumbnail}
                      alt={game.name}
                      className="h-14 w-20 shrink-0 rounded-xl object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <p className="truncate font-display text-base font-bold text-white group-hover:text-cyan-300">
                          {game.name}
                        </p>
                        <span className="rounded-md bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-bold uppercase text-emerald-300">
                          New
                        </span>
                      </div>
                      <p className="mt-0.5 truncate text-xs text-slate-400">{game.tagline}</p>
                    </div>
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-slate-700 px-3 py-1.5 text-xs font-bold text-slate-200 group-hover:border-cyan-400/60 group-hover:text-cyan-300">
                      Details
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          </section>

          {/* Future Expansion Roadmap */}
          <section className="mt-12 rounded-3xl border border-slate-800/70 bg-arcade-900/40 p-6">
            <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
              <div>
                <h2 className="font-display text-lg font-extrabold text-white">
                  Expanding Game Library — Coming Next
                </h2>
                <p className="text-xs text-slate-400">
                  Powered by our modular Game Registry architecture. Drop in new game modules anytime.
                </p>
              </div>
              <span className="inline-flex w-fit items-center rounded-full border border-slate-700 bg-arcade-950 px-3 py-1 text-[11px] font-semibold text-slate-400">
                Roadmap Preview
              </span>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              {UPCOMING_GAMES_ROADMAP.map((item) => (
                <div
                  key={item.name}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-800 bg-arcade-950/70 px-3.5 py-2 text-xs text-slate-400"
                >
                  <span className="font-semibold text-slate-300">{item.name}</span>
                  <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-400">
                    {item.category}
                  </span>
                </div>
              ))}
            </div>
          </section>
        </>
      )}
    </main>
  );
}
