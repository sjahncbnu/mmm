import React, { useState, useCallback } from "react";
import { useLang } from "../components/LanguageContext";
import { Zap } from "lucide-react";

// Frustrated Triangle
function FrustratedTriangle() {
  const { t } = useLang();
  const [spins, setSpins] = useState([1, -1, 1]);

  const bonds = [
    [0, 1], [1, 2], [0, 2],
  ]; // All antiferromagnetic (J < 0)

  const satisfied = bonds.map(([i, j]) => spins[i] !== spins[j]);
  const numFrustrated = satisfied.filter((s) => !s).length;
  const energy = bonds.reduce((e, [i, j]) => e + spins[i] * spins[j], 0);

  const positions = [
    { x: 150, y: 40 },
    { x: 60, y: 200 },
    { x: 240, y: 200 },
  ];

  return (
    <div className="p-4 rounded-xl border border-border bg-card space-y-3">
      <h3>{t("m5FrustratedTriangle")}</h3>
      <p className="text-xs text-muted-foreground">{t("m5ClickToFlip")}</p>

      <svg viewBox="0 0 300 250" className="w-full max-w-[300px] mx-auto">
        {/* Bonds */}
        {bonds.map(([i, j], idx) => (
          <line
            key={idx}
            x1={positions[i].x} y1={positions[i].y}
            x2={positions[j].x} y2={positions[j].y}
            stroke={satisfied[idx] ? "#22c55e" : "#ef4444"}
            strokeWidth={3}
            strokeDasharray={satisfied[idx] ? "none" : "8,4"}
          />
        ))}
        {/* Bond labels */}
        {bonds.map(([i, j], idx) => {
          const mx = (positions[i].x + positions[j].x) / 2;
          const my = (positions[i].y + positions[j].y) / 2;
          return (
            <text key={`label-${idx}`} x={mx} y={my - 8} textAnchor="middle" fontSize="11" fill="var(--muted-foreground)">
              J&lt;0 {satisfied[idx] ? "✓" : "✗"}
            </text>
          );
        })}
        {/* Spins */}
        {positions.map((pos, i) => (
          <g key={i} onClick={() => { const n = [...spins]; n[i] = -n[i]; setSpins(n); }} className="cursor-pointer">
            <circle cx={pos.x} cy={pos.y} r={28} fill={spins[i] === 1 ? "#3b82f6" : "#ef4444"} />
            <text x={pos.x} y={pos.y + 6} textAnchor="middle" fill="white" fontSize="18">
              {spins[i] === 1 ? "↑" : "↓"}
            </text>
          </g>
        ))}
      </svg>

      <div className="flex items-center justify-between text-sm">
        <span>{t("m5EnergyLabel")}: {energy}</span>
        <span className={numFrustrated > 0 ? "text-orange-500" : "text-green-500"}>
          {numFrustrated > 0 ? `⚠ ${t("m5Frustrated")}` : t("m5AllSatisfied")}
        </span>
      </div>
    </div>
  );
}

// Random Spin Glass 6x6
function SpinGlass() {
  const { t } = useLang();
  const SIZE = 6;
  const [spins, setSpins] = useState(() => Array.from({ length: SIZE * SIZE }, () => (Math.random() < 0.5 ? 1 : -1)));
  const [bonds] = useState(() => {
    const b: number[][] = [];
    // Horizontal bonds
    for (let i = 0; i < SIZE; i++)
      for (let j = 0; j < SIZE - 1; j++)
        b.push([i * SIZE + j, i * SIZE + j + 1, Math.random() < 0.5 ? 1 : -1]);
    // Vertical bonds
    for (let i = 0; i < SIZE - 1; i++)
      for (let j = 0; j < SIZE; j++)
        b.push([i * SIZE + j, (i + 1) * SIZE + j, Math.random() < 0.5 ? 1 : -1]);
    return b;
  });
  const [saEnergy, setSaEnergy] = useState<number | null>(null);
  const [randomSearchEnergy, setRandomSearchEnergy] = useState<number | null>(null);
  const [comparisonStartEnergy, setComparisonStartEnergy] = useState<number | null>(null);

  const calcEnergy = useCallback(
    (s: number[]) =>
      bonds.reduce((e, [i, j, J]) => e - J * s[i] * s[j], 0),
    [bonds]
  );

  const energy = calcEnergy(spins);

  const flipSpin = (idx: number) => {
    const next = [...spins];
    next[idx] = -next[idx];
    setSpins(next);
    setSaEnergy(null);
    setRandomSearchEnergy(null);
    setComparisonStartEnergy(null);
  };

  const randomSearch = () => {
    const trials = 300;
    let bestEnergy = Infinity;

    for (let trial = 0; trial < trials; trial++) {
      const candidate = Array.from(
        { length: SIZE * SIZE },
        () => (Math.random() < 0.5 ? 1 : -1)
      );
      bestEnergy = Math.min(bestEnergy, calcEnergy(candidate));
    }

    setRandomSearchEnergy(bestEnergy);
  };

  const simulatedAnnealing = () => {
    let state = [...spins];
    const startEnergy = calcEnergy(state);
    let temp = 4.0;
    for (let step = 0; step < 5000; step++) {
      const idx = Math.floor(Math.random() * SIZE * SIZE);
      const oldE = calcEnergy(state);
      state[idx] = -state[idx];
      const newE = calcEnergy(state);
      const dE = newE - oldE;
      if (dE > 0 && Math.random() > Math.exp(-dE / temp)) {
        state[idx] = -state[idx];
      }
      temp *= 0.999;
    }
    const finalEnergy = calcEnergy(state);
    setSaEnergy(finalEnergy);
    setComparisonStartEnergy(startEnergy);
    setSpins(state);
  };

  const cellSize = 40;

  return (
    <div className="p-4 rounded-xl border border-border bg-card space-y-3">
      <h3>{t("m5RandomGlass")}</h3>
      <p className="text-xs text-muted-foreground">{t("m5ManualFlip")}</p>

      <svg viewBox={`0 0 ${SIZE * cellSize} ${SIZE * cellSize}`} className="w-full max-w-[280px] mx-auto">
        {/* Bonds */}
        {bonds.map(([i, j, J], idx) => {
          const x1 = (i % SIZE) * cellSize + cellSize / 2;
          const y1 = Math.floor(i / SIZE) * cellSize + cellSize / 2;
          const x2 = (j % SIZE) * cellSize + cellSize / 2;
          const y2 = Math.floor(j / SIZE) * cellSize + cellSize / 2;
          return (
            <line key={idx} x1={x1} y1={y1} x2={x2} y2={y2}
              stroke={J > 0 ? "#3b82f6" : "#ef4444"} strokeWidth={2} opacity={0.4} />
          );
        })}
        {/* Spins */}
        {spins.map((s, idx) => {
          const x = (idx % SIZE) * cellSize + cellSize / 2;
          const y = Math.floor(idx / SIZE) * cellSize + cellSize / 2;
          return (
            <g key={idx} onClick={() => flipSpin(idx)} className="cursor-pointer">
              <circle cx={x} cy={y} r={14} fill={s === 1 ? "#3b82f6" : "#ef4444"} />
              <text x={x} y={y + 5} textAnchor="middle" fill="white" fontSize="12">
                {s === 1 ? "+" : "−"}
              </text>
            </g>
          );
        })}
      </svg>

      <div className="flex items-center justify-between">
        <span className="text-sm">{t("m5EnergyLabel")}: {energy.toFixed(1)}</span>
        <div className="flex gap-2">
          <button onClick={randomSearch} className="px-3 py-1.5 rounded-md bg-muted hover:bg-accent text-sm">
            {t("m5RandomSearch")}
          </button>
          <button onClick={simulatedAnnealing} className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-primary text-primary-foreground">
            <Zap className="w-3.5 h-3.5" />
            <span className="text-sm">{t("m5SimAnneal")}</span>
          </button>
        </div>
      </div>
      {randomSearchEnergy !== null && (
        <p className="text-xs text-muted-foreground">
          {t("m5RandomResult", {
            energy: randomSearchEnergy.toFixed(1),
            trials: 300,
          })}
        </p>
      )}
      {saEnergy !== null && comparisonStartEnergy !== null && (
        <p className="text-xs text-green-600">
          {t("m5SaResult", {
            sa: saEnergy.toFixed(1),
            start: comparisonStartEnergy.toFixed(1),
          })}
        </p>
      )}
    </div>
  );
}

export function Module5() {
  const { t } = useLang();

  return (
    <div className="p-4 max-w-6xl mx-auto">
      <div className="mb-6">
        <h2>{t("m5Title")}</h2>
        <p className="text-sm text-muted-foreground">{t("m5Subtitle")}</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <FrustratedTriangle />
        <SpinGlass />

        {/* Energy Landscape Comparison */}
        <div className="lg:col-span-2 p-4 rounded-xl border border-border bg-card">
          <h3 className="mb-4">{t("m5Landscape")}</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[
              { key: "m5Ferromagnet", desc: t("m5LandscapeDescFerromagnet"), color: "#3b82f6", peaks: [20, 80, 90, 80, 20, 15, 10, 15, 20, 80, 90, 80, 20] },
              { key: "m5OrderedHopfield", desc: t("m5LandscapeDescHopfield"), color: "#8b5cf6", peaks: [60, 20, 60, 80, 25, 70, 80, 30, 60, 70, 20, 60, 80] },
              { key: "m5SpinGlass", desc: t("m5LandscapeDescSpinGlass"), color: "#ef4444", peaks: [45, 55, 35, 60, 40, 55, 38, 58, 42, 52, 48, 55, 40] },
            ].map(({ key, desc, color, peaks }) => (
              <div key={key} className="text-center">
                <p className="text-sm mb-2">{t(key)}</p>
                <svg viewBox="0 0 130 70" className="w-full">
                  <defs>
                    <linearGradient id={`grad-${key}`} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={color} stopOpacity={0.1} />
                      <stop offset="100%" stopColor={color} stopOpacity={0.4} />
                    </linearGradient>
                  </defs>
                  <path
                    d={`M 0 70 ${peaks.map((p, i) => `L ${(i / (peaks.length - 1)) * 130} ${70 - p * 0.7}`).join(" ")} L 130 70 Z`}
                    fill={`url(#grad-${key})`}
                  />
                  <path
                    d={peaks.map((p, i) => `${i === 0 ? "M" : "L"} ${(i / (peaks.length - 1)) * 130} ${70 - p * 0.7}`).join(" ")}
                    fill="none"
                    stroke={color}
                    strokeWidth={2}
                  />
                </svg>
                <p className="text-xs text-muted-foreground mt-1">{desc}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Nobel Note */}
        <div className="lg:col-span-2 p-4 rounded-xl border border-yellow-500/30 bg-yellow-500/5">
          <p className="text-sm">🏆 {t("m5NobelNote")}</p>
        </div>
      </div>
    </div>
  );
}
