import React, { useState, useRef, useEffect, useCallback } from "react";
import { useLang } from "../components/LanguageContext";
import { LineChart, Line, XAxis, YAxis, ResponsiveContainer } from "recharts";
import { Play, Pause, Shuffle, Camera } from "lucide-react";
import { useCapturedConfigs } from "../components/CapturedConfigsContext";

const GRID = 20;

function createLattice(size: number): number[][] {
  return Array.from({ length: size }, () =>
    Array.from({ length: size }, () => (Math.random() < 0.5 ? 1 : -1))
  );
}

function computeMag(lattice: number[][]): number {
  let sum = 0;
  const n = lattice.length;
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++) sum += lattice[i][j];
  return Math.abs(sum) / (n * n);
}

function computeEnergy(lattice: number[][]): number {
  const n = lattice.length;
  let e = 0;
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++) {
      const s = lattice[i][j];
      e -= s * lattice[(i + 1) % n][j];
      e -= s * lattice[i][(j + 1) % n];
    }
  return e / (n * n);
}

function metropolisStep(lattice: number[][], temp: number, steps: number) {
  const n = lattice.length;
  for (let s = 0; s < steps; s++) {
    const i = Math.floor(Math.random() * n);
    const j = Math.floor(Math.random() * n);
    const spin = lattice[i][j];
    const neighbors =
      lattice[(i + 1) % n][j] +
      lattice[(i - 1 + n) % n][j] +
      lattice[i][(j + 1) % n] +
      lattice[i][(j - 1 + n) % n];
    const dE = 2 * spin * neighbors;
    if (dE <= 0 || Math.random() < Math.exp(-dE / temp)) {
      lattice[i][j] = -spin;
    }
  }
}

export function Module2() {
  const { t } = useLang();
  const { captures, addCapture } = useCapturedConfigs();
  const [temperature, setTemperature] = useState(2.5);
  const [lattice, setLattice] = useState(() => createLattice(GRID));
  const [running, setRunning] = useState(false);
  const [magHistory, setMagHistory] = useState<{ id: number; step: number; mag: number }[]>([]);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const latticeRef = useRef(lattice);
  const animRef = useRef<number>(0);
  const stepRef = useRef(0);
  const idRef = useRef(0);

  latticeRef.current = lattice;

  const drawLattice = useCallback((lat: number[][]) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d")!;
    const cellSize = canvas.width / lat.length;
    for (let i = 0; i < lat.length; i++) {
      for (let j = 0; j < lat.length; j++) {
        ctx.fillStyle = lat[i][j] === 1 ? "#3b82f6" : "#ef4444";
        ctx.fillRect(j * cellSize, i * cellSize, cellSize - 0.5, cellSize - 0.5);
      }
    }
  }, []);

  useEffect(() => {
    drawLattice(lattice);
  }, [lattice, drawLattice]);

  useEffect(() => {
    if (!running) return;
    const step = () => {
      const lat = latticeRef.current.map((r) => [...r]);
      metropolisStep(lat, temperature, GRID * GRID);
      stepRef.current++;
      const mag = computeMag(lat);
      setLattice(lat);
      setMagHistory((h) => [...h.slice(-199), { id: idRef.current++, step: stepRef.current, mag }]);
      animRef.current = requestAnimationFrame(step);
    };
    animRef.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(animRef.current);
  }, [running, temperature]);

  const handleCapture = () => {
    // Downsample 20x20 to 10x10
    const small = Array.from({ length: 10 }, (_, i) =>
      Array.from({ length: 10 }, (_, j) => latticeRef.current[i * 2][j * 2])
    );
    addCapture({ temp: temperature, spins: small });
  };

  const mag = computeMag(lattice);
  const energy = computeEnergy(lattice);

  return (
    <div className="p-4 max-w-6xl mx-auto">
      <div className="mb-6">
        <h2>{t("m2Title")}</h2>
        <p className="text-sm text-muted-foreground">{t("m2Subtitle")}</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Lattice */}
        <div className="space-y-4">
          <div className="rounded-xl border border-border bg-card p-3">
            <canvas
              ref={canvasRef}
              width={400}
              height={400}
              className="w-full aspect-square rounded-lg"
            />
          </div>

          <div className="flex gap-2">
            <button
              onClick={() => setRunning(!running)}
              className="flex items-center gap-1.5 px-4 py-2 rounded-md bg-primary text-primary-foreground"
            >
              {running ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span className="text-sm">{running ? t("m2Pause") : t("m2Run")}</span>
            </button>
            <button
              onClick={() => {
                setLattice(createLattice(GRID));
                setMagHistory([]);
                stepRef.current = 0;
              }}
              className="flex items-center gap-1.5 px-4 py-2 rounded-md bg-muted hover:bg-accent"
            >
              <Shuffle className="w-3.5 h-3.5" />
              <span className="text-sm">{t("m2Randomize")}</span>
            </button>
            <button
              onClick={handleCapture}
              className="flex items-center gap-1.5 px-4 py-2 rounded-md bg-muted hover:bg-accent"
            >
              <Camera className="w-3.5 h-3.5" />
              <span className="text-sm">{t("m2Capture")}</span>
            </button>
          </div>
        </div>

        {/* Controls & Metrics */}
        <div className="space-y-4">
          <div className="p-4 rounded-xl border border-border bg-card space-y-3">
            <label className="text-sm">{t("m2Temperature")}: {temperature.toFixed(2)}</label>
            <input
              type="range"
              min={0.5}
              max={4.0}
              step={0.01}
              value={temperature}
              onChange={(e) => setTemperature(+e.target.value)}
              className="w-full accent-primary"
            />

            {/* Phase diagram strip */}
            <div className="relative h-8 rounded-md overflow-hidden flex">
              <div className="flex-1 bg-blue-500/30 flex items-center justify-center text-[10px]">
                {t("m2Ordered")}
              </div>
              <div className="w-12 bg-yellow-500/30 flex items-center justify-center text-[10px]">
                {t("m2Critical")}
              </div>
              <div className="flex-1 bg-red-500/30 flex items-center justify-center text-[10px]">
                {t("m2Disordered")}
              </div>
              {/* Tc marker */}
              <div
                className="absolute top-0 bottom-0 w-0.5 bg-foreground"
                style={{ left: `${(2.269 / 4.0) * 100}%` }}
              />
              {/* Current T marker */}
              <div
                className="absolute top-0 bottom-0 w-1 bg-primary rounded-full"
                style={{ left: `${(temperature / 4.0) * 100}%` }}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 rounded-lg bg-muted text-center">
                <p className="text-xs text-muted-foreground">{t("m2Magnetization")}</p>
                <p className="text-lg">{mag.toFixed(3)}</p>
              </div>
              <div className="p-3 rounded-lg bg-muted text-center">
                <p className="text-xs text-muted-foreground">{t("m2Energy")}</p>
                <p className="text-lg">{energy.toFixed(3)}</p>
              </div>
            </div>

            {temperature < 2.4 && temperature > 2.1 && (
              <div className="p-3 rounded-lg bg-yellow-500/10 border border-yellow-500/30 text-sm">
                🎯 {t("m2CurieReveal")}
              </div>
            )}
          </div>

          {/* Magnetization Chart */}
          <div className="p-4 rounded-xl border border-border bg-card">
            <h4 className="mb-2">{t("m2MagnetizationChart")}</h4>
            <div className="h-40">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={magHistory}>
                  <XAxis dataKey="step" tick={{ fontSize: 10 }} />
                  <YAxis domain={[0, 1]} tick={{ fontSize: 10 }} />
                  <Line type="monotone" dataKey="mag" stroke="#3b82f6" dot={false} strokeWidth={1.5} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Captured Configs */}
        <div className="space-y-4">
          <div className="p-4 rounded-xl border border-border bg-card">
            <h4 className="mb-3">{t("m2CapturedConfigs")}</h4>
            {captures.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                {t("m2CapturePrompt")}
              </p>
            ) : (
              <div className="grid grid-cols-3 gap-2">
                {captures.map((cap, idx) => (
                  <div key={idx} className="text-center">
                    <div className="w-full aspect-square rounded border border-border overflow-hidden">
                      <svg viewBox="0 0 10 10" className="w-full h-full">
                        {cap.spins.map((row, i) =>
                          row.map((s, j) => (
                            <rect
                              key={`${i}-${j}`}
                              x={j}
                              y={i}
                              width={1}
                              height={1}
                              fill={s === 1 ? "#3b82f6" : "#ef4444"}
                            />
                          ))
                        )}
                      </svg>
                    </div>
                    <span className="text-[10px] text-muted-foreground">
                      T={cap.temp.toFixed(1)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {captures.length >= 3 && (
            <div className="p-4 rounded-xl border border-purple-500/30 bg-purple-500/5">
              <p className="text-sm">🔮 {t("m2Cliffhanger")}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
