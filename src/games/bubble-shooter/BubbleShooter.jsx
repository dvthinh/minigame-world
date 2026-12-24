import React, { useEffect, useRef, useCallback } from 'react';
import { BubbleShooterEngine } from './engine.js';
import { renderBubbleShooter } from './renderer.js';
import { CANVAS_HEIGHT, CANVAS_WIDTH } from './collision.js';
import soundService from '../../services/sound';

/**
 * BubbleShooter React wrapper around the Canvas engine.
 * Communicates HUD updates cleanly via callbacks without causing per-frame React re-renders.
 */
export default function BubbleShooter({
  onScoreChange,
  onStatusChange,
  onGameOver,
  onMetricsChange,
  showTrajectory = true,
  controlsRef,
  isFullscreen = false,
}) {
  const canvasRef = useRef(null);
  const engineRef = useRef(null);
  const rafRef = useRef(null);
  const lastTimeRef = useRef(0);
  const isPointerDownRef = useRef(false);
  const keysHeldRef = useRef({ left: false, right: false });
  const showTrajectoryRef = useRef(showTrajectory);

  useEffect(() => {
    showTrajectoryRef.current = showTrajectory;
  }, [showTrajectory]);

  const callbacksRef = useRef({ onScoreChange, onStatusChange, onGameOver, onMetricsChange });
  useEffect(() => {
    callbacksRef.current = { onScoreChange, onStatusChange, onGameOver, onMetricsChange };
  }, [onScoreChange, onStatusChange, onGameOver, onMetricsChange]);

  const getLogicalPoint = useCallback((clientX, clientY) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    const x = ((clientX - rect.left) / rect.width) * CANVAS_WIDTH;
    const y = ((clientY - rect.top) / rect.height) * CANVAS_HEIGHT;
    return { x, y };
  }, []);

  // Expose imperative controls (pause, resume, restart, swap) to GameContainer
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
      swap: () => engineRef.current?.swapBubbles(),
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

    const engine = new BubbleShooterEngine({
      onSound: (event, value) => {
        if (event === 'shoot') soundService.playShoot();
        else if (event === 'bounce') soundService.playBounce();
        else if (event === 'pop') soundService.playPop(value);
        else if (event === 'drop') soundService.playDrop(value);
        else if (event === 'rowAdd') soundService.playRowAdd();
        else if (event === 'place') soundService.playPlace();
        else if (event === 'pickup') soundService.playPickup();
        else if (event === 'gameover') soundService.playGameOver();
      },
      onStateChange: (snapshot) => {
        callbacksRef.current.onScoreChange?.(snapshot.score);
        callbacksRef.current.onStatusChange?.(snapshot.status);
        callbacksRef.current.onMetricsChange?.({
          level: snapshot.level,
          combo: snapshot.combo,
          popped: snapshot.bubblesPopped,
          missesLeft: snapshot.missesLeft,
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

      if (engine.status === 'playing') {
        const aimSpeed = 1.85;
        if (keysHeldRef.current.left) engine.adjustAim(-aimSpeed * Math.min(0.05, dt));
        if (keysHeldRef.current.right) engine.adjustAim(aimSpeed * Math.min(0.05, dt));
      }

      engine.update(dt);
      renderBubbleShooter(ctx, engine, { showTrajectory: showTrajectoryRef.current });
      rafRef.current = window.requestAnimationFrame(loop);
    };

    rafRef.current = window.requestAnimationFrame(loop);

    const handleKeyDown = (e) => {
      if (e.target && ['INPUT', 'TEXTAREA'].includes(e.target.tagName)) return;

      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        e.preventDefault();
        keysHeldRef.current.left = true;
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        e.preventDefault();
        keysHeldRef.current.right = true;
      } else if (e.code === 'Space' || e.key === ' ') {
        e.preventDefault();
        engine.shoot();
      } else if (e.code === 'KeyS' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        e.preventDefault();
        engine.swapBubbles();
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
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        keysHeldRef.current.left = false;
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        keysHeldRef.current.right = false;
      }
    };

    window.addEventListener('keydown', handleKeyDown, { capture: true });
    window.addEventListener('keyup', handleKeyUp, { capture: true });

    return () => {
      if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
      window.removeEventListener('resize', setupCanvasDpi);
      window.removeEventListener('keydown', handleKeyDown, { capture: true });
      window.removeEventListener('keyup', handleKeyUp, { capture: true });
      engineRef.current = null;
    };
  }, []);

  const handlePointerMove = useCallback(
    (e) => {
      const pt = getLogicalPoint(e.clientX, e.clientY);
      if (pt) {
        engineRef.current?.setAimFromPoint(pt.x, pt.y);
      }
    },
    [getLogicalPoint]
  );

  const handlePointerDown = useCallback(
    (e) => {
      e.preventDefault();
      const pt = getLogicalPoint(e.clientX, e.clientY);
      if (!pt || !engineRef.current) return;

      // Tapping the NEXT nest swaps current and next egg
      if (Math.hypot(pt.x - 96, pt.y - 612) <= 32) {
        engineRef.current.swapBubbles();
        return;
      }

      engineRef.current.setAimFromPoint(pt.x, pt.y);

      if (e.pointerType === 'mouse') {
        engineRef.current.shoot();
      } else {
        isPointerDownRef.current = true;
        e.currentTarget.setPointerCapture?.(e.pointerId);
      }
    },
    [getLogicalPoint]
  );

  const handlePointerUp = useCallback(
    (e) => {
      if (e.pointerType !== 'mouse' && isPointerDownRef.current) {
        isPointerDownRef.current = false;
        const pt = getLogicalPoint(e.clientX, e.clientY);
        if (pt) {
          engineRef.current?.setAimFromPoint(pt.x, pt.y);
        }
        engineRef.current?.shoot();
      }
    },
    [getLogicalPoint]
  );

  return (
    <div className="relative flex w-full flex-col items-center justify-center">
      <div
        className="relative w-full overflow-hidden rounded-2xl border border-indigo-500/25 bg-slate-950 shadow-2xl"
        style={{
          aspectRatio: `${CANVAS_WIDTH} / ${CANVAS_HEIGHT}`,
          maxWidth: isFullscreen
            ? `min(560px, calc(80vh * ${CANVAS_WIDTH} / ${CANVAS_HEIGHT}))`
            : `min(460px, calc(72vh * ${CANVAS_WIDTH} / ${CANVAS_HEIGHT}))`,
        }}
      >
        <canvas
          ref={canvasRef}
          className="game-canvas block h-full w-full cursor-crosshair"
          onPointerMove={handlePointerMove}
          onPointerDown={handlePointerDown}
          onPointerUp={handlePointerUp}
          onPointerCancel={() => {
            isPointerDownRef.current = false;
          }}
        />
      </div>
      <div className="mt-2.5 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-slate-400">
        <span>Aim: Mouse / Touch / A-D</span>
        <span>Shoot: Click / Release / Space</span>
        <span>Swap Egg: Tap Next / W</span>
        <span>Pause: P • Restart: R</span>
      </div>
    </div>
  );
}
