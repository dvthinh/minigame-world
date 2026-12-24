import React, { useEffect, useRef, useState, useCallback } from 'react';
import { ArrowUp, ArrowDown, ArrowLeft, ArrowRight, Undo2, Sparkles } from 'lucide-react';
import { Game2048Engine, CANVAS_HEIGHT, CANVAS_WIDTH } from './engine.js';
import soundService from '../../services/sound';

/**
 * 2048 React wrapper around the HTML5 Canvas sliding-tile engine.
 * Supports Arrow keys / WASD, touch & mouse swipes, Undo, and Endless mode after 2048.
 */
export default function Game2048({
  onScoreChange,
  onStatusChange,
  onGameOver,
  onMetricsChange,
  controlsRef,
  isFullscreen = false,
}) {
  const canvasRef = useRef(null);
  const engineRef = useRef(null);
  const rafRef = useRef(null);
  const lastTimeRef = useRef(0);
  const swipeStartRef = useRef(null);

  const [canUndo, setCanUndo] = useState(false);
  const [showWinOverlay, setShowWinOverlay] = useState(false);

  const callbacksRef = useRef({ onScoreChange, onStatusChange, onGameOver, onMetricsChange });
  useEffect(() => {
    callbacksRef.current = { onScoreChange, onStatusChange, onGameOver, onMetricsChange };
  }, [onScoreChange, onStatusChange, onGameOver, onMetricsChange]);

  useEffect(() => {
    if (!controlsRef) return;
    controlsRef.current = {
      pause: () => engineRef.current?.setStatus('paused'),
      resume: () => engineRef.current?.setStatus('playing'),
      togglePause: () => engineRef.current?.togglePause(),
      restart: () => {
        soundService.playButton();
        engineRef.current?.reset();
      },
      undo: () => engineRef.current?.undo(),
    };
    return () => {
      if (controlsRef) controlsRef.current = null;
    };
  }, [controlsRef]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    const setupCanvasDpi = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(CANVAS_WIDTH * dpr);
      canvas.height = Math.round(CANVAS_HEIGHT * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    setupCanvasDpi();
    window.addEventListener('resize', setupCanvasDpi);

    const engine = new Game2048Engine({
      onSound: (event, a, b) => {
        if (event === 'pickup') soundService.playPickup();
        else if (event === 'place') soundService.playPlace();
        else if (event === 'clear') soundService.playClear(a, b);
        else if (event === 'gameover') soundService.playGameOver();
      },
      onStateChange: (snapshot) => {
        setCanUndo(snapshot.canUndo);
        setShowWinOverlay(snapshot.showingWinBanner);
        callbacksRef.current.onScoreChange?.(snapshot.score);
        callbacksRef.current.onStatusChange?.(snapshot.status);
        callbacksRef.current.onMetricsChange?.({
          maxTile: snapshot.maxTile,
          moves: snapshot.moves,
        });
      },
      onGameOver: (finalScore) => {
        callbacksRef.current.onGameOver?.(finalScore);
      },
    });

    engineRef.current = engine;
    lastTimeRef.current = performance.now();

    const loop = (now) => {
      const dt = (now - lastTimeRef.current) / 1000;
      lastTimeRef.current = now;

      engine.update(dt);
      engine.render(ctx);
      rafRef.current = window.requestAnimationFrame(loop);
    };

    rafRef.current = window.requestAnimationFrame(loop);

    const handleKeyDown = (e) => {
      if (e.target && ['INPUT', 'TEXTAREA'].includes(e.target.tagName)) return;

      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        e.preventDefault();
        engine.move('left');
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        e.preventDefault();
        engine.move('right');
      } else if (e.code === 'ArrowUp' || e.code === 'KeyW') {
        e.preventDefault();
        engine.move('up');
      } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        e.preventDefault();
        engine.move('down');
      } else if (e.code === 'KeyU' || e.code === 'KeyZ') {
        e.preventDefault();
        engine.undo();
      } else if (e.code === 'KeyP') {
        e.preventDefault();
        engine.togglePause();
      } else if (e.code === 'KeyR') {
        e.preventDefault();
        soundService.playButton();
        engine.reset();
      }
    };

    window.addEventListener('keydown', handleKeyDown, { capture: true });

    return () => {
      if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
      window.removeEventListener('resize', setupCanvasDpi);
      window.removeEventListener('keydown', handleKeyDown, { capture: true });
      engineRef.current = null;
    };
  }, []);

  const handlePointerDown = useCallback((e) => {
    e.preventDefault();
    swipeStartRef.current = { x: e.clientX, y: e.clientY };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  }, []);

  const handlePointerUp = useCallback((e) => {
    const start = swipeStartRef.current;
    swipeStartRef.current = null;
    if (!start || !engineRef.current) return;

    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    const minSwipe = 24;
    if (Math.hypot(dx, dy) < minSwipe) return;

    if (Math.abs(dx) > Math.abs(dy)) {
      engineRef.current.move(dx > 0 ? 'right' : 'left');
    } else {
      engineRef.current.move(dy > 0 ? 'down' : 'up');
    }
  }, []);

  return (
    <div className="relative flex w-full flex-col items-center justify-center">
      <div
        className="relative w-full overflow-hidden rounded-2xl border border-amber-500/30 bg-slate-950 shadow-2xl"
        style={{
          aspectRatio: `${CANVAS_WIDTH} / ${CANVAS_HEIGHT}`,
          maxWidth: isFullscreen
            ? `min(540px, calc(74vh * ${CANVAS_WIDTH} / ${CANVAS_HEIGHT}))`
            : `min(460px, calc(64vh * ${CANVAS_WIDTH} / ${CANVAS_HEIGHT}))`,
        }}
      >
        <canvas
          ref={canvasRef}
          className="game-canvas block h-full w-full cursor-grab active:cursor-grabbing"
          onPointerDown={handlePointerDown}
          onPointerUp={handlePointerUp}
          onPointerCancel={() => {
            swipeStartRef.current = null;
          }}
        />

        {/* Celebratory 2048 Reached Overlay (allows Endless continuation) */}
        {showWinOverlay && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-arcade-950/75 backdrop-blur-sm">
            <div className="w-[86%] max-w-xs rounded-2xl border border-amber-400/45 bg-arcade-900 p-6 text-center shadow-2xl">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-400/20 text-amber-300">
                <Sparkles className="h-6 w-6" />
              </div>
              <h3 className="mt-3 font-display text-2xl font-extrabold text-amber-300">
                You Made 2048!
              </h3>
              <p className="mt-1.5 text-sm text-slate-300">
                Amazing merge! Keep pushing for 4096 or start fresh.
              </p>
              <div className="mt-5 flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={() => engineRef.current?.dismissWinBanner()}
                  className="w-full rounded-xl bg-gradient-to-r from-amber-400 to-orange-400 px-4 py-2.5 text-sm font-extrabold text-slate-950 transition-transform hover:scale-[1.02]"
                >
                  Keep Playing
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundService.playButton();
                    engineRef.current?.reset();
                  }}
                  className="w-full rounded-xl border border-slate-700 bg-arcade-800 px-4 py-2.5 text-sm font-bold text-slate-200 hover:bg-slate-700"
                >
                  New Game
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Tactile On-Screen Controls + Undo */}
      <div className="mt-3 flex w-full max-w-[440px] flex-wrap items-center justify-center gap-2">
        <button
          type="button"
          onClick={() => engineRef.current?.move('left')}
          className="flex h-11 w-12 items-center justify-center rounded-xl border border-slate-700/80 bg-arcade-900 text-slate-200 transition-colors hover:border-amber-400/50 hover:bg-arcade-800 active:scale-95"
          aria-label="Slide Left"
          title="Slide Left (←)"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>

        <button
          type="button"
          onClick={() => engineRef.current?.move('up')}
          className="flex h-11 w-12 items-center justify-center rounded-xl border border-slate-700/80 bg-arcade-900 text-slate-200 transition-colors hover:border-amber-400/50 hover:bg-arcade-800 active:scale-95"
          aria-label="Slide Up"
          title="Slide Up (↑)"
        >
          <ArrowUp className="h-5 w-5" />
        </button>

        <button
          type="button"
          onClick={() => engineRef.current?.move('down')}
          className="flex h-11 w-12 items-center justify-center rounded-xl border border-slate-700/80 bg-arcade-900 text-slate-200 transition-colors hover:border-amber-400/50 hover:bg-arcade-800 active:scale-95"
          aria-label="Slide Down"
          title="Slide Down (↓)"
        >
          <ArrowDown className="h-5 w-5" />
        </button>

        <button
          type="button"
          onClick={() => engineRef.current?.move('right')}
          className="flex h-11 w-12 items-center justify-center rounded-xl border border-slate-700/80 bg-arcade-900 text-slate-200 transition-colors hover:border-amber-400/50 hover:bg-arcade-800 active:scale-95"
          aria-label="Slide Right"
          title="Slide Right (→)"
        >
          <ArrowRight className="h-5 w-5" />
        </button>

        <button
          type="button"
          disabled={!canUndo}
          onClick={() => engineRef.current?.undo()}
          className={`flex h-11 items-center justify-center gap-1.5 rounded-xl border px-3.5 text-xs font-bold transition-colors ${
            canUndo
              ? 'border-amber-500/40 bg-amber-500/15 text-amber-200 hover:bg-amber-500/25 active:scale-95'
              : 'cursor-not-allowed border-slate-800 bg-arcade-900/50 text-slate-600'
          }`}
          aria-label="Undo Last Move"
          title="Undo Last Move (U / Z)"
        >
          <Undo2 className="h-4 w-4" />
          <span>Undo</span>
        </button>
      </div>

      <div className="mt-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-slate-400">
        <span>Slide: Arrow Keys / WASD / Swipe</span>
        <span>Undo: U / Z</span>
        <span>Pause: P • Restart: R</span>
      </div>
    </div>
  );
}
