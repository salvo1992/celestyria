import { useEffect, useRef } from 'react';

interface Petal {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  spin: number;
  alpha: number;
}

/**
 * Original animated landscape painted with canvas 2D: dusk sky, mountains, a
 * pagoda on the hill, a river, drifting clouds, birds and falling sakura.
 */
export function MenuBackdrop() {
  const host = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const hostEl = host.current;
    if (!hostEl) return;
    const canvas = document.createElement('canvas');
    hostEl.appendChild(canvas);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let dpr = 1;
    let raf = 0;
    let t = 0;
    const petals: Petal[] = [];
    const birds: { x: number; y: number; speed: number; phase: number }[] = [];
    const lanterns: { x: number; y: number; phase: number }[] = [];

    const resize = () => {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      width = hostEl.clientWidth;
      height = hostEl.clientHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      petals.length = 0;
      const count = width < 700 ? 26 : 46;
      for (let i = 0; i < count; i++) {
        petals.push({
          x: Math.random() * width,
          y: Math.random() * height,
          vx: -8 - Math.random() * 16,
          vy: 12 + Math.random() * 22,
          size: 2 + Math.random() * 3.5,
          spin: Math.random() * Math.PI,
          alpha: 0.35 + Math.random() * 0.5,
        });
      }
      birds.length = 0;
      for (let i = 0; i < 5; i++) {
        birds.push({ x: Math.random() * width, y: height * (0.12 + Math.random() * 0.22), speed: 6 + Math.random() * 12, phase: Math.random() * 6 });
      }
      lanterns.length = 0;
      for (let i = 0; i < 12; i++) {
        lanterns.push({ x: width * (0.12 + Math.random() * 0.8), y: height * (0.42 + Math.random() * 0.4), phase: Math.random() * 6 });
      }
    };

    const ridge = (baseY: number, amplitude: number, color: string, offset: number) => {
      ctx.beginPath();
      ctx.moveTo(0, height);
      ctx.lineTo(0, baseY);
      for (let x = 0; x <= width; x += 12) {
        const y =
          baseY -
          Math.sin(x * 0.004 + offset) * amplitude -
          Math.sin(x * 0.011 + offset * 2) * amplitude * 0.35 -
          Math.sin(x * 0.0023 + offset) * amplitude * 0.8;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(width, height);
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
    };

    const drawPagoda = (x: number, y: number, scale: number) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(scale, scale);
      const tiers = 4;
      ctx.fillStyle = '#2a1a2c';
      ctx.fillRect(-20, -8, 40, 10);
      for (let i = 0; i < tiers; i++) {
        const ty = -i * 26;
        const w = 46 - i * 8;
        ctx.fillStyle = i % 2 ? '#31202f' : '#382436';
        ctx.fillRect(-w / 2 + 6, ty - 22, w - 12, 22);
        // roof with upturned eaves
        ctx.beginPath();
        ctx.moveTo(-w / 2 - 10, ty - 22);
        ctx.quadraticCurveTo(-w / 2, ty - 40, 0, ty - 34);
        ctx.quadraticCurveTo(w / 2, ty - 40, w / 2 + 10, ty - 22);
        ctx.quadraticCurveTo(0, ty - 14, -w / 2 - 10, ty - 22);
        ctx.closePath();
        ctx.fillStyle = '#432a3a';
        ctx.fill();
        ctx.fillStyle = 'rgba(255,200,61,0.6)';
        ctx.fillRect(-w / 2 - 9, ty - 22, 6, 2);
        ctx.fillRect(w / 2 + 3, ty - 22, 6, 2);
        // lit windows
        ctx.fillStyle = 'rgba(255,200,120,0.75)';
        ctx.fillRect(-6, ty - 16, 3, 4);
        ctx.fillRect(4, ty - 16, 3, 4);
      }
      ctx.fillStyle = '#2a1a2c';
      ctx.fillRect(-2, -tiers * 26 - 36, 4, 18);
      ctx.fillStyle = 'rgba(255,200,61,0.9)';
      ctx.beginPath();
      ctx.arc(0, -tiers * 26 - 38, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    const draw = () => {
      t += 0.016;
      const horizon = height * 0.66;
      const sky = ctx.createLinearGradient(0, 0, 0, horizon);
      sky.addColorStop(0, '#0c1830');
      sky.addColorStop(0.45, '#26375c');
      sky.addColorStop(0.8, '#6b4b63');
      sky.addColorStop(1, '#e4945f');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, width, height);

      // Stars.
      for (let i = 0; i < 34; i++) {
        const sx = ((i * 137) % 1000) / 1000 * width;
        const sy = ((i * 89) % 500) / 500 * horizon * 0.6;
        ctx.fillStyle = `rgba(255,244,220,${0.15 + ((i * 7) % 10) / 40})`;
        ctx.beginPath();
        ctx.arc(sx, sy, (i % 3) * 0.5 + 0.6, 0, Math.PI * 2);
        ctx.fill();
      }

      // Setting sun.
      const sunX = width * 0.72;
      const sunY = horizon - 60;
      const sunGlow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 190);
      sunGlow.addColorStop(0, 'rgba(255,214,140,0.75)');
      sunGlow.addColorStop(0.35, 'rgba(255,150,96,0.28)');
      sunGlow.addColorStop(1, 'rgba(255,120,80,0)');
      ctx.fillStyle = sunGlow;
      ctx.beginPath();
      ctx.arc(sunX, sunY, 190, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffd9a0';
      ctx.beginPath();
      ctx.arc(sunX, sunY, 34, 0, Math.PI * 2);
      ctx.fill();

      // Clouds.
      for (let i = 0; i < 5; i++) {
        const speed = 6 + i * 2;
        const cx = ((t * speed + i * 320) % (width + 400)) - 200;
        const cy = height * (0.12 + i * 0.07);
        const alpha = 0.1 + (i % 3) * 0.05;
        ctx.fillStyle = `rgba(255,220,210,${alpha})`;
        for (let b = 0; b < 4; b++) {
          ctx.beginPath();
          ctx.ellipse(cx + b * 46, cy + Math.sin(b) * 6, 70, 14, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Birds.
      ctx.strokeStyle = 'rgba(20,30,50,0.55)';
      ctx.lineWidth = 1.6;
      for (const bird of birds) {
        bird.x += bird.speed * 0.016;
        if (bird.x > width + 40) bird.x = -40;
        const wing = Math.sin(t * 3 + bird.phase) * 4;
        ctx.beginPath();
        ctx.moveTo(bird.x - 7, bird.y - wing);
        ctx.quadraticCurveTo(bird.x - 2, bird.y - 3, bird.x, bird.y);
        ctx.quadraticCurveTo(bird.x + 2, bird.y - 3, bird.x + 7, bird.y - wing);
        ctx.stroke();
      }

      ridge(horizon - 40, 90, '#2c3556', 1.2);
      ridge(horizon - 10, 62, '#232c48', 2.8);
      ridge(horizon + 26, 40, '#1b2438', 4.1);

      // Mist.
      const mist = ctx.createLinearGradient(0, horizon - 60, 0, horizon + 60);
      mist.addColorStop(0, 'rgba(240,200,190,0)');
      mist.addColorStop(0.55, 'rgba(240,200,190,0.22)');
      mist.addColorStop(1, 'rgba(240,200,190,0)');
      ctx.fillStyle = mist;
      ctx.fillRect(0, horizon - 60, width, 120);

      // Hill with pagoda.
      ctx.fillStyle = '#141c2c';
      ctx.beginPath();
      ctx.moveTo(0, height);
      ctx.lineTo(0, horizon + 40);
      ctx.quadraticCurveTo(width * 0.28, horizon - 80, width * 0.52, horizon - 6);
      ctx.quadraticCurveTo(width * 0.7, horizon + 40, width, horizon + 10);
      ctx.lineTo(width, height);
      ctx.closePath();
      ctx.fill();
      drawPagoda(width * 0.34, horizon + 6, width < 700 ? 1.0 : 1.5);

      // River.
      const river = ctx.createLinearGradient(0, horizon + 20, 0, height);
      river.addColorStop(0, '#3b3c58');
      river.addColorStop(0.5, '#223049');
      river.addColorStop(1, '#131e2f');
      ctx.fillStyle = river;
      ctx.fillRect(0, horizon + 40, width, height - horizon);
      for (let i = 0; i < 26; i++) {
        const y = horizon + 60 + i * 12;
        const offset = Math.sin(t * 0.6 + i) * 30;
        ctx.strokeStyle = `rgba(255,190,150,${0.05 + (i % 4) * 0.02})`;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(width * 0.15 + offset, y);
        ctx.lineTo(width * 0.85 + offset * 0.6, y);
        ctx.stroke();
      }

      // Foreground bank and cherry branch.
      ctx.fillStyle = '#101826';
      ctx.beginPath();
      ctx.moveTo(0, height);
      ctx.lineTo(0, height * 0.82);
      ctx.quadraticCurveTo(width * 0.2, height * 0.77, width * 0.4, height);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = '#241a24';
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(-20, height * 0.06);
      ctx.quadraticCurveTo(width * 0.13, height * 0.14, width * 0.24, height * 0.05);
      ctx.stroke();
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(width * 0.08, height * 0.1);
      ctx.quadraticCurveTo(width * 0.16, height * 0.2, width * 0.2, height * 0.29);
      ctx.stroke();

      // Lanterns.
      for (const lantern of lanterns) {
        const glow = 0.35 + Math.sin(t * 1.4 + lantern.phase) * 0.18;
        const g = ctx.createRadialGradient(lantern.x, lantern.y, 1, lantern.x, lantern.y, 26);
        g.addColorStop(0, `rgba(255,205,120,${glow})`);
        g.addColorStop(1, 'rgba(255,180,90,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(lantern.x, lantern.y, 26, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ff9d5c';
        ctx.beginPath();
        ctx.arc(lantern.x, lantern.y, 3.4, 0, Math.PI * 2);
        ctx.fill();
      }

      // Petals.
      for (const petal of petals) {
        petal.x += (petal.vx + Math.sin(t * 1.5 + petal.spin) * 8) * 0.6;
        petal.y += petal.vy * 0.6;
        petal.spin += 0.02;
        if (petal.y > height + 20) {
          petal.y = -20;
          petal.x = Math.random() * width;
        }
        if (petal.x < -20) petal.x = width + 10;
        ctx.save();
        ctx.translate(petal.x, petal.y);
        ctx.rotate(petal.spin);
        ctx.fillStyle = `rgba(255,166,196,${petal.alpha})`;
        ctx.beginPath();
        ctx.ellipse(0, 0, petal.size, petal.size * 0.55, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Blossom clusters on the branch.
      const clusters = [
        [width * 0.1, height * 0.12],
        [width * 0.16, height * 0.17],
        [width * 0.2, height * 0.26],
        [width * 0.24, height * 0.06],
      ];
      for (const [cx, cy] of clusters) {
        for (let i = 0; i < 9; i++) {
          const angle = (i / 9) * Math.PI * 2;
          const r = 10 + (i % 3) * 6;
          const px = cx + Math.cos(angle) * r;
          const py = cy + Math.sin(angle) * r * 0.7;
          const blob = ctx.createRadialGradient(px, py, 1, px, py, 8);
          blob.addColorStop(0, 'rgba(255,206,224,0.8)');
          blob.addColorStop(1, 'rgba(226,115,156,0)');
          ctx.fillStyle = blob;
          ctx.beginPath();
          ctx.arc(px, py, 8, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      raf = requestAnimationFrame(draw);
    };

    resize();
    window.addEventListener('resize', resize);
    draw();
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      canvas.remove();
    };
  }, []);

  return <div className="menu-backdrop" ref={host} aria-hidden="true" />;
}
