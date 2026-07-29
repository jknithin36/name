"use client";
import { gsap } from "gsap";
import { useEffect, useRef } from "react";

interface Point {
  x: number;
  y: number;
  baseX: number;
  baseY: number;
  jitterOffset: number;
  introFlash: number;
  waveOffset: number;
}

export default function ParticleText() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;

    const mouse = { x: -9999, y: -9999 };

    const handleMouseMove = (e: MouseEvent) => {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
    };

    window.addEventListener("mousemove", handleMouseMove);

    const resize = () => {
      const width = window.innerWidth;
      const height = window.innerHeight;

      canvas.width = width * dpr;
      canvas.height = height * dpr;

      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.scale(dpr, dpr);
    };

    resize();
    window.addEventListener("resize", resize);

    const offscreen = document.createElement("canvas");
    offscreen.width = window.innerWidth;
    offscreen.height = window.innerHeight;
    const offCtx = offscreen.getContext("2d");
    if (!offCtx) return;

    offCtx.fillStyle = "white";
    offCtx.font = "bold 180px sans-serif";
    offCtx.textAlign = "center";
    offCtx.textBaseline = "middle";
    offCtx.fillText("Nithin", offscreen.width / 2, offscreen.height / 2);

    const imageData = offCtx.getImageData(
      0,
      0,
      offscreen.width,
      offscreen.height,
    );

    const points: Point[] = [];
    const gap = 4;

    for (let y = 0; y < offscreen.height; y += gap) {
      for (let x = 0; x < offscreen.width; x += gap) {
        const index = (y * offscreen.width + x) * 4;
        const alpha = imageData.data[index + 3];

        if (alpha > 128) {
          points.push({
            x: Math.random() * window.innerWidth,
            y: Math.random() * window.innerHeight,
            baseX: x,
            baseY: y,
            jitterOffset: Math.random() * Math.PI * 2,
            introFlash: 0,
            waveOffset: 0,
          });
        }
      }
    }

    let introComplete = false;
    let hasStarted = false;

    const staggerConfig = {
      each: 0.0006,
      from: "random" as const,
    };

    const minX = Math.min(...points.map((p) => p.baseX));
    const maxX = Math.max(...points.map((p) => p.baseX));
    const spanX = Math.max(maxX - minX, 1);

    const playWave = () => {
      gsap.to(points, {
        keyframes: {
          "0%": { waveOffset: 0 },
          "50%": { waveOffset: -16 },
          "100%": { waveOffset: 0 },
        },
        duration: 1.1,
        ease: "sine.inOut",
        stagger: (_i, target: Point) => ((target.baseX - minX) / spanX) * 0.6,
      });
    };

    gsap.to(points, {
      x: (_i, target: Point) => target.baseX,
      y: (_i, target: Point) => target.baseY,
      duration: 2.4,
      ease: "expo.out",
      stagger: staggerConfig,
      onStart: () => {
        hasStarted = true;
      },
      onComplete: () => {
        introComplete = true;
        playWave();
      },
    });

    gsap.fromTo(
      points,
      { introFlash: 1 },
      {
        introFlash: 0,
        duration: 0.9,
        ease: "power2.out",
        stagger: staggerConfig,
      },
    );

    const radius = 100;
    const repelStrength = 40;
    const ease = 0.15;
    const jitterAmount = 0.4;
    const jitterSpeed = 0.0008;

    const draw = () => {
      ctx.fillStyle = "rgba(0, 0, 0, 0.25)";
      ctx.fillRect(0, 0, window.innerWidth, window.innerHeight);

      if (!hasStarted) return;

      const time = performance.now();

      for (const point of points) {
        if (introComplete) {
          const dx = point.x - mouse.x;
          const dy = point.y - mouse.y;
          const distance = Math.sqrt(dx * dx + dy * dy);

          let targetX =
            point.baseX +
            Math.cos(time * jitterSpeed + point.jitterOffset) * jitterAmount;
          let targetY =
            point.baseY +
            Math.sin(time * jitterSpeed + point.jitterOffset) * jitterAmount;

          if (distance < radius) {
            const force = (radius - distance) / radius;
            const angle = Math.atan2(dy, dx);

            targetX = point.baseX + Math.cos(angle) * force * repelStrength;
            targetY = point.baseY + Math.sin(angle) * force * repelStrength;
          }

          point.x += (targetX - point.x) * ease;
          point.y += (targetY - point.y) * ease;
        }

        const displayY = point.y + point.waveOffset;

        const displacement = Math.sqrt(
          (point.x - point.baseX) ** 2 + (displayY - point.baseY) ** 2,
        );
        const glow = Math.min(displacement / repelStrength, 1);

        const size = 1.5 + glow * 2 + point.introFlash * 2.5;
        const opacity = Math.min(0.5 - glow * 0.2 + point.introFlash * 0.6, 1);

        ctx.fillStyle = `rgba(255, 255, 255, ${opacity})`;
        ctx.beginPath();
        ctx.arc(point.x, displayY, size, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    gsap.ticker.add(draw);

    return () => {
      window.removeEventListener("resize", resize);
      window.removeEventListener("mousemove", handleMouseMove);
      gsap.ticker.remove(draw);
      gsap.killTweensOf(points);
    };
  }, []);

  return <canvas ref={canvasRef} className="fixed inset-0" />;
}
