import { FeatureSpec, BasePoint, Sample, DatasetKey, ActivationType } from "./types";

export const CLASS_ZERO_COLOR = "#bb6a3c";
export const CLASS_ONE_COLOR = "#2f6fa3";
export const NEUTRAL_COLOR = "#e6ddd0";
export const INK_COLOR = "#1f1a17";
export const PANEL_COLOR = "#f7f1e6";

export function hashString(value: string) {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index++) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function createSeededRandom(seedValue: string) {
  let state = hashString(seedValue) || 1;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export function shuffle<T>(items: T[], rand: () => number) {
  for (let index = items.length - 1; index > 0; index--) {
    const swapIndex = Math.floor(rand() * (index + 1));
    [items[index], items[swapIndex]] = [items[swapIndex], items[index]];
  }
}

export function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

export function activate(value: number, activation: ActivationType) {
  if (activation === "relu") return Math.max(0, value);
  if (activation === "tanh") return Math.tanh(value);
  return 1 / (1 + Math.exp(-value));
}

export function activateDerivativeFromOutput(value: number, activation: ActivationType) {
  if (activation === "relu") return value > 0 ? 1 : 0;
  if (activation === "tanh") return 1 - value * value;
  return value * (1 - value);
}

export function binaryCrossEntropy(probability: number, label: number) {
  const clipped = clamp(probability, 1e-6, 1 - 1e-6);
  return -(label * Math.log(clipped) + (1 - label) * Math.log(1 - clipped));
}

function mixColor(from: [number, number, number], to: [number, number, number], amount: number) {
  const blend = clamp(amount, 0, 1);
  return [
    Math.round(from[0] + (to[0] - from[0]) * blend),
    Math.round(from[1] + (to[1] - from[1]) * blend),
    Math.round(from[2] + (to[2] - from[2]) * blend),
  ] as [number, number, number];
}

function rgbToString(rgb: [number, number, number]) {
  return `rgb(${rgb[0]}, ${rgb[1]}, ${rgb[2]})`;
}

export function divergingColor(value: number) {
  const normalized = clamp(value, -1, 1);
  if (normalized < 0) {
    return rgbToString(mixColor([252, 247, 241], [187, 106, 60], Math.abs(normalized)));
  }
  return rgbToString(mixColor([252, 247, 241], [47, 111, 163], normalized));
}

export function probabilityColor(probability: number) {
  const clipped = clamp(probability, 0, 1);
  if (clipped < 0.5) {
    return rgbToString(mixColor([187, 106, 60], [252, 247, 241], clipped / 0.5));
  }
  return rgbToString(mixColor([252, 247, 241], [47, 111, 163], (clipped - 0.5) / 0.5));
}

export function normalizeSigned(values: number[]) {
  const maxAbs = values.reduce((largest, value) => Math.max(largest, Math.abs(value)), 0);
  if (maxAbs === 0) return values.map(() => 0);
  return values.map((value) => value / maxAbs);
}

export function buildFeatureVector(x: number, y: number, activeFeatures: FeatureSpec[]) {
  return activeFeatures.map((feature) => feature.compute(x, y));
}

export function generateDataset(dataset: DatasetKey): BasePoint[] {
  const rand = createSeededRandom(`physicsml-${dataset}`);
  const points: BasePoint[] = [];
  const count = 220;

  if (dataset === "donut") {
    for (let index = 0; index < count; index++) {
      const angle = rand() * Math.PI * 2;
      const inner = rand() < 0.5;
      const radius = inner ? 0.22 + rand() * 0.12 : 0.55 + rand() * 0.14;
      points.push({
        x: Math.cos(angle) * radius,
        y: Math.sin(angle) * radius,
        label: inner ? 0 : 1,
        split: "train",
      });
    }
  } else if (dataset === "spiral") {
    for (let index = 0; index < count; index++) {
      const cls = index < count / 2 ? 0 : 1;
      const progress = (index % (count / 2)) / (count / 2);
      const angle = progress * Math.PI * 2.3 + cls * Math.PI;
      const radius = 0.08 + progress * 0.78;
      points.push({
        x: Math.cos(angle) * radius + (rand() - 0.5) * 0.07,
        y: Math.sin(angle) * radius + (rand() - 0.5) * 0.07,
        label: cls,
        split: "train",
      });
    }
  } else if (dataset === "xor") {
    for (let index = 0; index < count; index++) {
      const x = rand() * 1.8 - 0.9;
      const y = rand() * 1.8 - 0.9;
      points.push({
        x,
        y,
        label: (x > 0) !== (y > 0) ? 1 : 0,
        split: "train",
      });
    }
  } else {
    for (let index = 0; index < count; index++) {
      const cls = index < count / 2 ? 0 : 1;
      points.push({
        x: (cls === 0 ? -0.45 : 0.45) + (rand() - 0.5) * 0.45,
        y: (rand() - 0.5) * 1.4,
        label: cls,
        split: "train",
      });
    }
  }

  shuffle(points, rand);

  return points.map((point, index) => ({
    ...point,
    split: index < Math.floor(points.length * 0.75) ? "train" : "test",
  }));
}

export class SimpleNN {
  layers: number[];
  weights: number[][][];
  biases: number[][];
  activation: ActivationType;

  constructor(layers: number[], activation: ActivationType, seed: string) {
    this.layers = layers;
    this.activation = activation;
    this.weights = [];
    this.biases = [];

    const rand = createSeededRandom(`network-${seed}`);

    for (let layerIndex = 0; layerIndex < layers.length - 1; layerIndex++) {
      const inSize = layers[layerIndex];
      const outSize = layers[layerIndex + 1];
      const scale = Math.sqrt(2 / Math.max(1, inSize + outSize));
      const layerWeights: number[][] = [];
      const layerBiases: number[] = [];

      for (let neuronIndex = 0; neuronIndex < outSize; neuronIndex++) {
        const row: number[] = [];
        for (let inputIndex = 0; inputIndex < inSize; inputIndex++) {
          row.push((rand() * 2 - 1) * scale);
        }
        layerWeights.push(row);
        layerBiases.push((rand() * 2 - 1) * scale * 0.35);
      }

      this.weights.push(layerWeights);
      this.biases.push(layerBiases);
    }
  }

  forwardDetailed(input: number[]) {
    const activations: number[][] = [input];
    const contributions: number[][][] = [];
    let current = input;

    for (let layerIndex = 0; layerIndex < this.weights.length; layerIndex++) {
      const layerWeights = this.weights[layerIndex];
      const next: number[] = [];
      const layerContributions: number[][] = [];

      for (let neuronIndex = 0; neuronIndex < layerWeights.length; neuronIndex++) {
        let sum = this.biases[layerIndex][neuronIndex];
        const neuronContributions: number[] = [];
        for (let inputIndex = 0; inputIndex < current.length; inputIndex++) {
          const contribution = current[inputIndex] * layerWeights[neuronIndex][inputIndex];
          neuronContributions.push(contribution);
          sum += contribution;
        }
        layerContributions.push(neuronContributions);
        next.push(
          layerIndex === this.weights.length - 1
            ? 1 / (1 + Math.exp(-sum))
            : activate(sum, this.activation)
        );
      }

      contributions.push(layerContributions);
      activations.push(next);
      current = next;
    }

    return {
      activations,
      contributions,
      output: current[0] ?? 0,
    };
  }

  predict(features: number[]) {
    return this.forwardDetailed(features).output;
  }

  evaluateLoss(samples: Sample[]) {
    if (samples.length === 0) return 0;
    let totalLoss = 0;
    for (const sample of samples) {
      totalLoss += binaryCrossEntropy(this.predict(sample.features), sample.label);
    }
    return totalLoss / samples.length;
  }

  trainEpoch(samples: Sample[], learningRate: number) {
    if (samples.length === 0) return 0;
    let totalLoss = 0;

    for (const sample of samples) {
      const details = this.forwardDetailed(sample.features);
      const output = details.output;
      totalLoss += binaryCrossEntropy(output, sample.label);

      const deltas: number[][] = new Array(this.weights.length);
      deltas[this.weights.length - 1] = [output - sample.label];

      for (let layerIndex = this.weights.length - 2; layerIndex >= 0; layerIndex--) {
        const delta: number[] = [];
        for (let neuronIndex = 0; neuronIndex < this.layers[layerIndex + 1]; neuronIndex++) {
          let error = 0;
          for (let nextNeuron = 0; nextNeuron < this.weights[layerIndex + 1].length; nextNeuron++) {
            error +=
              this.weights[layerIndex + 1][nextNeuron][neuronIndex] * deltas[layerIndex + 1][nextNeuron];
          }
          delta.push(
            error *
              activateDerivativeFromOutput(
                details.activations[layerIndex + 1][neuronIndex],
                this.activation
              )
          );
        }
        deltas[layerIndex] = delta;
      }

      for (let layerIndex = 0; layerIndex < this.weights.length; layerIndex++) {
        for (let neuronIndex = 0; neuronIndex < this.weights[layerIndex].length; neuronIndex++) {
          for (let inputIndex = 0; inputIndex < this.weights[layerIndex][neuronIndex].length; inputIndex++) {
            this.weights[layerIndex][neuronIndex][inputIndex] -=
              learningRate * deltas[layerIndex][neuronIndex] * details.activations[layerIndex][inputIndex];
          }
          this.biases[layerIndex][neuronIndex] -= learningRate * deltas[layerIndex][neuronIndex];
        }
      }
    }

    return totalLoss / samples.length;
  }
}

export function buildNodeThumbnail(
  network: SimpleNN,
  activeFeatures: FeatureSpec[],
  layerIndex: number,
  nodeIndex: number,
  resolution: number
) {
  const values: number[] = [];
  for (let py = 0; py < resolution; py++) {
    for (let px = 0; px < resolution; px++) {
      const x = (px / (resolution - 1)) * 2 - 1;
      const y = 1 - (py / (resolution - 1)) * 2;
      const vector = buildFeatureVector(x, y, activeFeatures);
      const details = network.forwardDetailed(vector);
      let value = details.activations[layerIndex]?.[nodeIndex] ?? 0;
      if (layerIndex === network.layers.length - 1) {
        value = value * 2 - 1;
      }
      values.push(value);
    }
  }
  return normalizeSigned(values);
}
