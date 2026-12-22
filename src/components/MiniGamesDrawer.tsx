import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Cloud,
  Droplets,
  Heart,
  Play,
  Sparkles,
  Star,
  Trophy,
  Utensils,
  Zap,
} from 'lucide-react';
import { MINI_GAMES, STAGE_REWARD_MULTIPLIER } from '../core/catalog';
import { HD_STAGE_IMAGES } from '../core/hdAssets';
import { getT } from '../core/i18n';
import { soundEngine } from '../core/soundEngine';
import { getCutoutSpriteUrl, useCutoutSprite } from '../core/spriteCutout';
import type { Language, MiniGameId, SproxiState, StageId } from '../core/types';
import { DrawerShell } from './DrawerShell';

interface MiniGamesDrawerProps {
  state: SproxiState;
  onFinishGame: (gameId: MiniGameId, score: number, energyCost: number, coins: number, xp: number) => void;
  onClose: () => void;
}

const GAME_DURATION = 30;

function getGameSpriteSrc(stage: StageId): string {
  return HD_STAGE_IMAGES[stage === 'egg' ? 'baby' : stage];
}

function useCanvasCutoutImage(src: string): React.RefObject<HTMLImageElement | null> {
  const imgRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    let active = true;
    getCutoutSpriteUrl(src).then((url) => {
      if (!active) return;
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        if (active) imgRef.current = img;
      };
      img.src = url;
    });
    return () => {
      active = false;
    };
  }, [src]);

  return imgRef;
}

interface FloatingPopup {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  color: string;
  life: number;
  maxLife: number;
}

// ---- 1. DEWDROP CATCH (30s Sunlit Meadow Canvas Game with HD Kalček) ----
const DewdropCatchGame: React.FC<{
  stage: StageId;
  onDone: (score: number) => void;
  onScoreChange: (s: number) => void;
  onTimeChange: (t: number) => void;
}> = ({ stage, onDone, onScoreChange, onTimeChange }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const doneRef = useRef(onDone);
  doneRef.current = onDone;
  const spriteImgRef = useCanvasCutoutImage(getGameSpriteSrc(stage));

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;
    const W = 380;
    const H = 370;
    canvas.width = W;
    canvas.height = H;

    let basketX = W / 2;
    let prevBasketX = W / 2;
    let targetX = W / 2;
    let score = 0;
    let combo = 0;
    let elapsed = 0;
    let spawnTimer = 0;
    let shakeTime = 0;
    let bounceTime = 0;
    let lastTime = performance.now();
    let raf = 0;
    let finished = false;
    const keys: Record<string, boolean> = {};

    interface Drop {
      x: number;
      y: number;
      vy: number;
      kind: 'dew' | 'gold' | 'mud';
      r: number;
      wobble: number;
    }
    const drops: Drop[] = [];
    const particles: Particle[] = [];
    const popups: FloatingPopup[] = [];

    const spawnBurst = (x: number, y: number, color: string, count = 10) => {
      for (let i = 0; i < count; i++) {
        const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
        const spd = 55 + Math.random() * 105;
        particles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 35,
          r: 2.5 + Math.random() * 3,
          color,
          life: 0.45 + Math.random() * 0.25,
          maxLife: 0.7,
        });
      }
    };

    const setPointer = (clientX: number) => {
      const rect = canvas.getBoundingClientRect();
      targetX = ((clientX - rect.left) / rect.width) * W;
    };

    const onPointerMove = (e: PointerEvent) => setPointer(e.clientX);
    const onPointerDown = (e: PointerEvent) => setPointer(e.clientX);
    const onKeyDown = (e: KeyboardEvent) => {
      keys[e.code] = true;
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keys[e.code] = false;
    };

    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      elapsed += dt;
      if (shakeTime > 0) shakeTime = Math.max(0, shakeTime - dt);
      if (bounceTime > 0) bounceTime = Math.max(0, bounceTime - dt);

      const left = Math.max(0, Math.ceil(GAME_DURATION - elapsed));
      onTimeChange(left);

      if (elapsed >= GAME_DURATION && !finished) {
        finished = true;
        doneRef.current(score);
        return;
      }

      if (keys.ArrowLeft || keys.KeyA) targetX -= 340 * dt;
      if (keys.ArrowRight || keys.KeyD) targetX += 340 * dt;
      targetX = Math.max(44, Math.min(W - 44, targetX));
      prevBasketX = basketX;
      basketX += (targetX - basketX) * Math.min(1, dt * 16);
      const vx = (basketX - prevBasketX) / Math.max(0.001, dt);

      spawnTimer -= dt;
      if (spawnTimer <= 0) {
        const roll = Math.random();
        const kind: Drop['kind'] = roll < 0.17 ? 'gold' : roll < 0.36 ? 'mud' : 'dew';
        drops.push({
          x: 32 + Math.random() * (W - 64),
          y: -18,
          vy: 140 + Math.random() * 90 + elapsed * 2.4,
          kind,
          r: kind === 'gold' ? 14 : 12,
          wobble: Math.random() * Math.PI * 2,
        });
        spawnTimer = Math.max(0.28, 0.56 - elapsed * 0.006);
      }

      ctx.save();
      if (shakeTime > 0) {
        const mag = shakeTime * 18;
        ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
      }

      // Warm sunlit garden sky
      const sky = ctx.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, '#D7EFF4');
      sky.addColorStop(0.65, '#F4F3E5');
      sky.addColorStop(1, '#DCE8C6');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, H);

      // Soft warm sun glow in top right
      const sunGrad = ctx.createRadialGradient(W - 55, 48, 8, W - 55, 48, 85);
      sunGrad.addColorStop(0, 'rgba(255, 232, 158, 0.85)');
      sunGrad.addColorStop(1, 'rgba(255, 232, 158, 0)');
      ctx.fillStyle = sunGrad;
      ctx.fillRect(W - 150, 0, 150, 150);

      // Soft rolling meadow hills
      ctx.fillStyle = '#C9DEA8';
      ctx.beginPath();
      ctx.moveTo(0, H - 52);
      ctx.quadraticCurveTo(W * 0.3, H - 88, W * 0.62, H - 56);
      ctx.quadraticCurveTo(W * 0.84, H - 36, W, H - 62);
      ctx.lineTo(W, H);
      ctx.lineTo(0, H);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#AED083';
      ctx.beginPath();
      ctx.moveTo(0, H - 28);
      ctx.quadraticCurveTo(W * 0.48, H - 46, W, H - 24);
      ctx.lineTo(W, H);
      ctx.lineTo(0, H);
      ctx.closePath();
      ctx.fill();

      // Update & draw drops
      for (let i = drops.length - 1; i >= 0; i--) {
        const d = drops[i];
        d.y += d.vy * dt;
        d.wobble += dt * 4;
        const drawX = d.x + Math.sin(d.wobble) * 2.2;

        // Basket catch zone (aligned with Kalček's leaf basket)
        if (d.y > H - 96 && d.y < H - 42 && Math.abs(drawX - basketX) < 46) {
          if (d.kind === 'dew') {
            combo += 1;
            const mult = combo >= 8 ? 3 : combo >= 4 ? 2 : 1;
            const pts = 10 * mult;
            score += pts;
            bounceTime = 0.2;
            soundEngine.play(mult > 1 ? 'combo' : 'bubblePop');
            spawnBurst(drawX, d.y, '#64C7E5', 9);
            popups.push({
              x: drawX,
              y: d.y - 10,
              text: mult > 1 ? `+${pts} ×${mult}` : `+${pts}`,
              color: '#2B7D9A',
              life: 0.75,
              maxLife: 0.75,
            });
          } else if (d.kind === 'gold') {
            combo += 1;
            const mult = combo >= 8 ? 3 : combo >= 4 ? 2 : 1;
            const pts = 25 * mult;
            score += pts;
            bounceTime = 0.26;
            soundEngine.play('star');
            spawnBurst(drawX, d.y, '#F4B942', 14);
            popups.push({
              x: drawX,
              y: d.y - 12,
              text: `+${pts} ★`,
              color: '#B8780E',
              life: 0.9,
              maxLife: 0.9,
            });
          } else {
            combo = 0;
            score = Math.max(0, score - 12);
            shakeTime = 0.25;
            soundEngine.play('miss');
            spawnBurst(drawX, d.y, '#8D6E5D', 10);
            popups.push({
              x: drawX,
              y: d.y - 10,
              text: '-12',
              color: '#A94438',
              life: 0.75,
              maxLife: 0.75,
            });
          }
          onScoreChange(score);
          drops.splice(i, 1);
          continue;
        }

        if (d.y > H + 20) {
          if (d.kind === 'gold') combo = 0;
          drops.splice(i, 1);
          continue;
        }

        ctx.save();
        ctx.translate(drawX, d.y);
        if (d.kind === 'gold') {
          ctx.shadowColor = 'rgba(244, 185, 66, 0.65)';
          ctx.shadowBlur = 12;
        }
        ctx.fillStyle = d.kind === 'gold' ? '#F4B942' : d.kind === 'mud' ? '#7D6354' : '#52B7D8';
        ctx.beginPath();
        ctx.moveTo(0, -d.r * 1.35);
        ctx.quadraticCurveTo(d.r * 1.05, 0, 0, d.r);
        ctx.quadraticCurveTo(-d.r * 1.05, 0, 0, -d.r * 1.35);
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.fillStyle = d.kind === 'mud' ? 'rgba(255,255,255,0.2)' : 'rgba(255,255,255,0.65)';
        ctx.beginPath();
        ctx.arc(-d.r * 0.26, 0, d.r * 0.26, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Draw HD Kalček + woven leaf basket
      ctx.save();
      const bounceOffset = bounceTime > 0 ? Math.sin((bounceTime / 0.26) * Math.PI) * 9 : 0;
      const tilt = Math.max(-0.18, Math.min(0.18, vx * 0.0005));
      ctx.translate(basketX, H - 56 - bounceOffset);

      // Soft ground shadow
      ctx.fillStyle = 'rgba(58, 45, 36, 0.16)';
      ctx.beginPath();
      ctx.ellipse(0, 40 + bounceOffset * 0.6, 36, 8, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.rotate(tilt);
      const sprite = spriteImgRef.current;
      if (sprite) {
        ctx.drawImage(sprite, -46, -54, 92, 92);
      } else {
        ctx.fillStyle = '#F6D6B8';
        ctx.beginPath();
        ctx.arc(0, -10, 22, 0, Math.PI * 2);
        ctx.fill();
      }

      // Woven leaf basket held in front
      ctx.fillStyle = '#5C8D3E';
      ctx.beginPath();
      ctx.roundRect(-40, 2, 80, 24, [7, 7, 18, 18]);
      ctx.fill();
      ctx.fillStyle = '#8BC34A';
      ctx.beginPath();
      ctx.roundRect(-36, 2, 72, 8, 4);
      ctx.fill();
      // Woven stripe accent
      ctx.strokeStyle = 'rgba(255, 253, 248, 0.35)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-24, 15);
      ctx.lineTo(24, 15);
      ctx.stroke();
      ctx.restore();

      // Update & draw particles
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life -= dt;
        if (p.life <= 0) {
          particles.splice(i, 1);
          continue;
        }
        p.vy += 260 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Floating score popups
      ctx.font = 'bold 14px system-ui, sans-serif';
      ctx.textAlign = 'center';
      for (let i = popups.length - 1; i >= 0; i--) {
        const pop = popups[i];
        pop.life -= dt;
        if (pop.life <= 0) {
          popups.splice(i, 1);
          continue;
        }
        pop.y -= 42 * dt;
        ctx.globalAlpha = Math.min(1, (pop.life / pop.maxLife) * 1.4);
        ctx.fillStyle = '#FFFDF8';
        ctx.fillText(pop.text, pop.x + 1, pop.y + 1);
        ctx.fillStyle = pop.color;
        ctx.fillText(pop.text, pop.x, pop.y);
      }
      ctx.globalAlpha = 1;

      // Live combo pill inside canvas when streak >= 4
      if (combo >= 4) {
        const mult = combo >= 8 ? 3 : 2;
        ctx.fillStyle = 'rgba(255, 246, 214, 0.94)';
        ctx.beginPath();
        ctx.roundRect(12, 12, 86, 26, 13);
        ctx.fill();
        ctx.fillStyle = '#9C6610';
        ctx.font = 'bold 12px system-ui, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(`★ ×${mult} (${combo})`, 22, 29);
      }

      ctx.restore();
      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [onScoreChange, onTimeChange, spriteImgRef]);

  return (
    <canvas
      ref={canvasRef}
      className="mx-auto block w-full max-w-[380px] touch-none rounded-2xl border border-[#3A2D24]/12 bg-[#EAF4F0] shadow-inner"
    />
  );
};

// ---- 2. CLOUD HOP (30s Storybook Sky Jumper with HD Kalček) ----
const CloudHopGame: React.FC<{
  stage: StageId;
  onDone: (score: number) => void;
  onScoreChange: (s: number) => void;
  onTimeChange: (t: number) => void;
}> = ({ stage, onDone, onScoreChange, onTimeChange }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const doneRef = useRef(onDone);
  doneRef.current = onDone;
  const spriteImgRef = useCanvasCutoutImage(getGameSpriteSrc(stage));

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;
    const W = 380;
    const H = 370;
    canvas.width = W;
    canvas.height = H;

    let playerY = 215;
    let playerVy = 0;
    let score = 0;
    let elapsed = 0;
    let lastTime = performance.now();
    let raf = 0;
    let finished = false;
    let jumpsLeft = 2;
    let hillOffset = 0;

    const clouds = [
      { x: 35, y: 270, w: 128 },
      { x: 205, y: 235, w: 118 },
      { x: 365, y: 262, w: 120 },
    ];
    const orbs = [
      { x: 255, y: 170, taken: false, rare: false },
      { x: 405, y: 190, taken: false, rare: true },
    ];
    const particles: Particle[] = [];
    const popups: FloatingPopup[] = [];

    const spawnPuffs = (x: number, y: number, color: string, count = 8) => {
      for (let i = 0; i < count; i++) {
        particles.push({
          x: x + (Math.random() - 0.5) * 24,
          y: y + (Math.random() - 0.5) * 8,
          vx: (Math.random() - 0.5) * 90 - 20,
          vy: 20 + Math.random() * 55,
          r: 3 + Math.random() * 4,
          color,
          life: 0.4 + Math.random() * 0.25,
          maxLife: 0.65,
        });
      }
    };

    const jump = () => {
      if (jumpsLeft > 0) {
        playerVy = jumpsLeft === 2 ? -405 : -365;
        jumpsLeft -= 1;
        soundEngine.play('jump');
        spawnPuffs(96, playerY + 26, '#FFFFFF', 7);
      }
    };

    const onPointerDown = () => jump();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'ArrowUp') {
        e.preventDefault();
        jump();
      }
    };

    canvas.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      elapsed += dt;
      onTimeChange(Math.max(0, Math.ceil(GAME_DURATION - elapsed)));

      if (elapsed >= GAME_DURATION && !finished) {
        finished = true;
        doneRef.current(score);
        return;
      }

      const speed = 118 + elapsed * 2.3;
      hillOffset = (hillOffset + speed * 0.25 * dt) % W;

      // Physics
      const prevY = playerY;
      playerVy += 920 * dt;
      playerY += playerVy * dt;

      // Move clouds & land smoothly on top
      for (const c of clouds) {
        c.x -= speed * dt;
        if (c.x + c.w < -24) {
          c.x = W + 30 + Math.random() * 55;
          c.y = 215 + Math.random() * 82;
          c.w = 104 + Math.random() * 34;
        }
        if (
          playerVy >= 0 &&
          prevY <= c.y - 22 &&
          playerY >= c.y - 26 &&
          96 > c.x - 14 &&
          96 < c.x + c.w + 14
        ) {
          playerY = c.y - 26;
          playerVy = 0;
          jumpsLeft = 2;
        }
      }

      // Soft bouncy safety breeze at the bottom
      if (playerY > H - 34) {
        playerY = H - 34;
        playerVy = -350;
        jumpsLeft = 1;
        spawnPuffs(96, H - 14, '#EAF5E4', 6);
      }

      // Sunbeam & rare Star orbs
      for (const o of orbs) {
        o.x -= speed * dt;
        if (o.x < -24) {
          o.x = W + 45 + Math.random() * 95;
          o.y = 100 + Math.random() * 140;
          o.taken = false;
          o.rare = Math.random() < 0.28;
        }
        if (!o.taken && Math.hypot(96 - o.x, playerY - o.y) < 38) {
          o.taken = true;
          const pts = o.rare ? 35 : 15;
          score += pts;
          soundEngine.play(o.rare ? 'star' : 'coin');
          spawnPuffs(o.x, o.y, o.rare ? '#FF9F68' : '#FFD166', 11);
          popups.push({
            x: o.x,
            y: o.y - 10,
            text: o.rare ? `+${pts} ★` : `+${pts}`,
            color: o.rare ? '#B8531A' : '#A9700F',
            life: 0.85,
            maxLife: 0.85,
          });
          onScoreChange(score);
        }
      }

      // Warm golden storybook sky
      const sky = ctx.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, '#C7E7F5');
      sky.addColorStop(0.6, '#F4F1DF');
      sky.addColorStop(1, '#FCE7C5');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, H);

      // Soft sun
      const sunGrad = ctx.createRadialGradient(W - 65, 58, 10, W - 65, 58, 70);
      sunGrad.addColorStop(0, '#FFF5C2');
      sunGrad.addColorStop(0.45, 'rgba(255, 224, 138, 0.55)');
      sunGrad.addColorStop(1, 'rgba(255, 224, 138, 0)');
      ctx.fillStyle = sunGrad;
      ctx.fillRect(W - 140, 0, 140, 140);

      // Parallax pastel distant hills
      ctx.fillStyle = 'rgba(176, 206, 152, 0.55)';
      for (let rep = -1; rep <= 1; rep++) {
        const bx = rep * W - hillOffset;
        ctx.beginPath();
        ctx.moveTo(bx, H);
        ctx.quadraticCurveTo(bx + W * 0.25, H - 72, bx + W * 0.5, H - 36);
        ctx.quadraticCurveTo(bx + W * 0.78, H - 6, bx + W, H - 48);
        ctx.lineTo(bx + W, H);
        ctx.closePath();
        ctx.fill();
      }

      // Draw fluffy clouds
      for (const c of clouds) {
        ctx.save();
        ctx.fillStyle = 'rgba(222, 205, 184, 0.45)';
        ctx.beginPath();
        ctx.roundRect(c.x + 2, c.y + 5, c.w, 24, 12);
        ctx.fill();

        ctx.fillStyle = '#FFFDF9';
        ctx.beginPath();
        ctx.roundRect(c.x, c.y, c.w, 24, 12);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(c.x + c.w * 0.28, c.y + 3, 18, 0, Math.PI * 2);
        ctx.arc(c.x + c.w * 0.62, c.y, 23, 0, Math.PI * 2);
        ctx.arc(c.x + c.w * 0.84, c.y + 6, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Draw orbs
      for (const o of orbs) {
        if (o.taken) continue;
        const bob = Math.sin(elapsed * 5 + o.x * 0.05) * 4;
        ctx.save();
        ctx.translate(o.x, o.y + bob);
        ctx.shadowColor = o.rare ? 'rgba(255, 142, 92, 0.7)' : 'rgba(255, 209, 102, 0.75)';
        ctx.shadowBlur = 12;
        ctx.fillStyle = o.rare ? '#FF9A62' : '#FFD166';
        ctx.beginPath();
        ctx.arc(0, 0, o.rare ? 14 : 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#FFFDF5';
        ctx.beginPath();
        ctx.arc(-3.5, -3.5, 4, 0, Math.PI * 2);
        ctx.fill();
        if (o.rare) {
          ctx.fillStyle = '#FFFDF5';
          ctx.font = 'bold 12px system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('★', 0, 4.5);
        }
        ctx.restore();
      }

      // Update & draw particles
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life -= dt;
        if (p.life <= 0) {
          particles.splice(i, 1);
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Draw HD Kalček hopping joyfully
      ctx.save();
      ctx.translate(96, playerY);
      const airTilt = Math.max(-0.22, Math.min(0.22, playerVy * 0.00055));
      ctx.rotate(airTilt);
      const sprite = spriteImgRef.current;
      if (sprite) {
        ctx.drawImage(sprite, -38, -42, 76, 76);
      } else {
        ctx.fillStyle = '#F6D6B8';
        ctx.beginPath();
        ctx.arc(0, 0, 18, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Floating score popups
      ctx.font = 'bold 14px system-ui, sans-serif';
      ctx.textAlign = 'center';
      for (let i = popups.length - 1; i >= 0; i--) {
        const pop = popups[i];
        pop.life -= dt;
        if (pop.life <= 0) {
          popups.splice(i, 1);
          continue;
        }
        pop.y -= 40 * dt;
        ctx.globalAlpha = Math.min(1, (pop.life / pop.maxLife) * 1.4);
        ctx.fillStyle = '#FFFDF8';
        ctx.fillText(pop.text, pop.x + 1, pop.y + 1);
        ctx.fillStyle = pop.color;
        ctx.fillText(pop.text, pop.x, pop.y);
      }
      ctx.globalAlpha = 1;

      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      canvas.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [onScoreChange, onTimeChange, spriteImgRef]);

  return (
    <canvas
      ref={canvasRef}
      className="mx-auto block w-full max-w-[380px] touch-none rounded-2xl border border-[#3A2D24]/12 bg-[#EAF4F0] shadow-inner"
    />
  );
};

// ---- 3. HEART RHYTHM (30s Cozy Beat Tapper with Real HD Kalček) ----
const HeartRhythmGame: React.FC<{
  stage: StageId;
  lang: Language;
  onDone: (score: number) => void;
  onScoreChange: (s: number) => void;
  onTimeChange: (t: number) => void;
}> = ({ stage, lang, onDone, onScoreChange, onTimeChange }) => {
  const { displayUrl } = useCutoutSprite(getGameSpriteSrc(stage));
  const [ringScale, setRingScale] = useState(2.0);
  const [feedback, setFeedback] = useState<{ text: string; tone: 'great' | 'good' | 'miss' } | null>(
    null,
  );
  const [combo, setCombo] = useState(0);
  const [pulseBump, setPulseBump] = useState(false);
  const [notes, setNotes] = useState<{ id: number; glyph: string; x: number }[]>([]);
  const scoreRef = useRef(0);
  const comboRef = useRef(0);
  const ringRef = useRef(2.0);
  const hitThisCycleRef = useRef(false);
  const doneRef = useRef(onDone);
  doneRef.current = onDone;

  const spawnNote = useCallback((glyph: string) => {
    const id = Date.now() + Math.random();
    const x = -48 + Math.random() * 96;
    setNotes((prev) => [...prev.slice(-4), { id, glyph, x }]);
    window.setTimeout(() => {
      setNotes((prev) => prev.filter((n) => n.id !== id));
    }, 800);
  }, []);

  const tapBeat = useCallback(() => {
    if (hitThisCycleRef.current) return;
    const dist = Math.abs(ringRef.current - 1.0);
    if (dist <= 0.17) {
      hitThisCycleRef.current = true;
      comboRef.current += 1;
      const mult = comboRef.current >= 8 ? 3 : comboRef.current >= 4 ? 2 : 1;
      const pts = 20 * mult;
      scoreRef.current += pts;
      setCombo(comboRef.current);
      setPulseBump(true);
      window.setTimeout(() => setPulseBump(false), 180);
      spawnNote(mult > 1 ? '★' : '♫');
      setFeedback({
        text: lang === 'sl' ? `Popolno! +${pts}` : `Perfect! +${pts}`,
        tone: 'great',
      });
      soundEngine.play(mult > 1 ? 'star' : 'combo');
      onScoreChange(scoreRef.current);
    } else if (dist <= 0.35) {
      hitThisCycleRef.current = true;
      comboRef.current += 1;
      const mult = comboRef.current >= 8 ? 3 : comboRef.current >= 4 ? 2 : 1;
      const pts = 10 * mult;
      scoreRef.current += pts;
      setCombo(comboRef.current);
      setPulseBump(true);
      window.setTimeout(() => setPulseBump(false), 160);
      spawnNote('♪');
      setFeedback({
        text: lang === 'sl' ? `Super! +${pts}` : `Good! +${pts}`,
        tone: 'good',
      });
      soundEngine.play('tap');
      onScoreChange(scoreRef.current);
    } else {
      comboRef.current = 0;
      setCombo(0);
      setFeedback({
        text: lang === 'sl' ? 'Počakaj zlati krog...' : 'Wait for the golden ring...',
        tone: 'miss',
      });
      soundEngine.play('miss');
    }
  }, [lang, onScoreChange, spawnNote]);

  useEffect(() => {
    let elapsed = 0;
    let last = performance.now();
    let raf = 0;
    let finished = false;

    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault();
        tapBeat();
      }
    };
    window.addEventListener('keydown', onKey);

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      elapsed += dt;
      onTimeChange(Math.max(0, Math.ceil(GAME_DURATION - elapsed)));

      if (elapsed >= GAME_DURATION && !finished) {
        finished = true;
        doneRef.current(scoreRef.current);
        return;
      }

      ringRef.current -= dt * 0.92;
      if (ringRef.current < 0.65) {
        if (!hitThisCycleRef.current) {
          comboRef.current = 0;
          setCombo(0);
        }
        ringRef.current = 2.15;
        hitThisCycleRef.current = false;
      }
      setRingScale(ringRef.current);
      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onKey);
    };
  }, [tapBeat, onTimeChange]);

  const inSweetSpot = Math.abs(ringScale - 1.0) <= 0.18;

  return (
    <div className="flex flex-col items-center py-3">
      <button
        type="button"
        onPointerDown={tapBeat}
        className="relative flex h-64 w-64 items-center justify-center overflow-hidden rounded-full border-2 border-[#E6A92E]/30 bg-[radial-gradient(circle_at_center,#FFF9E8_0%,#F1F6E8_70%,#E3EEDB_100%)] shadow-inner focus-visible:outline-2 focus-visible:outline-[#6B9B42]"
      >
        {/* Real HD Kalček in center */}
        <img
          src={displayUrl}
          alt="Kalček"
          referrerPolicy="no-referrer"
          className={`pointer-events-none h-48 w-48 object-contain transition-transform duration-150 ${
            pulseBump ? 'scale-110 -translate-y-1' : 'scale-100'
          }`}
        />

        {/* Target sweet-spot ring centered over Kalček's heart */}
        <div
          className={`pointer-events-none absolute top-[58%] left-1/2 h-24 w-24 -translate-x-1/2 -translate-y-1/2 rounded-full border-4 transition-colors ${
            inSweetSpot ? 'border-[#6B9B42] bg-[#6B9B42]/12' : 'border-[#6B9B42]/40'
          }`}
        />

        {/* Converging golden ring */}
        <div
          className="pointer-events-none absolute top-[58%] left-1/2 h-24 w-24 -translate-x-1/2 -translate-y-1/2 rounded-full border-[4px] border-[#E6A92E] shadow-[0_0_16px_rgba(230,169,46,0.45)]"
          style={{
            transform: `translate(-50%, -50%) scale(${ringScale})`,
            opacity: Math.min(1, Math.max(0.22, 2.2 - ringScale)),
          }}
        />

        {/* Floating musical notes on hits */}
        {notes.map((n) => (
          <span
            key={n.id}
            className="animate-pop-in pointer-events-none absolute top-10 text-xl font-bold text-[#D99116]"
            style={{ left: `calc(50% + ${n.x}px)` }}
          >
            {n.glyph}
          </span>
        ))}
      </button>

      <div className="mt-4 flex min-h-[28px] items-center gap-2.5 text-sm font-bold">
        {feedback && (
          <span
            className={
              feedback.tone === 'great'
                ? 'text-[#4F7B35]'
                : feedback.tone === 'good'
                  ? 'text-[#B57B14]'
                  : 'text-[#A94438]'
            }
          >
            {feedback.text}
          </span>
        )}
        {combo >= 2 && (
          <span className="font-mono-num rounded-lg bg-[#FFF4D1] px-2 py-0.5 text-xs font-bold text-[#9C6610]">
            {lang === 'sl' ? 'Niz' : 'Combo'} ×{combo}
          </span>
        )}
      </div>
    </div>
  );
};

// ---- 4. SMOOTHIE BAR (30s Cozy Kitchen Mixer with HD Kalček & Layered Cup) ----
const INGREDIENTS = [
  { id: 'berry', emoji: '🍓', labelSl: 'Jagoda', labelEn: 'Berry', color: '#E05A7A' },
  { id: 'mint', emoji: '🌿', labelSl: 'Meta', labelEn: 'Mint', color: '#5EB6A5' },
  { id: 'honey', emoji: '🍯', labelSl: 'Med', labelEn: 'Honey', color: '#F0AE43' },
  { id: 'mango', emoji: '🥭', labelSl: 'Mango', labelEn: 'Mango', color: '#F59338' },
  { id: 'cocoa', emoji: '🍫', labelSl: 'Kakav', labelEn: 'Cocoa', color: '#8A5647' },
  { id: 'leaf', emoji: '🌱', labelSl: 'Kalček', labelEn: 'Sprout', color: '#79B647' },
];

function randomRecipe(): string[] {
  const picked: string[] = [];
  for (let i = 0; i < 3; i++) {
    const idx = Math.floor(Math.random() * INGREDIENTS.length);
    picked.push(INGREDIENTS[idx].id);
  }
  return picked;
}

const SmoothieBarGame: React.FC<{
  stage: StageId;
  lang: Language;
  onDone: (score: number) => void;
  onScoreChange: (s: number) => void;
  onTimeChange: (t: number) => void;
}> = ({ stage, lang, onDone, onScoreChange, onTimeChange }) => {
  const { displayUrl } = useCutoutSprite(getGameSpriteSrc(stage));
  const [recipe, setRecipe] = useState<string[]>(() => randomRecipe());
  const [picked, setPicked] = useState<string[]>([]);
  const [streak, setStreak] = useState(0);
  const [celebrating, setCelebrating] = useState(false);
  const [shakeWrong, setShakeWrong] = useState(false);
  const scoreRef = useRef(0);
  const streakRef = useRef(0);
  const doneRef = useRef(onDone);
  doneRef.current = onDone;

  useEffect(() => {
    const start = Date.now();
    const id = window.setInterval(() => {
      const left = Math.max(0, GAME_DURATION - Math.floor((Date.now() - start) / 1000));
      onTimeChange(left);
      if (left <= 0) {
        window.clearInterval(id);
        doneRef.current(scoreRef.current);
      }
    }, 250);
    return () => window.clearInterval(id);
  }, [onTimeChange]);

  const choose = (ingId: string) => {
    const expected = recipe[picked.length];
    if (ingId === expected) {
      const next = [...picked, ingId];
      soundEngine.play('tap');
      if (next.length === recipe.length) {
        streakRef.current += 1;
        setStreak(streakRef.current);
        const bonus = Math.min(20, (streakRef.current - 1) * 5);
        scoreRef.current += 25 + bonus;
        onScoreChange(scoreRef.current);
        soundEngine.play(streakRef.current >= 3 ? 'star' : 'happy');
        setPicked(next);
        setCelebrating(true);
        window.setTimeout(() => {
          setCelebrating(false);
          setRecipe(randomRecipe());
          setPicked([]);
        }, 280);
      } else {
        setPicked(next);
      }
    } else {
      streakRef.current = 0;
      setStreak(0);
      soundEngine.play('miss');
      setShakeWrong(true);
      window.setTimeout(() => setShakeWrong(false), 260);
      setPicked([]);
    }
  };

  return (
    <div className="space-y-4 py-1">
      {/* Kalček + Live Layered Smoothie Cup + Order Ticket */}
      <div
        className={`flex flex-col items-center gap-3 rounded-2xl border border-[#3A2D24]/12 bg-gradient-to-b from-[#FFFDF7] to-[#F7F1E4] p-4 sm:flex-row sm:justify-between ${
          shakeWrong ? 'ring-2 ring-[#D95D5D]/50' : ''
        }`}
      >
        {/* Kalček peeking beside the live glass */}
        <div className="flex items-end gap-3">
          <img
            src={displayUrl}
            alt="Kalček"
            referrerPolicy="no-referrer"
            className={`h-24 w-24 object-contain transition-transform duration-200 ${
              celebrating ? 'scale-110 -translate-y-1.5' : ''
            }`}
          />

          {/* Layered cottage smoothie glass */}
          <div className="relative flex flex-col items-center">
            {/* Straw */}
            <div className="h-4 w-1.5 translate-x-2 rotate-12 rounded-t-full bg-[#6B9B42]" />
            <div className="relative flex h-20 w-14 flex-col-reverse overflow-hidden rounded-b-2xl rounded-t-md border-2 border-[#3A2D24]/25 bg-white/85 shadow-inner">
              {picked.map((id, idx) => {
                const ing = INGREDIENTS.find((x) => x.id === id)!;
                return (
                  <div
                    key={`${id}_${idx}`}
                    className="w-full transition-all duration-200"
                    style={{ height: '33.4%', backgroundColor: ing.color }}
                  />
                );
              })}
              {celebrating && (
                <Sparkles className="animate-pop-in absolute top-1/2 left-1/2 h-6 w-6 -translate-x-1/2 -translate-y-1/2 text-white drop-shadow" />
              )}
            </div>
          </div>
        </div>

        {/* Order Recipe */}
        <div className="flex flex-col items-center sm:items-end">
          <div className="flex items-center gap-2">
            <p className="text-xs font-semibold text-[#736255]">
              {lang === 'sl' ? 'Naročilo za smoothie:' : 'Smoothie order:'}
            </p>
            {streak >= 2 && (
              <span className="font-mono-num rounded-lg bg-[#FFF3CD] px-2 py-0.5 text-[11px] font-bold text-[#9C6610]">
                🔥 {streak}
              </span>
            )}
          </div>
          <div className="mt-2.5 flex items-center gap-2">
            {recipe.map((id, idx) => {
              const ing = INGREDIENTS.find((x) => x.id === id)!;
              const done = idx < picked.length;
              const current = idx === picked.length;
              return (
                <div
                  key={`${id}_${idx}`}
                  className={`flex min-w-[68px] flex-col items-center rounded-xl border px-2.5 py-2 transition-all ${
                    done
                      ? 'border-[#6B9B42] bg-[#EEF6E9]'
                      : current
                        ? 'border-[#E6A92E] bg-[#FFFBF0] shadow-xs'
                        : 'border-[#3A2D24]/12 bg-white'
                  }`}
                >
                  <span className="text-lg leading-none" aria-hidden="true">
                    {ing.emoji}
                  </span>
                  <span className="mt-1 text-[11px] font-semibold text-[#3A2D24]">
                    {lang === 'sl' ? ing.labelSl : ing.labelEn}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Ingredient buttons */}
      <div className="grid grid-cols-3 gap-2.5">
        {INGREDIENTS.map((ing) => (
          <button
            key={ing.id}
            type="button"
            onClick={() => choose(ing.id)}
            className="flex min-h-[72px] flex-col items-center justify-center gap-1 rounded-2xl border border-[#3A2D24]/12 bg-white p-2.5 shadow-xs transition-all hover:border-[#6B9B42] hover:bg-[#F8FAF4] active:scale-95"
          >
            <span className="text-xl leading-none" aria-hidden="true">
              {ing.emoji}
            </span>
            <span className="text-xs font-semibold text-[#3A2D24]">
              {lang === 'sl' ? ing.labelSl : ing.labelEn}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
};

export const MiniGamesDrawer: React.FC<MiniGamesDrawerProps> = ({ state, onFinishGame, onClose }) => {
  const t = getT(state.language);
  const { displayUrl: mascotUrl } = useCutoutSprite(getGameSpriteSrc(state.stage));
  const [activeGame, setActiveGame] = useState<MiniGameId | null>(null);
  const [liveScore, setLiveScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(GAME_DURATION);
  const [result, setResult] = useState<{
    score: number;
    coins: number;
    xp: number;
    isNewBest: boolean;
    stars: number;
  } | null>(null);

  const multiplier = STAGE_REWARD_MULTIPLIER[state.stage];
  const tooTired = state.energy < 15;

  const startGame = (id: MiniGameId) => {
    soundEngine.play('tap');
    setLiveScore(0);
    setTimeLeft(GAME_DURATION);
    setResult(null);
    setActiveGame(id);
  };

  const handleDone = useCallback(
    (finalScore: number) => {
      if (!activeGame) return;
      const meta = MINI_GAMES.find((m) => m.id === activeGame)!;
      const prevBest = state.highScores[activeGame] || 0;
      const isNewBest = finalScore > prevBest && finalScore > 0;
      const stars = finalScore >= 210 ? 3 : finalScore >= 110 ? 2 : 1;
      const scoreBonus = Math.floor(finalScore / 15);
      const coins = Math.round((meta.baseCoins + scoreBonus) * multiplier);
      const xp = Math.round((meta.baseXp + scoreBonus * 1.4) * multiplier);
      setResult({ score: finalScore, coins, xp, isNewBest, stars });
      onFinishGame(activeGame, finalScore, meta.energyCost, coins, xp);
    },
    [activeGame, multiplier, onFinishGame, state.highScores],
  );

  const icons: Record<MiniGameId, React.ReactNode> = useMemo(
    () => ({
      dewdrop_catch: <Droplets className="h-5 w-5 text-[#4EA4C2]" />,
      cloud_hop: <Cloud className="h-5 w-5 text-[#6FA596]" />,
      heart_rhythm: <Heart className="h-5 w-5 text-[#E09F24]" />,
      smoothie_bar: <Utensils className="h-5 w-5 text-[#D95D78]" />,
    }),
    [],
  );

  return (
    <DrawerShell
      title={activeGame ? t.games.items[activeGame].name : t.games.title}
      subtitle={
        activeGame
          ? t.games.items[activeGame].controls
          : `${t.games.subtitle} (×${multiplier.toFixed(2)})`
      }
      onClose={onClose}
      wide={!!activeGame}
    >
      {!activeGame ? (
        <div className="space-y-3">
          {state.asleep && (
            <div className="rounded-2xl border border-[#3A2D24]/12 bg-[#F4EFE6] p-3.5 text-xs font-medium text-[#544438]">
              {t.games.asleepBlock}
            </div>
          )}
          {tooTired && !state.asleep && (
            <div className="rounded-2xl border border-[#D99B26]/40 bg-[#FDF8EC] p-3.5 text-xs font-medium text-[#7A540E]">
              {t.games.tooTired}
            </div>
          )}
          {state.sick && !state.asleep && (
            <div className="rounded-2xl border border-[#D95D78]/30 bg-[#FDF1F3] p-3.5 text-xs font-medium text-[#8A2D41]">
              {t.games.tooSick}
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {MINI_GAMES.map((g) => {
              const copy = t.games.items[g.id];
              const blockedBySick = state.sick && g.fastGame;
              const disabled = state.asleep || tooTired || blockedBySick || state.hibernating;

              return (
                <div
                  key={g.id}
                  className={`flex flex-col justify-between rounded-2xl border border-[#3A2D24]/10 bg-white p-4 shadow-xs ${
                    disabled ? 'opacity-55' : ''
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      {icons[g.id]}
                      <span className="font-mono-num flex items-center gap-1 text-xs font-medium text-[#736255]">
                        <Zap className="h-3.5 w-3.5 text-[#D99B26]" />
                        {t.games.energyNeed(g.energyCost)}
                      </span>
                    </div>
                    <h3 className="mt-2.5 font-display text-sm font-bold text-[#3A2D24]">
                      {copy.name}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-[#736255]">{copy.desc}</p>
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-2">
                    <span className="font-mono-num flex items-center gap-1 text-xs text-[#736255]">
                      <Trophy className="h-3.5 w-3.5 text-[#D99B26]" />
                      {t.games.bestScore}: {state.highScores[g.id] || 0}
                    </span>
                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() => startGame(g.id)}
                      className="flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#3A2D24] px-3.5 py-1.5 text-xs font-semibold text-[#FFFDF8] hover:bg-[#524034] disabled:cursor-not-allowed whitespace-nowrap"
                    >
                      <Play className="h-3.5 w-3.5 fill-current" />
                      {t.games.playBtn}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : result ? (
        <div className="flex flex-col items-center py-5 text-center">
          <img
            src={mascotUrl}
            alt={state.name}
            referrerPolicy="no-referrer"
            className="h-28 w-28 object-contain drop-shadow-md"
          />

          {/* 1–3 Golden Stars */}
          <div className="mt-2 flex items-center gap-1.5">
            {[1, 2, 3].map((idx) => (
              <Star
                key={idx}
                className={`h-7 w-7 transition-transform ${
                  idx <= result.stars
                    ? 'scale-105 fill-[#F4B942] text-[#D99116]'
                    : 'text-[#3A2D24]/18'
                }`}
              />
            ))}
          </div>

          {result.isNewBest && (
            <div className="mt-2 inline-flex items-center gap-1 rounded-xl bg-[#FFF3CC] px-3 py-1 text-xs font-bold text-[#9C6610]">
              <Trophy className="h-3.5 w-3.5" />
              <span>{state.language === 'sl' ? 'Novi rekord!' : 'New High Score!'}</span>
            </div>
          )}

          <h3 className="mt-2.5 font-display text-xl font-bold text-[#3A2D24]">
            {t.games.score}: <span className="font-mono-num">{result.score}</span>
          </h3>
          <p className="mt-1 text-sm font-semibold text-[#5A8738]">
            {t.games.rewardSummary(result.coins, result.xp)}
          </p>

          <div className="mt-5 flex w-full max-w-xs gap-2.5">
            <button
              type="button"
              onClick={() => setActiveGame(null)}
              className="min-h-[44px] flex-1 rounded-xl border border-[#3A2D24]/15 bg-white px-4 text-xs font-semibold text-[#3A2D24] hover:bg-[#F5EFE4]"
            >
              {t.actions.close}
            </button>
            <button
              type="button"
              disabled={state.energy < 15}
              onClick={() => startGame(activeGame)}
              className="min-h-[44px] flex-1 rounded-xl bg-[#6B9B42] px-4 text-xs font-semibold text-white hover:bg-[#5B8636] disabled:opacity-40"
            >
              {t.games.playAgain}
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs font-semibold text-[#3A2D24]">
            <button
              type="button"
              onClick={() => setActiveGame(null)}
              className="flex min-h-[36px] items-center gap-1 text-[#736255] hover:text-[#3A2D24]"
            >
              <ArrowLeft className="h-4 w-4" />
              {t.actions.cancel}
            </button>
            <div className="font-mono-num flex items-center gap-4">
              <span>
                {t.games.score}: {liveScore}
              </span>
              <span className="text-[#6B9B42]">
                {t.games.timeLeft}: {timeLeft}s
              </span>
            </div>
          </div>

          {activeGame === 'dewdrop_catch' && (
            <DewdropCatchGame
              stage={state.stage}
              onDone={handleDone}
              onScoreChange={setLiveScore}
              onTimeChange={setTimeLeft}
            />
          )}
          {activeGame === 'cloud_hop' && (
            <CloudHopGame
              stage={state.stage}
              onDone={handleDone}
              onScoreChange={setLiveScore}
              onTimeChange={setTimeLeft}
            />
          )}
          {activeGame === 'heart_rhythm' && (
            <HeartRhythmGame
              stage={state.stage}
              lang={state.language}
              onDone={handleDone}
              onScoreChange={setLiveScore}
              onTimeChange={setTimeLeft}
            />
          )}
          {activeGame === 'smoothie_bar' && (
            <SmoothieBarGame
              stage={state.stage}
              lang={state.language}
              onDone={handleDone}
              onScoreChange={setLiveScore}
              onTimeChange={setTimeLeft}
            />
          )}
        </div>
      )}
    </DrawerShell>
  );
};
