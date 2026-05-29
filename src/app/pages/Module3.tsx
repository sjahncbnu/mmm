import React, { useState, useCallback } from "react";
import { useLang } from "../components/LanguageContext";
import { LineChart, Line, XAxis, YAxis, ResponsiveContainer, ScatterChart, Scatter, ZAxis } from "recharts";
import { Loader2, Play, Zap } from "lucide-react";
import { useCapturedConfigs } from "../components/CapturedConfigsContext";
import { useNavigate } from "react-router";

const TC = 2.269;
const LATTICE = 10;
const INPUT_SIZE = LATTICE * LATTICE; // 100

function metropolisSample(temp: number, steps: number): number[] {
  const n = LATTICE;
  const lat = Array.from({ length: n }, () =>
    Array.from({ length: n }, () => (Math.random() < 0.5 ? 1 : -1))
  );
  for (let s = 0; s < steps; s++) {
    const i = Math.floor(Math.random() * n);
    const j = Math.floor(Math.random() * n);
    const spin = lat[i][j];
    const nb =
      lat[(i + 1) % n][j] + lat[(i - 1 + n) % n][j] +
      lat[i][(j + 1) % n] + lat[i][(j - 1 + n) % n];
    const dE = 2 * spin * nb;
    if (dE <= 0 || Math.random() < Math.exp(-dE / temp)) lat[i][j] = -spin;
  }
  return lat.flat();
}

type Config = { temp: number; spins: number[]; label: number };
type ActivationFn = "relu" | "tanh";

const activate = (x: number, fn: ActivationFn): number =>
  fn === "relu" ? Math.max(0, x) : Math.tanh(x);
const activateDeriv = (output: number, fn: ActivationFn): number =>
  fn === "relu" ? (output > 0 ? 1 : 0) : 1 - output * output;

/** Multi-layer NN for phase classification */
class PhaseNN {
  weights: number[][][]; // weights[layer][toNeuron][fromNeuron]
  biases: number[][];
  layerSizes: number[];
  activationFn: ActivationFn;

  constructor(layerSizes: number[], activationFn: ActivationFn) {
    this.layerSizes = layerSizes;
    this.activationFn = activationFn;
    this.weights = [];
    this.biases = [];
    for (let l = 0; l < layerSizes.length - 1; l++) {
      const fanIn = layerSizes[l];
      const fanOut = layerSizes[l + 1];
      // Xavier-ish init
      const scale = Math.sqrt(2 / (fanIn + fanOut));
      const w: number[][] = [];
      const b: number[] = [];
      for (let j = 0; j < fanOut; j++) {
        const row: number[] = [];
        for (let k = 0; k < fanIn; k++) {
          row.push((Math.random() - 0.5) * 2 * scale);
        }
        w.push(row);
        b.push(0);
      }
      this.weights.push(w);
      this.biases.push(b);
    }
  }

  forward(input: number[]): { activations: number[][]; output: number } {
    const acts: number[][] = [input];
    let current = input;
    for (let l = 0; l < this.weights.length; l++) {
      const next: number[] = [];
      const isLast = l === this.weights.length - 1;
      for (let j = 0; j < this.weights[l].length; j++) {
        let sum = this.biases[l][j];
        for (let k = 0; k < current.length; k++) {
          sum += this.weights[l][j][k] * current[k];
        }
        next.push(isLast ? 1 / (1 + Math.exp(-sum)) : activate(sum, this.activationFn));
      }
      acts.push(next);
      current = next;
    }
    return { activations: acts, output: current[0] };
  }

  train(data: Config[], lr: number): { loss: number; acc: number } {
    let totalLoss = 0;
    let correct = 0;
    for (const d of data) {
      const input = d.spins.map((s) => (s + 1) / 2);
      const { activations: acts, output } = this.forward(input);
      const target = d.label;
      totalLoss += -(target * Math.log(output + 1e-8) + (1 - target) * Math.log(1 - output + 1e-8));
      if ((output > 0.5 ? 1 : 0) === target) correct++;

      // Backprop
      const deltas: number[][] = [];
      deltas.unshift([output - target]); // output delta

      for (let l = this.weights.length - 2; l >= 0; l--) {
        const delta: number[] = [];
        for (let j = 0; j < this.weights[l].length; j++) {
          let err = 0;
          for (let k = 0; k < this.weights[l + 1].length; k++) {
            err += this.weights[l + 1][k][j] * deltas[0][k];
          }
          delta.push(err * activateDeriv(acts[l + 1][j], this.activationFn));
        }
        deltas.unshift(delta);
      }

      // Update
      for (let l = 0; l < this.weights.length; l++) {
        for (let j = 0; j < this.weights[l].length; j++) {
          for (let k = 0; k < this.weights[l][j].length; k++) {
            this.weights[l][j][k] -= lr * deltas[l][j] * acts[l][k];
          }
          this.biases[l][j] -= lr * deltas[l][j];
        }
      }
    }
    return { loss: totalLoss / data.length, acc: correct / data.length };
  }
}

function computeInputInfluenceMap(net: PhaseNN, data: Config[]): number[] {
  const samples =
    data.length > 80 ? data.filter((_, index) => index % Math.ceil(data.length / 80) === 0) : data;
  const influence = Array(INPUT_SIZE).fill(0);

  if (samples.length === 0) return influence;

  for (const d of samples) {
    const baseInput = d.spins.map((s) => (s + 1) / 2);
    const { output: baseOutput } = net.forward(baseInput);

    for (let idx = 0; idx < INPUT_SIZE; idx++) {
      const toggledInput = [...baseInput];
      toggledInput[idx] = 1 - toggledInput[idx];
      const { output: toggledOutput } = net.forward(toggledInput);
      influence[idx] += Math.abs(toggledOutput - baseOutput);
    }
  }

  return influence.map((value) => value / samples.length);
}

export function Module3() {
  const { t } = useLang();
  const { captures } = useCapturedConfigs();
  const navigate = useNavigate();
  const [dataSource, setDataSource] = useState<"generate" | "module2">("generate");
  const [configsPerTemp, setConfigsPerTemp] = useState(20);
  const [tempSteps, setTempSteps] = useState(10);
  const [dataset, setDataset] = useState<Config[]>([]);
  const [generating, setGenerating] = useState(false);

  // Network hyperparameters (matching PRD)
  const [numHiddenLayers, setNumHiddenLayers] = useState(1);
  const [neuronsPerLayer, setNeuronsPerLayer] = useState(20);
  const [activationFn, setActivationFn] = useState<ActivationFn>("relu");
  const [lr, setLr] = useState(0.01);

  const [training, setTraining] = useState(false);
  const [trainHistory, setTrainHistory] = useState<{ id: number; epoch: number; loss: number; acc: number }[]>([]);
  const [predictions, setPredictions] = useState<{ temp: number; pred: number; label: number }[]>([]);
  const [weights, setWeights] = useState<number[] | null>(null);

  // Build layer sizes array: [100, hidden..., 1]
  const buildLayerSizes = useCallback(() => {
    const sizes = [INPUT_SIZE];
    for (let i = 0; i < numHiddenLayers; i++) sizes.push(neuronsPerLayer);
    sizes.push(1);
    return sizes;
  }, [numHiddenLayers, neuronsPerLayer]);

  const resetTrainingOutputs = useCallback(() => {
    setTrainHistory([]);
    setPredictions([]);
    setWeights(null);
    setTraining(false);
  }, []);

  const generateDataset = useCallback(() => {
    setGenerating(true);
    setTimeout(() => {
      const data: Config[] = [];
      const tMin = 1.0, tMax = 4.0;
      for (let ti = 0; ti < tempSteps; ti++) {
        const temp = tMin + (tMax - tMin) * (ti / (tempSteps - 1));
        for (let c = 0; c < configsPerTemp; c++) {
          const spins = metropolisSample(temp, 500);
          data.push({ temp, spins, label: temp < TC ? 0 : 1 });
        }
      }
      setDataset(data);
      resetTrainingOutputs();
      setGenerating(false);
    }, 100);
  }, [configsPerTemp, tempSteps, resetTrainingOutputs]);

  const trainNetwork = useCallback(() => {
    if (dataset.length === 0) return;
    setTraining(true);
    setTrainHistory([]);
    setPredictions([]);
    setWeights(null);
    const layerSizes = buildLayerSizes();
    const net = new PhaseNN(layerSizes, activationFn);

    let epoch = 0;
    const history: { id: number; epoch: number; loss: number; acc: number }[] = [];

    const shuffled = [...dataset].sort(() => Math.random() - 0.5);
    const trainData = shuffled.slice(0, Math.floor(shuffled.length * 0.8));
    const testData = shuffled.slice(Math.floor(shuffled.length * 0.8));

    const step = () => {
      if (epoch >= 50) {
        const preds = dataset.map((d) => {
          const input = d.spins.map((s) => (s + 1) / 2);
          const { output } = net.forward(input);
          return { temp: d.temp, pred: output, label: d.label };
        });
        setPredictions(preds);
        setWeights(computeInputInfluenceMap(net, dataset));
        setTraining(false);
        return;
      }

      const { loss } = net.train(trainData, lr);
      let testCorrect = 0;
      for (const d of testData) {
        const input = d.spins.map((s) => (s + 1) / 2);
        const { output } = net.forward(input);
        if ((output > 0.5 ? 1 : 0) === d.label) testCorrect++;
      }
      const testAcc = testData.length > 0 ? testCorrect / testData.length : 0;
      history.push({ id: epoch, epoch, loss, acc: testAcc });
      setTrainHistory([...history]);
      epoch++;
      requestAnimationFrame(step);
    };
    step();
  }, [dataset, buildLayerSizes, activationFn, lr]);

  const weightColor = (v: number, maxAbs: number) => {
    const norm = v / (maxAbs || 1);
    if (norm > 0) return `rgba(59, 130, 246, ${Math.min(Math.abs(norm), 1)})`;
    return `rgba(239, 68, 68, ${Math.min(Math.abs(norm), 1)})`;
  };

  const maxW = weights ? Math.max(...weights.map(Math.abs)) : 1;

  // Network architecture summary
  const layerSizes = buildLayerSizes();
  const archSummary = layerSizes.join(" → ");

  return (
    <div className="p-4 max-w-6xl mx-auto">
      <div className="mb-6">
        <h2>{t("m3Title")}</h2>
        <p className="text-sm text-muted-foreground">{t("m3Subtitle")}</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Dataset Source */}
        <div className="p-4 rounded-xl border border-border bg-card space-y-3">
          <h3>{t("m3TrainingDatasetTitle")}</h3>
          <p className="text-xs text-muted-foreground italic">
            {t("m3RawSpinNote")}
          </p>

          {/* Source toggle */}
          <div className="flex rounded-lg overflow-hidden border border-border">
            <button
              onClick={() => setDataSource("generate")}
              className={`flex-1 px-3 py-2 text-xs transition-colors ${
                dataSource === "generate"
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted hover:bg-accent"
              }`}
            >
              {t("m3AutoGenerate")}
            </button>
            <button
              onClick={() => setDataSource("module2")}
              className={`flex-1 px-3 py-2 text-xs transition-colors ${
                dataSource === "module2"
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted hover:bg-accent"
              }`}
            >
              {captures.length > 0
                ? t("m3FromModule2Count", { count: captures.length })
                : t("m3FromModule2")}
            </button>
          </div>

          {dataSource === "generate" ? (
            <>
              <label className="text-sm">{t("m3ConfigsPerTemp")}: {configsPerTemp}</label>
              <input type="range" min={5} max={50} value={configsPerTemp} onChange={(e) => setConfigsPerTemp(+e.target.value)} className="w-full accent-primary" />
              <label className="text-sm">{t("m3TempSteps")}: {tempSteps}</label>
              <input type="range" min={5} max={20} value={tempSteps} onChange={(e) => setTempSteps(+e.target.value)} className="w-full accent-primary" />
              <button
                onClick={generateDataset}
                disabled={generating}
                className="flex items-center gap-2 px-4 py-2 rounded-md bg-primary text-primary-foreground disabled:opacity-50"
              >
                {generating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Zap className="w-4 h-4" />}
                <span className="text-sm">
                  {t("m3GenerateWithCount", { count: configsPerTemp * tempSteps })}
                </span>
              </button>
            </>
          ) : (
            <>
              {captures.length === 0 ? (
                <div className="p-4 rounded-lg border border-dashed border-border text-center space-y-2">
                  <p className="text-sm text-muted-foreground">
                    {t("m3NoCaptured")}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {t("m3CaptureInstruction")}
                  </p>
                  <button
                    onClick={() => navigate("/module/2")}
                    className="px-4 py-2 rounded-md bg-primary text-primary-foreground text-sm"
                  >
                    {t("m3GoToModule2")}
                  </button>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-5 gap-1 max-h-40 overflow-auto">
                    {captures.map((cap, i) => (
                      <div key={i} className="text-center">
                        <svg viewBox="0 0 10 10" className="w-full rounded border border-border">
                          {cap.spins.map((row, r) =>
                            row.map((s, c) => (
                              <rect
                                key={`${r}-${c}`}
                                x={c} y={r} width={1} height={1}
                                fill={s === 1 ? "#3b82f6" : "#ef4444"}
                              />
                            ))
                          )}
                        </svg>
                        <span className="text-[8px] text-muted-foreground">T={cap.temp.toFixed(1)}</span>
                      </div>
                    ))}
                  </div>
                  <button
                    onClick={() => {
                      const data: Config[] = captures.map((cap) => ({
                        temp: cap.temp,
                        spins: cap.spins.flat(),
                        label: cap.temp < TC ? 0 : 1,
                      }));
                      setDataset(data);
                      resetTrainingOutputs();
                    }}
                    className="flex items-center gap-2 px-4 py-2 rounded-md bg-primary text-primary-foreground"
                  >
                    <Zap className="w-4 h-4" />
                    <span className="text-sm">
                      {t("m3UseCapturedDataset", { count: captures.length })}
                    </span>
                  </button>
                  {captures.length < 10 && (
                    <p className="text-xs text-amber-500">
                      {t("m3CaptureTip", { count: captures.length })}
                    </p>
                  )}
                </>
              )}
            </>
          )}

          {dataset.length > 0 && (
            <div className="p-2 rounded-lg bg-muted/50 border border-border">
              <p className="text-xs text-muted-foreground">
                ✓ {t("m3ConfigsLoaded", { count: dataset.length })}
                {dataSource === "module2" && (
                  <span>
                    {" "}
                    —{" "}
                    {t("m3OrderedDisorderedBreakdown", {
                      ordered: dataset.filter((d) => d.label === 0).length,
                      disordered: dataset.filter((d) => d.label === 1).length,
                    })}
                  </span>
                )}
              </p>
            </div>
          )}

          {/* Preview (for generated datasets) */}
          {dataset.length > 0 && dataSource === "generate" && (
            <div className="grid grid-cols-5 gap-1 max-h-40 overflow-auto">
              {dataset.slice(0, 20).map((d, i) => (
                <div key={i} className="text-center">
                  <svg viewBox="0 0 10 10" className="w-full rounded border border-border">
                    {Array.from({ length: 10 }).map((_, r) =>
                      Array.from({ length: 10 }).map((_, c) => (
                        <rect
                          key={`${r}-${c}`}
                          x={c} y={r} width={1} height={1}
                          fill={d.spins[r * 10 + c] === 1 ? "#3b82f6" : "#ef4444"}
                        />
                      ))
                    )}
                  </svg>
                  <span className="text-[8px] text-muted-foreground">T={d.temp.toFixed(1)}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Network Builder & Training */}
        <div className="p-4 rounded-xl border border-border bg-card space-y-3">
          <h3>{t("m3BuildNetwork")}</h3>
          <p className="text-xs text-muted-foreground">
            {t("m3InputSummary", { inputs: INPUT_SIZE, size: LATTICE })}
          </p>

          {/* Architecture summary */}
          <div className="px-3 py-2 rounded-lg bg-muted/50 border border-border">
            <p className="text-xs text-muted-foreground">{t("m3ArchitectureLabel")}</p>
            <p className="text-sm font-mono">{archSummary}</p>
          </div>

          {/* Hidden layers */}
          <label className="text-sm">
            {t("m3HiddenLayersLabel", { count: numHiddenLayers })}
          </label>
          <input
            type="range"
            min={1}
            max={3}
            value={numHiddenLayers}
            onChange={(e) => setNumHiddenLayers(+e.target.value)}
            className="w-full accent-primary"
          />
          <div className="flex justify-between text-[10px] text-muted-foreground -mt-1">
            <span>1</span><span>2</span><span>3</span>
          </div>

          {/* Neurons per layer */}
          <label className="text-sm">
            {t("m3NeuronsPerHiddenLabel", { count: neuronsPerLayer })}
          </label>
          <input
            type="range"
            min={5}
            max={50}
            value={neuronsPerLayer}
            onChange={(e) => setNeuronsPerLayer(+e.target.value)}
            className="w-full accent-primary"
          />
          <div className="flex justify-between text-[10px] text-muted-foreground -mt-1">
            <span>5</span><span>25</span><span>50</span>
          </div>

          {/* Activation function */}
          <label className="text-sm">{t("m3ActivationFunctionLabel")}</label>
          <div className="flex gap-2">
            {(["relu", "tanh"] as ActivationFn[]).map((fn) => (
              <button
                key={fn}
                onClick={() => setActivationFn(fn)}
                className={`px-3 py-1.5 rounded-md text-xs transition-colors ${
                  activationFn === fn
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted hover:bg-accent"
                }`}
              >
                {fn === "relu" ? "ReLU" : "tanh"}
              </button>
            ))}
          </div>

          {/* Learning rate */}
          <label className="text-sm">{t("m3LearningRateLabel", { value: lr.toFixed(3) })}</label>
          <input
            type="range"
            min={0.001}
            max={0.1}
            step={0.001}
            value={lr}
            onChange={(e) => setLr(+e.target.value)}
            className="w-full accent-primary"
          />
          <div className="flex justify-between text-[10px] text-muted-foreground -mt-1">
            <span>0.001</span><span>0.05</span><span>0.1</span>
          </div>

          {/* Train button */}
          <button
            onClick={trainNetwork}
            disabled={dataset.length === 0 || training}
            className="flex items-center gap-2 px-4 py-2 rounded-md bg-primary text-primary-foreground disabled:opacity-50"
          >
            {training ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
            <span className="text-sm">{t("m3TrainBtn")}</span>
          </button>

          {/* Training curves */}
          {trainHistory.length > 0 && (
            <div className="h-40">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={trainHistory}>
                  <XAxis dataKey="epoch" tick={{ fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 10 }} />
                  <Line type="monotone" dataKey="loss" stroke="#ef4444" dot={false} strokeWidth={1.5} name="Loss" />
                  <Line type="monotone" dataKey="acc" stroke="#22c55e" dot={false} strokeWidth={1.5} name="Accuracy" />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
          {trainHistory.length > 0 && (
            <div className="flex gap-4 text-xs">
              <span className="text-red-500">
                {t("m1Loss")}: {trainHistory[trainHistory.length - 1]?.loss.toFixed(3)}
              </span>
              <span className="text-green-500">{t("m3Accuracy")}: {(trainHistory[trainHistory.length - 1]?.acc * 100).toFixed(1)}%</span>
            </div>
          )}
        </div>

        {/* Phase Diagram */}
        {predictions.length > 0 && (
          <div className="p-4 rounded-xl border border-border bg-card space-y-3">
            <h3>{t("m3PhaseDiagramTitle")}</h3>
            <div className="h-48">
              <ResponsiveContainer width="100%" height="100%">
                <ScatterChart>
                  <XAxis
                    dataKey="temp"
                    name="Temperature"
                    type="number"
                    domain={[1, 4]}
                    ticks={[1, 1.5, 2, 2.5, 3, 3.5, 4]}
                    tickFormatter={(v: number) => v.toFixed(1)}
                    tick={{ fontSize: 10 }}
                  />
                  <YAxis dataKey="pred" name="P(disordered)" type="number" tick={{ fontSize: 10 }} domain={[0, 1]} />
                  <ZAxis range={[20, 20]} />
                  <Scatter
                    data={predictions}
                    fill="#8884d8"
                    shape={(props: any) => {
                      const { cx, cy, payload } = props;
                      return (
                        <circle
                          cx={cx}
                          cy={cy}
                          r={3}
                          fill={payload.pred > 0.5 ? "#ef4444" : "#3b82f6"}
                          opacity={0.7}
                        />
                      );
                    }}
                  />
                </ScatterChart>
              </ResponsiveContainer>
            </div>
            <div className="flex items-center gap-4 text-xs text-muted-foreground">
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-blue-500" /> {t("m3LegendOrdered")}</span>
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-red-500" /> {t("m3LegendDisordered")}</span>
              <span>{t("m3TcApprox")}</span>
            </div>
          </div>
        )}

        {/* Weight Inspector */}
        {weights && (
          <div className="p-4 rounded-xl border border-border bg-card space-y-3">
            <h3>{t("m3WeightInspector")}</h3>
            <div className="grid grid-cols-2 gap-4">
              <div className="text-center">
                <p className="text-xs text-muted-foreground mb-2">{t("m3WhatNetworkLearned")}</p>
                <svg viewBox="0 0 10 10" className="w-full max-w-[160px] mx-auto rounded border border-border">
                  {Array.from({ length: 10 }).map((_, r) =>
                    Array.from({ length: 10 }).map((_, c) => (
                      <rect
                        key={`${r}-${c}`}
                        x={c} y={r} width={1} height={1}
                        fill={weightColor(weights[r * 10 + c], maxW)}
                      />
                    ))
                  )}
                </svg>
                <p className="text-[9px] text-muted-foreground mt-1">{t("m3InfluenceMapNote")}</p>
              </div>
              <div className="text-center">
                <p className="text-xs text-muted-foreground mb-2">{t("m3WhatPhysicistKnows")}</p>
                <svg viewBox="0 0 10 10" className="w-full max-w-[160px] mx-auto rounded border border-border">
                  {Array.from({ length: 10 }).map((_, r) =>
                    Array.from({ length: 10 }).map((_, c) => (
                      <rect
                        key={`${r}-${c}`}
                        x={c} y={r} width={1} height={1}
                        fill="rgba(59, 130, 246, 0.6)"
                      />
                    ))
                  )}
                </svg>
                <p className="text-[9px] text-muted-foreground mt-1">{t("m3UniformMagnetizationNote")}</p>
              </div>
            </div>
            <div className="p-3 rounded-lg bg-purple-500/10 border border-purple-500/30">
              <p className="text-sm italic">💡 {t("m3Reflection")}</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
