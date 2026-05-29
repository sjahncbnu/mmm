import React, { useState, useCallback, useMemo } from "react";
import { useLang } from "../components/LanguageContext";
import { LineChart, Line, XAxis, YAxis, ResponsiveContainer } from "recharts";
import { Eraser, Brain, Volume2, RotateCcw } from "lucide-react";

const N = 8;
const NN = N * N;
const TOY_N = 4;

function emptyGrid(): number[] {
  return Array(NN).fill(-1);
}

function emptyToyGrid(): number[] {
  return Array(TOY_N).fill(-1);
}

function computeWeights(patterns: number[][]): number[][] {
  if (patterns.length === 0) return [];
  const size = patterns[0].length;
  const w = Array.from({ length: size }, () => Array(size).fill(0));
  for (const p of patterns) {
    for (let i = 0; i < size; i++) {
      for (let j = 0; j < size; j++) {
        if (i !== j) w[i][j] += p[i] * p[j];
      }
    }
  }
  return w;
}

function hopfieldEnergy(state: number[], weights: number[][]): number {
  let e = 0;
  for (let i = 0; i < state.length; i++)
    for (let j = i + 1; j < state.length; j++)
      e -= weights[i][j] * state[i] * state[j];
  return e;
}

function hopfieldStep(state: number[], weights: number[][]): { newState: number[]; changed: number[] } {
  const newState = [...state];
  const changed: number[] = [];
  const order = Array.from({ length: state.length }, (_, i) => i).sort(() => Math.random() - 0.5);
  for (const i of order) {
    let h = 0;
    for (let j = 0; j < state.length; j++) h += weights[i][j] * newState[j];
    const newVal = h >= 0 ? 1 : -1;
    if (newVal !== newState[i]) {
      changed.push(i);
      newState[i] = newVal;
    }
  }
  return { newState, changed };
}

function addNoise(pattern: number[], level: number): number[] {
  return pattern.map((s) => (Math.random() < level ? -s : s));
}

function patternsMatch(a: number[], b: number[]): boolean {
  let match = 0;
  for (let i = 0; i < a.length; i++) if (a[i] === b[i]) match++;
  return match / a.length > 0.9;
}

function toyStateLabel(state: number[]): string {
  return state.map((value) => (value === 1 ? "1" : "0")).join("");
}

function toyIndexToState(index: number): number[] {
  return Array.from({ length: TOY_N }, (_, bit) => (((index >> (TOY_N - bit - 1)) & 1) === 1 ? 1 : -1));
}

function toyProjectState(state: number[], energy: number, minEnergy: number, maxEnergy: number) {
  const x =
    160 +
    state[0] * 52 +
    state[1] * 18 +
    state[2] * -18 +
    state[3] * -52;
  const ridge = state[0] * 8 - state[1] * 14 + state[2] * 14 - state[3] * 8;
  const span = Math.max(1, maxEnergy - minEnergy);
  const normalized = (energy - minEnergy) / span;
  const y = 140 - (1 - normalized) * 88 + ridge;
  return { x, y };
}

export function Module4() {
  const { t } = useLang();
  const [currentPattern, setCurrentPattern] = useState<number[]>(emptyGrid());
  const [storedPatterns, setStoredPatterns] = useState<number[][]>([]);
  const [weights, setWeights] = useState<number[][]>([]);
  const [noiseLevel, setNoiseLevel] = useState(0.2);
  const [energyTrace, setEnergyTrace] = useState<{ step: number; energy: number }[]>([]);
  const [recallResult, setRecallResult] = useState<string | null>(null);
  const [drawing, setDrawing] = useState(false);
  const [changedCells, setChangedCells] = useState<Set<number>>(new Set());
  const [toyPattern, setToyPattern] = useState<number[]>(emptyToyGrid());
  const [toyPatterns, setToyPatterns] = useState<number[][]>([]);
  const [toyRecallPath, setToyRecallPath] = useState<number[][]>([]);
  const patternLimitReached = storedPatterns.length >= 5;
  const toyPatternLimitReached = toyPatterns.length >= 2;

  const handleCellClick = (idx: number) => {
    const next = [...currentPattern];
    next[idx] = next[idx] === 1 ? -1 : 1;
    setCurrentPattern(next);
    setRecallResult(null);
  };

  const handleMouseDown = (idx: number) => {
    setDrawing(true);
    handleCellClick(idx);
  };

  const handleMouseEnter = (idx: number) => {
    if (drawing) {
      const next = [...currentPattern];
      next[idx] = 1;
      setCurrentPattern(next);
    }
  };

  const memorize = () => {
    if (patternLimitReached) return;
    const newPatterns = [...storedPatterns, [...currentPattern]];
    setStoredPatterns(newPatterns);
    setWeights(computeWeights(newPatterns));
    setCurrentPattern(emptyGrid());
    setRecallResult(null);
    setChangedCells(new Set());
    setEnergyTrace([]);
  };

  const applyNoise = () => {
    if (storedPatterns.length === 0) return;
    const last = storedPatterns[storedPatterns.length - 1];
    setCurrentPattern(addNoise(last, noiseLevel));
    setRecallResult(null);
    setEnergyTrace([]);
    setChangedCells(new Set());
  };

  const recall = useCallback(() => {
    if (weights.length === 0) return;
    let state = [...currentPattern];
    const trace: { step: number; energy: number }[] = [
      { step: 0, energy: hopfieldEnergy(state, weights) },
    ];
    const allChanged = new Set<number>();

    for (let step = 1; step <= 20; step++) {
      const { newState, changed } = hopfieldStep(state, weights);
      changed.forEach((c) => allChanged.add(c));
      state = newState;
      trace.push({ step, energy: hopfieldEnergy(state, weights) });
      if (changed.length === 0) break;
    }

    setCurrentPattern(state);
    setEnergyTrace(trace);
    setChangedCells(allChanged);

    const matched = storedPatterns.some((p) => patternsMatch(state, p));
    setRecallResult(matched ? "converged" : "spurious");
  }, [currentPattern, weights, storedPatterns]);

  const storeToyPattern = () => {
    if (toyPatternLimitReached) return;
    setToyPatterns((prev) => [...prev, [...toyPattern]]);
    setToyPattern(emptyToyGrid());
    setToyRecallPath([]);
  };

  const toyWeights = useMemo(() => computeWeights(toyPatterns), [toyPatterns]);
  const toyStates = useMemo(() => Array.from({ length: 2 ** TOY_N }, (_, index) => toyIndexToState(index)), []);
  const toyLandscape = useMemo(() => {
    const entries = toyStates.map((state) => ({
      state,
      label: toyStateLabel(state),
      energy: toyWeights.length > 0 ? hopfieldEnergy(state, toyWeights) : 0,
    }));
    const energies = entries.map((entry) => entry.energy);
    const minEnergy = energies.length > 0 ? Math.min(...energies) : 0;
    const maxEnergy = energies.length > 0 ? Math.max(...energies) : 1;
    return entries.map((entry) => ({
      ...entry,
      ...toyProjectState(entry.state, entry.energy, minEnergy, maxEnergy),
      stored: toyPatterns.some((pattern) => toyStateLabel(pattern) === entry.label),
    }));
  }, [toyPatterns, toyStates, toyWeights]);

  const toyPointLookup = useMemo(
    () => new Map(toyLandscape.map((entry) => [entry.label, entry])),
    [toyLandscape]
  );

  const runToyRecall = useCallback(
    (startState: number[]) => {
      if (toyWeights.length === 0) return;
      let state = [...startState];
      const path = [[...state]];
      const seen = new Set([toyStateLabel(state)]);

      for (let step = 0; step < 8; step++) {
        const { newState, changed } = hopfieldStep(state, toyWeights);
        const label = toyStateLabel(newState);
        if (changed.length === 0 || seen.has(label)) {
          path.push([...newState]);
          break;
        }
        path.push([...newState]);
        seen.add(label);
        state = newState;
      }

      setToyRecallPath(path);
    },
    [toyWeights]
  );

  const toyPathPoints = toyRecallPath
    .map((state) => toyPointLookup.get(toyStateLabel(state)))
    .filter((point): point is NonNullable<typeof point> => Boolean(point));
  const toyFinalLabel = toyRecallPath.length > 0 ? toyStateLabel(toyRecallPath[toyRecallPath.length - 1]) : null;

  return (
    <div className="p-4 max-w-6xl mx-auto">
      <div className="mb-6">
        <h2>{t("m4Title")}</h2>
        <p className="text-sm text-muted-foreground">{t("m4Subtitle")}</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Drawing Grid */}
        <div className="space-y-4">
          <div className="p-4 rounded-xl border border-border bg-card">
            <p className="text-sm mb-3">{t("m4Draw")}</p>
            <div
              className="grid gap-0.5 mx-auto"
              style={{
                gridTemplateColumns: `repeat(${N}, 1fr)`,
                maxWidth: 280,
              }}
              onMouseUp={() => setDrawing(false)}
              onMouseLeave={() => setDrawing(false)}
            >
              {currentPattern.map((val, idx) => (
                <div
                  key={idx}
                  onMouseDown={() => handleMouseDown(idx)}
                  onMouseEnter={() => handleMouseEnter(idx)}
                  className={`aspect-square rounded-sm cursor-pointer transition-colors select-none ${
                    val === 1 ? "bg-foreground" : "bg-muted"
                  } ${changedCells.has(idx) ? "ring-2 ring-yellow-400" : ""}`}
                />
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              onClick={memorize}
              disabled={patternLimitReached}
              className="flex items-center gap-1.5 px-3 py-2 rounded-md bg-primary text-primary-foreground disabled:opacity-50"
            >
              <Brain className="w-3.5 h-3.5" />
              <span className="text-sm">{t("m4Memorize")}</span>
            </button>
            <button onClick={applyNoise} className="flex items-center gap-1.5 px-3 py-2 rounded-md bg-muted hover:bg-accent" disabled={storedPatterns.length === 0}>
              <Volume2 className="w-3.5 h-3.5" />
              <span className="text-sm">{t("m4AddNoise")}</span>
            </button>
            <button onClick={recall} className="flex items-center gap-1.5 px-3 py-2 rounded-md bg-green-600 text-white" disabled={weights.length === 0}>
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="text-sm">{t("m4Recall")}</span>
            </button>
            <button onClick={() => { setCurrentPattern(emptyGrid()); setChangedCells(new Set()); setRecallResult(null); setEnergyTrace([]); }} className="flex items-center gap-1.5 px-3 py-2 rounded-md bg-muted hover:bg-accent">
              <Eraser className="w-3.5 h-3.5" />
              <span className="text-sm">{t("m4Clear")}</span>
            </button>
          </div>

          <div className="space-y-2">
            <label className="text-sm">{t("m4NoiseLevel")}: {(noiseLevel * 100).toFixed(0)}%</label>
            <input type="range" min={0} max={0.5} step={0.05} value={noiseLevel} onChange={(e) => setNoiseLevel(+e.target.value)} className="w-full accent-primary" />
          </div>

          {recallResult && (
            <div className={`p-3 rounded-lg border text-sm ${
              recallResult === "converged"
                ? "bg-green-500/10 border-green-500/30 text-green-700"
                : "bg-orange-500/10 border-orange-500/30 text-orange-700"
            }`}>
              {recallResult === "converged" ? `✓ ${t("m4Converged")}` : `⚠ ${t("m4SpuriousWarning")}`}
            </div>
          )}
        </div>

        {/* Stored Patterns + Weight Matrix */}
        <div className="space-y-4">
          <div className="p-4 rounded-xl border border-border bg-card">
            <h4 className="mb-3">{t("m4StoredPatterns")} ({storedPatterns.length}/5)</h4>
            {storedPatterns.length === 0 ? (
              <p className="text-sm text-muted-foreground">{t("m4StoredPatternsEmpty")}</p>
            ) : (
              <div className="grid grid-cols-3 gap-2">
                {storedPatterns.map((p, pi) => (
                  <div key={pi} className="aspect-square rounded border border-border overflow-hidden">
                    <svg viewBox={`0 0 ${N} ${N}`} className="w-full h-full">
                      {p.map((v, i) => (
                        <rect
                          key={i}
                          x={i % N}
                          y={Math.floor(i / N)}
                          width={1}
                          height={1}
                          fill={v === 1 ? "var(--foreground)" : "var(--muted)"}
                        />
                      ))}
                    </svg>
                  </div>
                ))}
              </div>
            )}
            {patternLimitReached && (
              <p className="mt-3 text-xs text-amber-600">{t("m4PatternLimitReached")}</p>
            )}
          </div>

          {/* Weight Matrix Heatmap */}
          {weights.length > 0 && (
            <div className="p-4 rounded-xl border border-border bg-card">
              <h4 className="mb-2">{t("m4WeightMatrixTitle")}</h4>
              <svg viewBox={`0 0 ${NN} ${NN}`} className="w-full aspect-square rounded border border-border">
                {weights.map((row, i) =>
                  row.map((w, j) => {
                    const maxW = storedPatterns.length;
                    const norm = w / (maxW || 1);
                    const color = norm > 0 ? `rgba(59,130,246,${Math.min(Math.abs(norm), 1)})` : `rgba(239,68,68,${Math.min(Math.abs(norm), 1)})`;
                    return <rect key={`${i}-${j}`} x={j} y={i} width={1} height={1} fill={color} />;
                  })
                )}
              </svg>
            </div>
          )}
        </div>

        {/* Energy Trace + Explanation */}
        <div className="space-y-4">
          {energyTrace.length > 0 && (
            <div className="p-4 rounded-xl border border-border bg-card">
              <h4 className="mb-2">{t("m4EnergyTrace")} vs {t("m4Step")}</h4>
              <div className="h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={energyTrace}>
                    <XAxis dataKey="step" tick={{ fontSize: 10 }} />
                    <YAxis tick={{ fontSize: 10 }} />
                    <Line type="monotone" dataKey="energy" stroke="#8b5cf6" strokeWidth={2} dot />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          <div className="p-4 rounded-xl border border-border bg-card">
            <p className="text-sm italic text-muted-foreground">💡 {t("m4HebbianNote")}</p>
          </div>

          <div className="p-4 rounded-xl border border-border bg-card space-y-2">
            <h4>{t("m4HowItWorksTitle")}</h4>
            <div className="text-sm text-muted-foreground space-y-1">
              <p>1. {t("m4HowItWorksStep1")}</p>
              <p>2. {t("m4HowItWorksStep2")}</p>
              <p>3. {t("m4HowItWorksStep3")}</p>
              <p>4. {t("m4HowItWorksStep4")}</p>
              <p className="mt-2">{t("m4HowItWorksValley")}</p>
            </div>
          </div>

          <div className="p-4 rounded-xl border border-border bg-card space-y-4">
            <div>
              <h4>{t("m4ToyTitle")}</h4>
              <p className="text-xs text-muted-foreground mt-1">{t("m4ToyDesc")}</p>
            </div>

            <div className="grid grid-cols-1 gap-4">
              <div className="space-y-3">
                <div>
                  <p className="text-sm mb-2">{t("m4ToyCurrentPattern")}</p>
                  <div className="grid grid-cols-2 gap-1 max-w-24">
                    {toyPattern.map((value, index) => (
                      <button
                        key={index}
                        type="button"
                        onClick={() =>
                          setToyPattern((prev) => {
                            const next = [...prev];
                            next[index] = next[index] === 1 ? -1 : 1;
                            return next;
                          })
                        }
                        className={`aspect-square rounded-md border ${
                          value === 1 ? "bg-foreground border-foreground" : "bg-muted border-border"
                        }`}
                      />
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={storeToyPattern}
                    disabled={toyPatternLimitReached}
                    className="px-3 py-2 rounded-md bg-primary text-primary-foreground text-sm disabled:opacity-50"
                  >
                    {t("m4ToyStore")}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setToyPatterns([]);
                      setToyRecallPath([]);
                    }}
                    className="px-3 py-2 rounded-md bg-muted hover:bg-accent text-sm"
                  >
                    {t("m4ToyClearStored")}
                  </button>
                </div>

                <div className="text-xs text-muted-foreground space-y-1">
                  <p>{t("m4ToyStoredPatterns")}: {toyPatterns.map((pattern) => toyStateLabel(pattern)).join(", ") || "-"}</p>
                  <p>{t("m4ToyClickState")}</p>
                  {toyPatternLimitReached && <p className="text-amber-600">{t("m4ToyPatternLimit")}</p>}
                  {toyFinalLabel && <p>{t("m4ToyRecallPath")}: {toyRecallPath.map((state) => toyStateLabel(state)).join(" -> ")}</p>}
                </div>
              </div>

              {toyPatterns.length === 0 ? (
                <p className="text-xs text-muted-foreground">{t("m4ToyNoStored")}</p>
              ) : (
                <svg viewBox="0 0 320 170" className="w-full rounded-lg border border-border bg-muted/20">
                  <line x1="24" y1="148" x2="296" y2="148" stroke="var(--border)" strokeDasharray="4 4" />
                  {toyPathPoints.length > 1 && (
                    <polyline
                      fill="none"
                      stroke="#f97316"
                      strokeWidth={3}
                      points={toyPathPoints.map((point) => `${point.x},${point.y}`).join(" ")}
                    />
                  )}
                  {toyLandscape.map((entry) => {
                    const isActive = toyRecallPath.some((state) => toyStateLabel(state) === entry.label);
                    const isFinal = toyFinalLabel === entry.label;
                    return (
                      <g
                        key={entry.label}
                        className="cursor-pointer"
                        onClick={() => runToyRecall(entry.state)}
                      >
                        <circle
                          cx={entry.x}
                          cy={entry.y}
                          r={isFinal ? 11 : entry.stored ? 9 : 7}
                          fill={isFinal ? "#f97316" : entry.stored ? "#2563eb" : "#94a3b8"}
                          opacity={isActive || entry.stored ? 1 : 0.85}
                        />
                        <text
                          x={entry.x}
                          y={entry.y - 14}
                          textAnchor="middle"
                          fontSize="10"
                          fill="var(--muted-foreground)"
                        >
                          {entry.label}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
