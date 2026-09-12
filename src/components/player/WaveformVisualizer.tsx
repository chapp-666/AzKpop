import { useEffect, useRef } from "react";

interface WaveformVisualizerProps {
  isPlaying: boolean;
}

export function WaveformVisualizer({ isPlaying }: WaveformVisualizerProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number>();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const barCount = 20;
    const barWidth = 3;
    const gap = 2;
    const maxHeight = 24;

    const bars = Array.from({ length: barCount }, () => ({
      height: Math.random() * maxHeight,
      speed: 0.5 + Math.random() * 1.5,
      phase: Math.random() * Math.PI * 2,
    }));

    let time = 0;

    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      bars.forEach((bar, i) => {
        const x = i * (barWidth + gap);
        const height = isPlaying
          ? Math.abs(Math.sin(time * bar.speed + bar.phase)) * maxHeight + 4
          : 4;

        const gradient = ctx.createLinearGradient(x, 0, x, height);
        gradient.addColorStop(0, "#4FC3F7");
        gradient.addColorStop(1, "#29B6F6");

        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.roundRect(x, (maxHeight - height) / 2 + 4, barWidth, height, 1.5);
        ctx.fill();
      });

      time += 0.05;
      animationRef.current = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [isPlaying]);

  return (
    <canvas
      ref={canvasRef}
      width={100}
      height={32}
      className="opacity-80"
    />
  );
}
