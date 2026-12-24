import React, { useEffect, useRef, useCallback } from 'react';
import { ArrowLeft, ArrowRight, ArrowDown, RotateCw, ArrowDownToLine, Repeat } from 'lucide-react';
import { BlockPuzzleEngine, CANVAS_HEIGHT, CANVAS_WIDTH } from './engine.js';
import soundService from '../../services/sound';

const DAS_DELAY = 0.15; // seconds before held arrow repeats
const ARR_INTERVAL = 0.055; // seconds between repeated steps

/**
 * BlockPuzzle (Xếp Hình) React component wrapping the falling-block Canvas engine.
 * Pieces automatically fall from top to bottom; players use Arrow keys (or touch buttons/gestures)
 * to rotate, shift left/right, soft-drop, or hard-drop.
 */
export default function BlockPuzzle({
  onScoreChange,
  onStatusChange,
  onGameOver,
  onMetricsChange,
  showPlacementHints = true,
  controlsRef,
  isFullscreen = false,
}) {
  const canvasRef = useRef(null);
  const engineRef = useRef(null);
  const rafRef = useRef(null);
  const lastTimeRef = useRef(0);
  const showHintsRef = useRef(showPlacementHints);
  const touchStartRef = useRef(null);

  // Smooth held-key state for responsive arrow movement
  const heldRef = useRef({
    left: { active: false, timer: 0 },
    right: { active: false, timer: 0 },
    down: { active: false, timer: 0 },
  });

  useEffect(() => {
    showHintsRef.current = showPlacementHints;
  }, [showPlacementHints]);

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

    const engine = new BlockPuzzleEngine({
      onSound: (event, a, b) => {
        if (event === 'pickup') soundService.playPickup();
        else if (event === 'place') soundService.playPlace();
        else if (event === 'clear') soundService.playClear(a, b);
        else if (event === 'gameover') soundService.playGameOver();
      },
      onStateChange: (snapshot) => {
        callbacksRef.current.onScoreChange?.(snapshot.score);
        callbacksRef.current.onStatusChange?.(snapshot.status);
        callbacksRef.current.onMetricsChange?.({
          linesCleared: snapshot.linesCleared,
          level: snapshot.level,
          streak: snapshot.streak,
        });
      },
      onGameOver: (finalScore) => {
        callbacksRef.current.onGameOver?.(finalScore);
      },
    });

    engineRef.current = engine;
    lastTimeRef.current = performance.now();

    const processHeldKey = (state, dt, action) => {
      if (!state.active) return;
      state.timer += dt;
      while (state.timer >= DAS_DELAY) {
        action();
        state.timer -= ARR_INTERVAL;
      }
    };

    const loop = (now) => {
      const dt = Math.min(0.05, (now - lastTimeRef.current) / 1000);
      lastTimeRef.current = now;

      if (engine.status === 'playing') {
        processHeldKey(heldRef.current.left, dt, () => engine.moveHorizontal(-1));
        processHeldKey(heldRef.current.right, dt, () => engine.moveHorizontal(1));
        processHeldKey(heldRef.current.down, dt, () => engine.softDrop());
      }

      engine.update(dt);
      engine.render(ctx, { showPlacementHints: showHintsRef.current });
      rafRef.current = window.requestAnimationFrame(loop);
    };

    rafRef.current = window.requestAnimationFrame(loop);

    const handleKeyDown = (e) => {
      if (e.target && ['INPUT', 'TEXTAREA'].includes(e.target.tagName)) return;

      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        e.preventDefault();
        if (!heldRef.current.left.active) {
          engine.moveHorizontal(-1);
          heldRef.current.left = { active: true, timer: 0 };
        }
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        e.preventDefault();
        if (!heldRef.current.right.active) {
          engine.moveHorizontal(1);
          heldRef.current.right = { active: true, timer: 0 };
        }
      } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        e.preventDefault();
        if (!heldRef.current.down.active) {
          engine.softDrop();
          heldRef.current.down = { active: true, timer: 0 };
        }
      } else if (e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'KeyX') {
        e.preventDefault();
        if (!e.repeat) engine.rotate(1);
      } else if (e.code === 'KeyZ') {
        e.preventDefault();
        if (!e.repeat) engine.rotate(-1);
      } else if (e.code === 'Space' || e.key === ' ') {
        e.preventDefault();
        if (!e.repeat) engine.hardDrop();
      } else if (e.code === 'KeyC' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
        e.preventDefault();
        if (!e.repeat) engine.holdPiece();
      } else if (e.code === 'KeyP') {
        e.preventDefault();
        engine.togglePause();
      } else if (e.code === 'KeyR') {
        e.preventDefault();
        soundService.playButton();
        engine.reset();
      }
    };

    const handleKeyUp = (e) => {
      if (e.code === 'Space' || e.key === ' ') {
        if (!e.target || !['INPUT', 'TEXTAREA'].includes(e.target.tagName)) {
          e.preventDefault();
        }
      }
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        heldRef.current.left.active = false;
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        heldRef.current.right.active = false;
      } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        heldRef.current.down.active = false;
      }
    };

    const handleBlur = () => {
      heldRef.current.left.active = false;
      heldRef.current.right.active = false;
      heldRef.current.down.active = false;
    };

    window.addEventListener('keydown', handleKeyDown, { capture: true });
    window.addEventListener('keyup', handleKeyUp, { capture: true });
    window.addEventListener('blur', handleBlur);

    return () => {
      if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
      window.removeEventListener('resize', setupCanvasDpi);
      window.removeEventListener('keydown', handleKeyDown, { capture: true });
      window.removeEventListener('keyup', handleKeyUp, { capture: true });
      window.removeEventListener('blur', handleBlur);
      engineRef.current = null;
    };
  }, []);

  // Touch & pointer gestures directly on Canvas (tap to rotate, swipe left/right/down)
  const handlePointerDown = useCallback((e) => {
    e.preventDefault();
    touchStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      moved: false,
      time: performance.now(),
    };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  }, []);

  const handlePointerMove = useCallback((e) => {
    const start = touchStartRef.current;
    if (!start || !engineRef.current) return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    const threshold = 28;

    if (Math.abs(dx) >= threshold && Math.abs(dx) > Math.abs(dy)) {
      engineRef.current.moveHorizontal(dx > 0 ? 1 : -1);
      start.x = e.clientX;
      start.moved = true;
    } else if (dy >= threshold * 1.15 && Math.abs(dy) > Math.abs(dx)) {
      engineRef.current.softDrop();
      start.y = e.clientY;
      start.moved = true;
    }
  }, []);

  const handlePointerUp = useCallback((e) => {
    const start = touchStartRef.current;
    touchStartRef.current = null;
    if (!start || !engineRef.current) return;
    const elapsed = performance.now() - start.time;
    // Quick tap rotates the falling piece
    if (!start.moved && elapsed < 260) {
      engineRef.current.rotate(1);
    }
  }, []);

  return (
    <div className="relative flex w-full flex-col items-center justify-center">
      <div
        className="relative w-full overflow-hidden rounded-2xl border border-cyan-500/25 bg-slate-950 shadow-2xl"
        style={{
          aspectRatio: `${CANVAS_WIDTH} / ${CANVAS_HEIGHT}`,
          maxWidth: isFullscreen
            ? `min(540px, calc(76vh * ${CANVAS_WIDTH} / ${CANVAS_HEIGHT}))`
            : `min(460px, calc(66vh * ${CANVAS_WIDTH} / ${CANVAS_HEIGHT}))`,
        }}
      >
        <canvas
          ref={canvasRef}
          className="game-canvas block h-full w-full cursor-pointer"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={() => {
            touchStartRef.current = null;
          }}
        />
      </div>

      {/* Tactile On-Screen Controls (great for mobile/tablet & quick clicks) */}
      <div className="mt-3 flex w-full max-w-[440px] flex-wrap items-center justify-center gap-2">
        <button
          type="button"
          onClick={() => engineRef.current?.moveHorizontal(-1)}
          className="flex h-11 w-12 items-center justify-center rounded-xl border border-slate-700/80 bg-arcade-900 text-slate-200 transition-colors hover:border-cyan-400/50 hover:bg-arcade-800 active:scale-95"
          aria-label="Move Left"
          title="Move Left (←)"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>

        <button
          type="button"
          onClick={() => engineRef.current?.rotate(1)}
          className="flex h-11 items-center justify-center gap-1.5 rounded-xl border border-indigo-500/40 bg-indigo-500/20 px-4 text-xs font-bold text-indigo-200 transition-colors hover:bg-indigo-500/30 active:scale-95"
          aria-label="Rotate Piece"
          title="Rotate Piece (↑)"
        >
          <RotateCw className="h-4 w-4 text-cyan-300" />
          <span>Rotate</span>
        </button>

        <button
          type="button"
          onClick={() => engineRef.current?.moveHorizontal(1)}
          className="flex h-11 w-12 items-center justify-center rounded-xl border border-slate-700/80 bg-arcade-900 text-slate-200 transition-colors hover:border-cyan-400/50 hover:bg-arcade-800 active:scale-95"
          aria-label="Move Right"
          title="Move Right (→)"
        >
          <ArrowRight className="h-5 w-5" />
        </button>

        <button
          type="button"
          onClick={() => engineRef.current?.softDrop()}
          className="flex h-11 w-12 items-center justify-center rounded-xl border border-slate-700/80 bg-arcade-900 text-slate-200 transition-colors hover:border-cyan-400/50 hover:bg-arcade-800 active:scale-95"
          aria-label="Soft Drop"
          title="Soft Drop (↓)"
        >
          <ArrowDown className="h-5 w-5" />
        </button>

        <button
          type="button"
          onClick={() => engineRef.current?.hardDrop()}
          className="flex h-11 items-center justify-center gap-1 rounded-xl border border-cyan-500/40 bg-cyan-500/15 px-3 text-xs font-bold text-cyan-200 transition-colors hover:bg-cyan-500/25 active:scale-95"
          aria-label="Hard Drop"
          title="Hard Drop (Space)"
        >
          <ArrowDownToLine className="h-4 w-4" />
          <span>Drop</span>
        </button>

        <button
          type="button"
          onClick={() => engineRef.current?.holdPiece()}
          className="flex h-11 items-center justify-center gap-1 rounded-xl border border-slate-700/80 bg-arcade-900 px-3 text-xs font-bold text-slate-300 transition-colors hover:border-amber-400/40 hover:text-amber-200 active:scale-95"
          aria-label="Hold Piece"
          title="Hold Piece (C)"
        >
          <Repeat className="h-4 w-4" />
          <span>Hold</span>
        </button>
      </div>

      <div className="mt-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-slate-400">
        <span>↑ Rotate • ← → Move • ↓ Soft Drop</span>
        <span>Space: Hard Drop • C: Hold</span>
        <span>P: Pause • R: Restart</span>
      </div>
    </div>
  );
}
