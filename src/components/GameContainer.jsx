import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Play,
  Pause,
  RotateCcw,
  Maximize2,
  Minimize2,
  Volume2,
  VolumeX,
  Home,
  Trophy,
  Sparkles,
} from 'lucide-react';
import ScoreBoard from './ScoreBoard.jsx';
import { useGameSettings } from '../hooks/useGameSettings';
import { useHighScores } from '../hooks/useHighScores';
import soundService from '../services/sound';

/**
 * Reusable GameContainer hosting any registered game component with:
 * - Score & Best Score HUD
 * - Start / Pause / Resume / Restart controls
 * - Sound toggle & Fullscreen toggle
 * - Pause and Game Over overlays with Play Again & Back to Homepage
 */
export default function GameContainer({ game, autoStart = true }) {
  const containerRef = useRef(null);
  const controlsRef = useRef(null);

  const { settings, toggleSound } = useGameSettings();
  const { bestScore, recordScore, recordGameStart } = useHighScores(game.id);

  const [started, setStarted] = useState(autoStart);
  const [score, setScore] = useState(0);
  const [status, setStatus] = useState('playing'); // 'playing' | 'paused' | 'gameover'
  const [metrics, setMetrics] = useState({});
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isNewBest, setIsNewBest] = useState(false);
  const [sessionKey, setSessionKey] = useState(0);

  // Reset local HUD whenever switching games
  useEffect(() => {
    setScore(0);
    setStatus('playing');
    setMetrics({});
    setIsNewBest(false);
    setStarted(autoStart);
    setSessionKey((k) => k + 1);
  }, [game.id, autoStart]);

  useEffect(() => {
    if (started) {
      recordGameStart(game.id);
    }
  }, [game.id, started, recordGameStart]);

  useEffect(() => {
    const handleFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => document.removeEventListener('fullscreenchange', handleFsChange);
  }, []);

  // Prevent Space / Arrow keys from accidentally scrolling the viewport while playing
  useEffect(() => {
    if (!started) return undefined;
    const blockGameKeyScroll = (e) => {
      if (e.target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
      const isSpace =
        e.code === 'Space' || e.key === ' ' || e.key === 'Spacebar' || e.keyCode === 32;
      if (isSpace) {
        e.preventDefault();
      }
    };
    window.addEventListener('keydown', blockGameKeyScroll, { capture: true, passive: false });
    window.addEventListener('keypress', blockGameKeyScroll, { capture: true, passive: false });
    return () => {
      window.removeEventListener('keydown', blockGameKeyScroll, { capture: true });
      window.removeEventListener('keypress', blockGameKeyScroll, { capture: true });
    };
  }, [started]);

  const handleScoreChange = useCallback(
    (nextScore) => {
      setScore(nextScore);
      if (nextScore > bestScore) {
        const res = recordScore(game.id, nextScore, { isGameOver: false });
        if (res.isNewBest) setIsNewBest(true);
      }
    },
    [bestScore, game.id, recordScore]
  );

  const handleGameOver = useCallback(
    (finalScore) => {
      setScore(finalScore);
      const res = recordScore(game.id, finalScore, { isGameOver: true });
      if (res.isNewBest && finalScore > 0) {
        setIsNewBest(true);
      }
    },
    [game.id, recordScore]
  );

  const handleStart = () => {
    soundService.playButton();
    setStarted(true);
    setStatus('playing');
  };

  const handlePauseToggle = () => {
    soundService.playButton();
    controlsRef.current?.togglePause();
  };

  const handleRestart = () => {
    setScore(0);
    setIsNewBest(false);
    setStatus('playing');
    if (controlsRef.current?.restart) {
      controlsRef.current.restart();
    } else {
      setSessionKey((k) => k + 1);
    }
  };

  const handleFullscreenToggle = async () => {
    soundService.playButton();
    const el = containerRef.current;
    if (!el) return;
    try {
      if (!document.fullscreenElement) {
        await el.requestFullscreen?.();
      } else {
        await document.exitFullscreen?.();
      }
    } catch {
      // Fallback if browser denies fullscreen
    }
  };

  const GameComponent = game.component;

  return (
    <section
      ref={containerRef}
      className={`relative overflow-hidden rounded-3xl border border-slate-800/90 bg-arcade-950/95 shadow-2xl ${
        isFullscreen ? 'flex h-screen w-screen flex-col justify-between p-4 sm:p-6' : 'p-4 sm:p-6'
      }`}
    >
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-800 bg-arcade-900 px-3 py-2 text-xs font-semibold text-slate-300 transition-colors hover:border-slate-700 hover:text-white"
          >
            <Home className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Portal</span>
          </Link>
          <div>
            <h1 className="font-display text-lg font-extrabold text-white sm:text-xl">
              {game.name}{' '}
              {game.localName && (
                <span className="text-sm font-semibold text-indigo-300/80">({game.localName})</span>
              )}
            </h1>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex flex-wrap items-center gap-2">
          {started && status !== 'gameover' && (
            <button
              type="button"
              onClick={handlePauseToggle}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700/80 bg-arcade-900 px-3 py-2 text-xs font-bold text-slate-200 transition-colors hover:border-indigo-500/40 hover:bg-arcade-800"
            >
              {status === 'paused' ? (
                <>
                  <Play className="h-3.5 w-3.5 fill-emerald-400 text-emerald-400" />
                  <span>Resume</span>
                </>
              ) : (
                <>
                  <Pause className="h-3.5 w-3.5 text-cyan-300" />
                  <span>Pause</span>
                </>
              )}
            </button>
          )}

          {started && (
            <button
              type="button"
              onClick={handleRestart}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700/80 bg-arcade-900 px-3 py-2 text-xs font-bold text-slate-200 transition-colors hover:border-amber-500/40 hover:bg-arcade-800"
              title="Restart game (R)"
            >
              <RotateCcw className="h-3.5 w-3.5 text-amber-300" />
              <span>Restart</span>
            </button>
          )}

          <button
            type="button"
            onClick={toggleSound}
            className="inline-flex items-center justify-center rounded-xl border border-slate-700/80 bg-arcade-900 p-2 text-slate-200 transition-colors hover:border-indigo-500/40 hover:bg-arcade-800"
            aria-label={settings.soundEnabled ? 'Mute sound' : 'Unmute sound'}
            title={settings.soundEnabled ? 'Sound On' : 'Sound Off'}
          >
            {settings.soundEnabled ? (
              <Volume2 className="h-4 w-4 text-cyan-300" />
            ) : (
              <VolumeX className="h-4 w-4 text-slate-500" />
            )}
          </button>

          <button
            type="button"
            onClick={handleFullscreenToggle}
            className="inline-flex items-center justify-center rounded-xl border border-slate-700/80 bg-arcade-900 p-2 text-slate-200 transition-colors hover:border-indigo-500/40 hover:bg-arcade-800"
            aria-label={isFullscreen ? 'Exit full screen' : 'Enter full screen'}
            title={isFullscreen ? 'Exit Full Screen' : 'Full Screen'}
          >
            {isFullscreen ? (
              <Minimize2 className="h-4 w-4 text-indigo-300" />
            ) : (
              <Maximize2 className="h-4 w-4 text-indigo-300" />
            )}
          </button>
        </div>
      </div>

      {/* Live Scoreboard */}
      <div className="mt-4">
        <ScoreBoard score={score} bestScore={bestScore} metrics={metrics} gameId={game.id} />
      </div>

      {/* Play Area */}
      <div className="relative mt-4 flex flex-1 items-center justify-center">
        {!started ? (
          <div className="relative flex w-full max-w-[460px] flex-col items-center justify-center overflow-hidden rounded-2xl border border-slate-800 bg-arcade-900/90 p-6 text-center shadow-2xl">
            <img
              src={game.thumbnail}
              alt={game.name}
              className="mb-5 w-full rounded-xl border border-slate-700/60 object-cover shadow-lg"
            />
            <h2 className="font-display text-2xl font-extrabold text-white">{game.name}</h2>
            <p className="mt-2 max-w-sm text-sm text-slate-400">{game.tagline}</p>
            <button
              type="button"
              onClick={handleStart}
              className="mt-6 inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-indigo-500 to-cyan-400 px-8 py-3.5 text-base font-extrabold text-slate-950 shadow-glow transition-transform hover:scale-105 active:scale-95"
            >
              <Play className="h-5 w-5 fill-slate-950" />
              Start Playing
            </button>
          </div>
        ) : (
          <div className="relative w-full">
            <GameComponent
              key={`${game.id}-${sessionKey}`}
              controlsRef={controlsRef}
              onScoreChange={handleScoreChange}
              onStatusChange={setStatus}
              onGameOver={handleGameOver}
              onMetricsChange={setMetrics}
              showTrajectory={settings.showTrajectory}
              showPlacementHints={settings.showPlacementHints}
              isFullscreen={isFullscreen}
            />

            {/* Paused Overlay */}
            {status === 'paused' && (
              <div className="absolute inset-0 z-20 flex items-center justify-center rounded-2xl bg-arcade-950/75 backdrop-blur-sm">
                <div className="w-[88%] max-w-xs rounded-2xl border border-indigo-500/30 bg-arcade-900 p-6 text-center shadow-2xl">
                  <h3 className="font-display text-2xl font-extrabold text-white">Game Paused</h3>
                  <p className="mt-1.5 text-sm text-slate-400">Take a breather — your board is safe.</p>
                  <div className="mt-5 flex flex-col gap-2.5">
                    <button
                      type="button"
                      onClick={handlePauseToggle}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-500 to-cyan-400 px-4 py-3 text-sm font-extrabold text-slate-950 transition-transform hover:scale-[1.02]"
                    >
                      <Play className="h-4 w-4 fill-slate-950" />
                      Resume Game
                    </button>
                    <button
                      type="button"
                      onClick={handleRestart}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-700 bg-arcade-800 px-4 py-2.5 text-sm font-bold text-slate-200 hover:bg-slate-700"
                    >
                      <RotateCcw className="h-4 w-4" />
                      Restart
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Game Over Overlay */}
            {status === 'gameover' && (
              <div className="absolute inset-0 z-20 flex items-center justify-center rounded-2xl bg-arcade-950/80 backdrop-blur-sm">
                <div className="w-[90%] max-w-sm rounded-3xl border border-rose-500/35 bg-arcade-900 p-6 text-center shadow-2xl">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-500/15 text-rose-400">
                    <Trophy className="h-6 w-6" />
                  </div>
                  <h3 className="mt-3 font-display text-2xl font-extrabold text-white">Game Over</h3>

                  {isNewBest && (
                    <div className="mt-2 inline-flex items-center gap-1 rounded-full border border-amber-400/40 bg-amber-400/15 px-3 py-1 text-xs font-bold text-amber-300">
                      <Sparkles className="h-3.5 w-3.5" />
                      New Personal Best!
                    </div>
                  )}

                  <div className="mt-4 grid grid-cols-2 gap-3 rounded-2xl border border-slate-800 bg-arcade-950/80 p-3.5">
                    <div>
                      <p className="text-[11px] font-semibold uppercase text-slate-400">Final Score</p>
                      <p className="font-display text-2xl font-extrabold text-white">
                        {score.toLocaleString()}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] font-semibold uppercase text-amber-300/80">Best Score</p>
                      <p className="font-display text-2xl font-extrabold text-amber-300">
                        {Math.max(score, bestScore).toLocaleString()}
                      </p>
                    </div>
                  </div>

                  <div className="mt-5 flex flex-col gap-2.5">
                    <button
                      type="button"
                      onClick={handleRestart}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-500 to-cyan-400 px-5 py-3 text-sm font-extrabold text-slate-950 shadow-glow transition-transform hover:scale-[1.02]"
                    >
                      <RotateCcw className="h-4 w-4" />
                      Play Again
                    </button>
                    <Link
                      to="/"
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-700 bg-arcade-800 px-5 py-2.5 text-sm font-bold text-slate-200 transition-colors hover:bg-slate-700"
                    >
                      <Home className="h-4 w-4" />
                      Back to Homepage
                    </Link>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
