import { FeatureKey, FeatureSpec } from "./types";

export const FEATURE_ORDER: FeatureKey[] = [
  "x1",
  "x2",
  "x1_sq",
  "x2_sq",
  "x1x2",
  "sin_x1",
  "sin_x2",
];

export const FEATURE_SPECS: FeatureSpec[] = [
  { key: "x1", labelKey: "m1FeatureX1", thumbnailType: "gradient-x", compute: (x) => x },
  { key: "x2", labelKey: "m1FeatureX2", thumbnailType: "gradient-y", compute: (_, y) => y },
  { key: "x1_sq", labelKey: "m1FeatureX1Sq", thumbnailType: "square-x", compute: (x) => x * x },
  { key: "x2_sq", labelKey: "m1FeatureX2Sq", thumbnailType: "square-y", compute: (_, y) => y * y },
  { key: "x1x2", labelKey: "m1FeatureX1X2", thumbnailType: "product", compute: (x, y) => x * y },
  {
    key: "sin_x1",
    labelKey: "m1FeatureSinX1",
    thumbnailType: "sin-x",
    compute: (x) => Math.sin(Math.PI * 2 * x),
  },
  {
    key: "sin_x2",
    labelKey: "m1FeatureSinX2",
    thumbnailType: "sin-y",
    compute: (_, y) => Math.sin(Math.PI * 2 * y),
  },
];

export function sortFeatureKeys(keys: FeatureKey[]) {
  return FEATURE_ORDER.filter((key) => keys.includes(key));
}

export function getActiveFeatureSpecs(selectedFeatures: FeatureKey[]) {
  return FEATURE_SPECS.filter((spec) => selectedFeatures.includes(spec.key));
}
