import { useEffect, useRef } from "react";
import { Particle } from "../types";

interface Shockwave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: string;
  alpha: number;
}

interface ParticleCanvasProps {
  isLowPerfMode?: boolean;
  onRef: (ref: {
    spawnBurst: (x: number, y: number, color: string, count?: number, isRainbow?: boolean) => void;
    spawnConfetti: (color: string) => void;
  }) => void;
}

const RAINBOW_PARTICLE_COLORS = [
  "#ff841f", // Canlı Turuncu
  "#ff8eaf", // Açık Pembe (korundu)
  "#3b66cf", // Zengin Lacivert
  "#9c4eed", // Zengin Mor
  "#26c25e", // Zengin Yeşil
  "#ffc719", // Parlak Sarı
];

export default function ParticleCanvas({ onRef, isLowPerfMode }: ParticleCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const particlesRef = useRef<Particle[]>([]);
  const shockwavesRef = useRef<Shockwave[]>([]);
  const onRefSaved = useRef(onRef);

  // Update saved onRef ref on change
  useEffect(() => {
    onRefSaved.current = onRef;
  }, [onRef]);

  // If low performance mode is enabled, provide empty handlers so game logic doesn't fail
  useEffect(() => {
    if (isLowPerfMode) {
      onRefSaved.current({
        spawnBurst: () => {},
        spawnConfetti: () => {},
      });
    }
  }, [isLowPerfMode]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    if (isLowPerfMode) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      return;
    }

    let animationId: number;

    const resizeCanvas = () => {
      const parent = canvas.parentElement;
      if (parent) {
        canvas.width = parent.clientWidth;
        canvas.height = parent.clientHeight;
      } else {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
      }
    };

    resizeCanvas();
    window.addEventListener("resize", resizeCanvas);

    const isMobile = typeof window !== "undefined" && (window.innerWidth < 640 || (navigator && navigator.maxTouchPoints > 1));
    const maxAmbient = isMobile ? 0 : 25; // Disable idle background particles on mobile to conserve 100% of GPU resources

    // Initial ambient particles
    const particles = particlesRef.current;
    for (let i = 0; i < maxAmbient; i++) {
      particles.push(createAmbientParticle(canvas.width, canvas.height));
    }

    function createAmbientParticle(w: number, h: number): Particle {
      return {
        id: Math.random().toString(),
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.4,
        vy: -0.2 - Math.random() * 0.4,
        color: `rgba(139, 92, 246, ${0.05 + Math.random() * 0.1})`, // soft violet
        size: 2 + Math.random() * 6,
        alpha: 0.1 + Math.random() * 0.3,
        life: 0,
        maxLife: 1, // infinite respawn flag
      };
    }

    let isAnimating = false;
    let lastTime = performance.now();

    const animate = (currentTime: number = performance.now()) => {
      const elapsed = currentTime - lastTime;
      // Guarantee non-negative delta and handle frame normalization cleanly (60fps baseline, 120fps smooth support)
      const delta = Math.max(0.05, Math.min(isNaN(elapsed) || elapsed < 0 ? 1.0 : elapsed / 16.667, 2.0));
      lastTime = currentTime;

      const parts = particlesRef.current;
      const waves = shockwavesRef.current;
      
      // If there are no particles or shockwaves, stop drawing entirely to save battery and performance
      if (parts.length === 0 && waves.length === 0) {
        isAnimating = false;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        return;
      }

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // 1. Draw Shockwaves (satisfying blast rings expanding outward)
      for (let i = waves.length - 1; i >= 0; i--) {
        const w = waves[i];
        w.radius = Math.max(0, w.radius + (w.maxRadius - w.radius) * 0.14 * delta);
        w.alpha -= 0.038 * delta;

        if (w.alpha <= 0 || w.radius >= w.maxRadius - 1) {
          waves.splice(i, 1);
          continue;
        }

        const safeRadius = Math.max(0, w.radius);
        if (safeRadius <= 0) continue;

        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, w.alpha));
        ctx.strokeStyle = w.color;
        ctx.lineWidth = 4;
        if (!isMobile) {
          ctx.shadowColor = w.color;
          ctx.shadowBlur = 18;
        }
        ctx.beginPath();
        ctx.arc(w.x, w.y, safeRadius, 0, Math.PI * 2);
        ctx.stroke();

        // Inner white energy ring
        if (safeRadius > 10) {
          ctx.globalAlpha = Math.max(0, Math.min(1, w.alpha * 0.8));
          ctx.strokeStyle = "#ffffff";
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.arc(w.x, w.y, Math.max(0, safeRadius * 0.72), 0, Math.PI * 2);
          ctx.stroke();
        }

        ctx.restore();
      }

      // 2. Draw Particles (glowing chunks, crystal gems, and spark stars)
      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i];

        // Update physics with delta time
        p.x += p.vx * delta;
        p.y += p.vy * delta;
        if (p.rotation !== undefined && p.rotationSpeed !== undefined) {
          p.rotation += p.rotationSpeed * delta;
        }

        // Apply slight gravity to burst particles
        if (p.maxLife > 1) {
          p.vy += 0.13 * delta; // gravity
          p.vx *= Math.pow(0.965, delta); // air resistance
          p.life -= delta;
          p.alpha = Math.max(0, Math.min(1, p.life / p.maxLife));

          if (p.life <= 0) {
            parts.splice(i, 1);
            continue;
          }
        } else {
          // Ambient particles wrap and fade
          if (p.y < -20) {
            p.y = canvas.height + 20;
            p.x = Math.random() * canvas.width;
          }
          if (p.x < -20 || p.x > canvas.width + 20) {
            p.x = Math.random() * canvas.width;
          }
        }

        // Draw particle
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, p.alpha));
        ctx.fillStyle = p.color;

        // Shadow glow effect for satisfying neon explosions
        if (p.maxLife > 1 && !isMobile) {
          ctx.shadowColor = p.color;
          ctx.shadowBlur = 14;
        }

        const safeSize = Math.max(0, p.size);

        if (p.isSquare) {
          ctx.translate(p.x, p.y);
          if (p.rotation !== undefined) {
            ctx.rotate(p.rotation);
          }
          ctx.fillRect(-safeSize / 2, -safeSize / 2, safeSize, safeSize);
          // Highlight border
          ctx.strokeStyle = "rgba(255, 255, 255, 0.75)";
          ctx.lineWidth = 1.2;
          ctx.strokeRect(-safeSize / 2, -safeSize / 2, safeSize, safeSize);
        } else {
          // Sparkling 4-point diamond star
          ctx.translate(p.x, p.y);
          if (p.rotation !== undefined) {
            ctx.rotate(p.rotation);
          }
          const s = safeSize;
          ctx.beginPath();
          ctx.moveTo(0, -s * 1.5);
          ctx.quadraticCurveTo(0, 0, s * 1.5, 0);
          ctx.quadraticCurveTo(0, 0, 0, s * 1.5);
          ctx.quadraticCurveTo(0, 0, -s * 1.5, 0);
          ctx.quadraticCurveTo(0, 0, 0, -s * 1.5);
          ctx.fill();

          // White center glint
          ctx.fillStyle = "#ffffff";
          ctx.beginPath();
          ctx.arc(0, 0, Math.max(0, s * 0.45), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      animationId = requestAnimationFrame(animate);
    };

    const ensureAnimating = () => {
      if (!isAnimating) {
        isAnimating = true;
        lastTime = performance.now();
        animationId = requestAnimationFrame(animate);
      }
    };

    const spawnBurst = (x: number, y: number, color: string, count?: number, isRainbow?: boolean) => {
      const parts = particlesRef.current;
      const waves = shockwavesRef.current;
      
      let finalCount = count !== undefined ? count : 20;
      if (isMobile) {
        finalCount = Math.max(3, Math.ceil(finalCount * 0.45)); // Scale down count by 55% on mobile to keep 60 FPS
      }

      // Add shockwave ripple
      waves.push({
        x,
        y,
        radius: 4,
        maxRadius: isMobile ? 50 : 80,
        color: isRainbow ? RAINBOW_PARTICLE_COLORS[Math.floor(Math.random() * RAINBOW_PARTICLE_COLORS.length)] : color,
        alpha: 0.9,
      });

      for (let i = 0; i < finalCount; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 2.0 + Math.random() * 5.0;
        const maxLife = 35 + Math.random() * 25;
        const isSquare = Math.random() < 0.6; // 60% squares, 40% sparks
        const pColor = isRainbow
          ? RAINBOW_PARTICLE_COLORS[i % RAINBOW_PARTICLE_COLORS.length]
          : color;
        
        parts.push({
          id: Math.random().toString(),
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 1.2, // slightly upward gravity bias
          color: pColor,
          size: isSquare ? 5 + Math.random() * 6 : 3 + Math.random() * 4,
          alpha: 1,
          life: maxLife,
          maxLife,
          isSquare,
          rotation: Math.random() * Math.PI * 2,
          rotationSpeed: (Math.random() - 0.5) * 0.15,
        });
      }
      ensureAnimating();
    };

    const spawnConfetti = (color: string) => {
      if (!canvas) return;
      const parts = particlesRef.current;
      const w = canvas.width;
      const finalCount = isMobile ? 12 : 30;
      
      // Spawn confetti from left and right edges
      for (let i = 0; i < finalCount; i++) {
        // Left side shooting right
        parts.push({
          id: Math.random().toString(),
          x: 0,
          y: canvas.height * 0.3 + Math.random() * 150,
          vx: 4 + Math.random() * 7,
          vy: -3 - Math.random() * 6,
          color,
          size: 5 + Math.random() * 7,
          alpha: 1,
          life: 90,
          maxLife: 90,
          isSquare: Math.random() < 0.7,
          rotation: Math.random() * Math.PI * 2,
          rotationSpeed: (Math.random() - 0.5) * 0.2,
        });

        // Right side shooting left
        parts.push({
          id: Math.random().toString(),
          x: w,
          y: canvas.height * 0.3 + Math.random() * 150,
          vx: -4 - Math.random() * 7,
          vy: -3 - Math.random() * 6,
          color,
          size: 5 + Math.random() * 7,
          alpha: 1,
          life: 90,
          maxLife: 90,
          isSquare: Math.random() < 0.7,
          rotation: Math.random() * Math.PI * 2,
          rotationSpeed: (Math.random() - 0.5) * 0.2,
        });
      }
      ensureAnimating();
    };

    // Pass the methods up to parent
    onRefSaved.current({ spawnBurst, spawnConfetti });

    // Start animating if we have initial ambient particles
    if (maxAmbient > 0) {
      ensureAnimating();
    }

    return () => {
      window.removeEventListener("resize", resizeCanvas);
      cancelAnimationFrame(animationId);
    };
  }, [isLowPerfMode]);

  return (
    <canvas
      id="particle-canvas"
      ref={canvasRef}
      className="absolute inset-0 w-full h-full pointer-events-none z-0"
    />
  );
}
