export type DatasetKey = "donut" | "spiral" | "xor" | "linear";
export type ActivationType = "relu" | "tanh" | "sigmoid";
export type FeatureKey =
  | "x1"
  | "x2"
  | "x1_sq"
  | "x2_sq"
  | "x1x2"
  | "sin_x1"
  | "sin_x2";
export type SplitType = "train" | "test";
export type ThumbnailType =
  | "gradient-x"
  | "gradient-y"
  | "square-x"
  | "square-y"
  | "product"
  | "sin-x"
  | "sin-y";

export type ChallengeState = { A: boolean; B: boolean; C: boolean };

export type BasePoint = {
  x: number;
  y: number;
  label: number;
  split: SplitType;
};

export type Sample = BasePoint & {
  features: number[];
};

export type LossMetrics = {
  epoch: number;
  trainLoss: number;
  testLoss: number;
};

export type SelectedInspection = {
  pointIndex: number;
  point: Sample;
  activations: number[][];
  contributions: number[][][];
} | null;

export type FeatureSpec = {
  key: FeatureKey;
  labelKey: string;
  thumbnailType: ThumbnailType;
  compute: (x: number, y: number) => number;
};

export const CHALLENGE_STORAGE_KEY = "physicsml-m1-challenges";
export const REFLECTION_STORAGE_KEY = "physicsml-m1-reflection";
