import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Zap } from 'lucide-react';
import { GManToiletEngine } from './engine.js';
import { renderGManToilet } from './renderer.js';
import { CANVAS_HEIGHT, CANVAS_WIDTH } from './entities.js';
import soundService from '../../services/sound';

/**
 * G-Man Toilet: Laser Rush React wrapper around the HTML5 Canvas arcade action engine.
 */
export default function GManToilet({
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
  const draggingRef = useRef(false);

  const [beamCharge, setBeamCharge] = useState(40);
  const [beamReady, setBeamReady] = useState(false);

  const callbacksRef = useRef({ onScoreChange, onStatusChange, onGameOver, onMetricsChange });
  useEffect(() => {
    callbacksRef.current = { onScoreChange, onStatusChange, onGameOver, onMetricsChange };
  }, [onScoreChange, onStatusChange, onGameOver, onMetricsChange]);

  const getLogicalPoint = useCallback((clientX, clientY) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    return {
      x: ((clientX - rect.left) / rect.width) * CANVAS_WIDTH,
      y: ((clientY - rect.top) / rect.height) * CANVAS_HEIGHT,
    };
  }, []);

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

    const engine = new GManToiletEngine({
      onSound: (event, a, b) => {
        if (event === 'shoot') soundService.playShoot();
        else if (event === 'pop') soundService.playPop(a);
        else if (event === 'drop') soundService.playDrop(a);
        else if (event === 'bounce') soundService.playBounce();
        else if (event === 'rowAdd') soundService.playRowAdd();
        else if (event === 'clear') soundService.playClear(a, b);
        else if (event === 'gameover') soundService.playGameOver();
      },
      onStateChange: (snapshot) => {
        setBeamCharge(snapshot.beamCharge);
        setBeamReady(snapshot.beamReady);
        callbacksRef.current.onScoreChange?.(snapshot.score);
        callbacksRef.current.onStatusChange?.(snapshot.status);
        callbacksRef.current.onMetricsChange?.({
          wave: snapshot.wave,
          defeated: snapshot.defeated,
          combo: snapshot.combo,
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
      renderGManToilet(ctx, engine);
      rafRef.current = window.requestAnimationFrame(loop);
    };

    rafRef.current = window.requestAnimationFrame(loop);

    const handleKeyDown = (e) => {
      if (e.target && ['INPUT', 'TEXTAREA'].includes(e.target.tagName)) return;

      if (e.code === 'ArrowUp' || e.code === 'KeyW') {
        e.preventDefault();
        engine.setKey('up', true);
      } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        e.preventDefault();
        engine.setKey('down', true);
      } else if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        e.preventDefault();
        engine.setKey('left', true);
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        e.preventDefault();
        engine.setKey('right', true);
      } else if (e.code === 'Space' || e.key === ' ' || e.code === 'KeyE') {
        e.preventDefault();
        if (!e.repeat) engine.triggerHyperBeam();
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
      if (e.code === 'ArrowUp' || e.code === 'KeyW') engine.setKey('up', false);
      else if (e.code === 'ArrowDown' || e.code === 'KeyS') engine.setKey('down', false);
      else if (e.code === 'ArrowLeft' || e.code === 'KeyA') engine.setKey('left', false);
      else if (e.code === 'ArrowRight' || e.code === 'KeyD') engine.setKey('right', false);
    };

    const handleBlur = () => {
      engine.setKey('up', false);
      engine.setKey('down', false);
      engine.setKey('left', false);
      engine.setKey('right', false);
      engine.setPointerTarget(null, null);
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

  const handlePointerDown = useCallback(
    (e) => {
      e.preventDefault();
      draggingRef.current = true;
      e.currentTarget.setPointerCapture?.(e.pointerId);
      const pt = getLogicalPoint(e.clientX, e.clientY);
      if (pt) engineRef.current?.setPointerTarget(pt.x, pt.y);
    },
    [getLogicalPoint]
  );

  const handlePointerMove = useCallback(
    (e) => {
      if (!draggingRef.current) return;
      e.preventDefault();
      const pt = getLogicalPoint(e.clientX, e.clientY);
      if (pt) engineRef.current?.setPointerTarget(pt.x, pt.y);
    },
    [getLogicalPoint]
  );

  const handlePointerUp = useCallback(() => {
    draggingRef.current = false;
    engineRef.current?.setPointerTarget(null, null);
  }, []);

  return (
    <div className="relative flex w-full flex-col items-center justify-center">
      <div
        className="relative w-full overflow-hidden rounded-2xl border border-amber-400/35 bg-slate-950 shadow-2xl"
        style={{
          aspectRatio: `${CANVAS_WIDTH} / ${CANVAS_HEIGHT}`,
          maxWidth: isFullscreen
            ? `min(820px, calc(74vh * ${CANVAS_WIDTH} / ${CANVAS_HEIGHT}))`
            : `min(680px, calc(66vh * ${CANVAS_WIDTH} / ${CANVAS_HEIGHT}))`,
        }}
      >
        <canvas
          ref={canvasRef}
          className="game-canvas block h-full w-full cursor-move"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
        />
      </div>

      {/* Interactive Hyper-Beam Ultimate Button */}
      <div className="mt-3 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          disabled={!beamReady}
          onClick={() => engineRef.current?.triggerHyperBeam()}
          className={`inline-flex items-center gap-2 rounded-2xl border px-5 py-2.5 text-sm font-extrabold transition-all ${
            beamReady
              ? 'animate-pulse border-amber-300 bg-gradient-to-r from-amber-400 via-yellow-300 to-orange-400 text-slate-950 shadow-glow hover:scale-105 active:scale-95'
              : 'cursor-not-allowed border-slate-800 bg-arcade-900/70 text-slate-400'
          }`}
        >
          <Zap className={`h-4 w-4 ${beamReady ? 'fill-slate-950 text-slate-950' : 'text-amber-400/60'}`} />
          <span>{beamReady ? 'FIRE G-MAN HYPER BEAM! (SPACE)' : `Hyper Beam Charging: ${beamCharge}%`}</span>
        </button>
      </div>

      <div className="mt-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-slate-400">
        <span>Fly: Arrow Keys / WASD / Drag on Screen</span>
        <span>Eye Lasers: Auto-Fire • Ultimate: Space / E</span>
        <span>Pause: P • Restart: R</span>
      </div>
    </div>
  );
}
