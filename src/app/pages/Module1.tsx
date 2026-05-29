import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLang } from "../components/LanguageContext";
import { CoachPanel, FeatureRail, NetworkStage, OutputPanel } from "./module1/components";
import { FEATURE_SPECS, getActiveFeatureSpecs, sortFeatureKeys } from "./module1/features";
import { buildFeatureVector, generateDataset, SimpleNN } from "./module1/network";
import {
  ActivationType,
  BasePoint,
  ChallengeState,
  CHALLENGE_STORAGE_KEY,
  DatasetKey,
  FeatureKey,
  LossMetrics,
  REFLECTION_STORAGE_KEY,
  Sample,
  SelectedInspection,
} from "./module1/types";

// Scientific Editorial Physics Playground
const pageTexture = {
  backgroundImage: [
    "radial-gradient(circle at top left, rgba(255,255,255,0.86), transparent 26%)",
    "radial-gradient(circle at top right, rgba(47,111,163,0.05), transparent 18%)",
    "linear-gradient(180deg, #f6f0e4 0%, #efe7d8 100%)",
  ].join(", "),
};

const headingFont = '"Iowan Old Style", "Palatino Linotype", "Book Antiqua", Georgia, serif';
const bodyFont =
  '"ui-sans-serif", "SF Pro Text", "Segoe UI", "Helvetica Neue", Arial, system-ui, sans-serif';

function loadChallengeState(): ChallengeState {
  try {
    const saved = localStorage.getItem(CHALLENGE_STORAGE_KEY);
    if (!saved) return { A: false, B: false, C: false };
    const parsed = JSON.parse(saved);
    return {
      A: Boolean(parsed?.A),
      B: Boolean(parsed?.B),
      C: Boolean(parsed?.C),
    };
  } catch {
    return { A: false, B: false, C: false };
  }
}

export function Module1() {
  const { t } = useLang();
  const [dataset, setDataset] = useState<DatasetKey>("donut");
  const [selectedFeatures, setSelectedFeatures] = useState<FeatureKey[]>(["x1", "x2"]);
  const [hiddenLayerSizes, setHiddenLayerSizes] = useState<number[]>([4]);
  const [learningRate, setLearningRate] = useState(0.03);
  const [activation, setActivation] = useState<ActivationType>("tanh");
  const [basePoints, setBasePoints] = useState<BasePoint[]>(() => generateDataset("donut"));
  const [training, setTraining] = useState(false);
  const [epoch, setEpoch] = useState(0);
  const [trainLoss, setTrainLoss] = useState(0);
  const [testLoss, setTestLoss] = useState(0);
  const [lossHistory, setLossHistory] = useState<LossMetrics[]>([]);
  const [selectedPointIndex, setSelectedPointIndex] = useState<number | null>(null);
  const [selectedInspection, setSelectedInspection] = useState<SelectedInspection>(null);
  const [reflection, setReflection] = useState(() => localStorage.getItem(REFLECTION_STORAGE_KEY) ?? "");
  const [challengeState, setChallengeState] = useState<ChallengeState>(() => loadChallengeState());
  const [networkRevision, setNetworkRevision] = useState(0);

  const networkRef = useRef<SimpleNN | null>(null);
  const animationRef = useRef<number>(0);
  const epochRef = useRef(0);
  const revisionRef = useRef(0);

  const activeFeatures = useMemo(
    () => getActiveFeatureSpecs(selectedFeatures),
    [selectedFeatures]
  );

  const samples = useMemo<Sample[]>(
    () =>
      basePoints.map((point) => ({
        ...point,
        features: buildFeatureVector(point.x, point.y, activeFeatures),
      })),
    [activeFeatures, basePoints]
  );

  const trainSamples = useMemo(
    () => samples.filter((sample) => sample.split === "train"),
    [samples]
  );
  const testSamples = useMemo(
    () => samples.filter((sample) => sample.split === "test"),
    [samples]
  );

  const stopTraining = useCallback(() => {
    setTraining(false);
    cancelAnimationFrame(animationRef.current);
  }, []);

  const rebuildNetwork = useCallback(() => {
    const layers = [Math.max(activeFeatures.length, 1), ...hiddenLayerSizes, 1];
    const seed = [dataset, selectedFeatures.join(","), hiddenLayerSizes.join(","), activation].join("|");
    const nextNetwork = new SimpleNN(layers, activation, seed);
    networkRef.current = nextNetwork;
    epochRef.current = 0;
    revisionRef.current += 1;

    const nextTrainLoss = nextNetwork.evaluateLoss(trainSamples);
    const nextTestLoss = nextNetwork.evaluateLoss(testSamples);

    setEpoch(0);
    setTrainLoss(nextTrainLoss);
    setTestLoss(nextTestLoss);
    setLossHistory([{ epoch: 0, trainLoss: nextTrainLoss, testLoss: nextTestLoss }]);
    setNetworkRevision(revisionRef.current);
  }, [activation, activeFeatures.length, dataset, hiddenLayerSizes, selectedFeatures, testSamples, trainSamples]);

  useEffect(() => {
    stopTraining();
    rebuildNetwork();
  }, [rebuildNetwork, stopTraining]);

  useEffect(() => {
    return () => cancelAnimationFrame(animationRef.current);
  }, []);

  useEffect(() => {
    localStorage.setItem(REFLECTION_STORAGE_KEY, reflection);
  }, [reflection]);

  useEffect(() => {
    localStorage.setItem(CHALLENGE_STORAGE_KEY, JSON.stringify(challengeState));
  }, [challengeState]);

  useEffect(() => {
    if (selectedPointIndex === null || !networkRef.current || !samples[selectedPointIndex]) {
      setSelectedInspection(null);
      return;
    }

    const point = samples[selectedPointIndex];
    const details = networkRef.current.forwardDetailed(point.features);
    setSelectedInspection({
      pointIndex: selectedPointIndex,
      point,
      activations: details.activations,
      contributions: details.contributions,
    });
  }, [epoch, networkRevision, samples, selectedPointIndex]);

  const liveChallengeState: ChallengeState = {
    A: dataset === "donut" && hiddenLayerSizes.length >= 1 && testLoss > 0 && testLoss < 0.23,
    B:
      dataset === "spiral" &&
      hiddenLayerSizes.length >= 1 &&
      Math.max(...hiddenLayerSizes, 0) >= 5 &&
      testLoss > 0 &&
      testLoss < 0.36,
    C: learningRate !== 0.03 && epoch >= 20 && trainLoss > 0 && trainLoss < 0.3,
  };

  useEffect(() => {
    setChallengeState((previous) => {
      const next = {
        A: previous.A || liveChallengeState.A,
        B: previous.B || liveChallengeState.B,
        C: previous.C || liveChallengeState.C,
      };
      if (next.A === previous.A && next.B === previous.B && next.C === previous.C) {
        return previous;
      }
      return next;
    });
  }, [liveChallengeState.A, liveChallengeState.B, liveChallengeState.C]);

  const runEpoch = useCallback(() => {
    if (!networkRef.current) return null;
    const nextTrainLoss = networkRef.current.trainEpoch(trainSamples, learningRate);
    const nextTestLoss = networkRef.current.evaluateLoss(testSamples);
    epochRef.current += 1;
    return { epoch: epochRef.current, trainLoss: nextTrainLoss, testLoss: nextTestLoss };
  }, [learningRate, testSamples, trainSamples]);

  useEffect(() => {
    if (!training) return;

    const frame = () => {
      let latest = null as null | { epoch: number; trainLoss: number; testLoss: number };
      for (let step = 0; step < 2; step++) {
        latest = runEpoch();
      }

      if (latest) {
        setEpoch(latest.epoch);
        setTrainLoss(latest.trainLoss);
        setTestLoss(latest.testLoss);
        setLossHistory((previous) => [
          ...previous.slice(-89),
          { epoch: latest.epoch, trainLoss: latest.trainLoss, testLoss: latest.testLoss },
        ]);
      }

      animationRef.current = requestAnimationFrame(frame);
    };

    animationRef.current = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(animationRef.current);
  }, [runEpoch, training]);

  const handleReset = useCallback(() => {
    stopTraining();
    rebuildNetwork();
  }, [rebuildNetwork, stopTraining]);

  const handleDatasetChange = useCallback(
    (nextDataset: DatasetKey) => {
      stopTraining();
      setDataset(nextDataset);
      setSelectedPointIndex(null);
      setBasePoints(generateDataset(nextDataset));
    },
    [stopTraining]
  );

  const handleFeatureToggle = useCallback((key: FeatureKey) => {
    setSelectedFeatures((previous) => {
      if (previous.includes(key)) {
        if (previous.length === 1) return previous;
        return previous.filter((item) => item !== key);
      }
      return sortFeatureKeys([...previous, key]);
    });
  }, []);

  const handleLayerSizeChange = useCallback((layerIndex: number, delta: 1 | -1) => {
    setHiddenLayerSizes((previous) =>
      previous.map((size, index) =>
        index === layerIndex ? Math.max(1, Math.min(8, size + delta)) : size
      )
    );
  }, []);

  const datasetLabels: Record<DatasetKey, string> = {
    donut: t("m1DatasetDonut"),
    spiral: t("m1DatasetSpiral"),
    xor: t("m1DatasetXor"),
    linear: t("m1DatasetLinear"),
  };

  return (
    <div className="min-h-full" style={pageTexture}>
      <div className="mx-auto max-w-[1600px] px-4 py-5 md:px-5 md:py-6">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-[42rem]">
            <p
              className="text-[11px] uppercase tracking-[0.28em] text-black/42"
              style={{ fontFamily: bodyFont }}
            >
              {t("module")} 1
            </p>
            <h2
              data-testid="module-title"
              className="mt-2 text-3xl text-black/86 md:text-[2.45rem]"
              style={{ fontFamily: headingFont, lineHeight: 1.04 }}
            >
              {t("m1Title")}
            </h2>
            <p className="mt-3 text-sm leading-6 text-black/62 md:text-[15px]" style={{ fontFamily: bodyFont }}>
              {t("m1Subtitle")}
            </p>
          </div>

          <div className="max-w-[24rem] rounded-full border border-black/10 bg-white/70 px-4 py-2 text-xs text-black/56" style={{ fontFamily: bodyFont }}>
            {t("m1InspectOnly")}
          </div>
        </div>

        <div className="grid gap-5 md:grid-cols-[240px_minmax(0,1fr)] xl:grid-cols-[240px_minmax(0,1fr)_360px]">
          <FeatureRail
            className="md:row-span-2"
            dataset={dataset}
            onDatasetChange={handleDatasetChange}
            datasetLabels={datasetLabels}
            featureSpecs={FEATURE_SPECS}
            selectedFeatures={selectedFeatures}
            onToggleFeature={handleFeatureToggle}
          />

          <NetworkStage
            className="xl:row-span-2"
            activeFeatures={activeFeatures}
            hiddenLayerSizes={hiddenLayerSizes}
            onAddHiddenLayer={() =>
              setHiddenLayerSizes((previous) => (previous.length >= 3 ? previous : [...previous, 4]))
            }
            onRemoveHiddenLayer={() =>
              setHiddenLayerSizes((previous) => previous.slice(0, -1))
            }
            onIncrementLayerSize={(index) => handleLayerSizeChange(index, 1)}
            onDecrementLayerSize={(index) => handleLayerSizeChange(index, -1)}
            network={networkRef.current}
            inspection={selectedInspection}
            epoch={epoch}
          />

          <OutputPanel
            className="md:col-start-2 xl:col-start-3"
            network={networkRef.current}
            activeFeatures={activeFeatures}
            samples={samples}
            selectedPointIndex={selectedPointIndex}
            selectedInspection={selectedInspection}
            epoch={epoch}
            onSelectPoint={setSelectedPointIndex}
            trainLoss={trainLoss}
            testLoss={testLoss}
            lossHistory={lossHistory}
          />

          <CoachPanel
            className="md:col-span-2 xl:col-span-1 xl:col-start-3"
            activation={activation}
            learningRate={learningRate}
            training={training}
            epoch={epoch}
            selectedFeatureCount={selectedFeatures.length}
            reflection={reflection}
            challengeState={challengeState}
            liveChallengeState={liveChallengeState}
            onActivationChange={setActivation}
            onLearningRateChange={setLearningRate}
            onTrainingToggle={() => setTraining((value) => !value)}
            onReset={handleReset}
            onReflectionChange={setReflection}
          />
        </div>
      </div>
    </div>
  );
}
