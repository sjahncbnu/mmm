import React, { useEffect, useMemo, useRef } from "react";
import { Minus, Play, Plus, RotateCcw, Square } from "lucide-react";
import { useLang } from "../../components/LanguageContext";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "../../components/ui/hover-card";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../components/ui/tooltip";
import { cn } from "../../components/ui/utils";
import {
  buildFeatureVector,
  buildNodeThumbnail,
  CLASS_ONE_COLOR,
  CLASS_ZERO_COLOR,
  divergingColor,
  INK_COLOR,
  NEUTRAL_COLOR,
  normalizeSigned,
  PANEL_COLOR,
  probabilityColor,
  SimpleNN,
} from "./network";
import {
  ActivationType,
  ChallengeState,
  DatasetKey,
  FeatureKey,
  FeatureSpec,
  LossMetrics,
  Sample,
  SelectedInspection,
} from "./types";

const headingFont = '"Iowan Old Style", "Palatino Linotype", "Book Antiqua", Georgia, serif';
const bodyFont =
  '"ui-sans-serif", "SF Pro Text", "Segoe UI", "Helvetica Neue", Arial, system-ui, sans-serif';

const paperStyle: React.CSSProperties = {
  backgroundColor: PANEL_COLOR,
  backgroundImage: [
    "radial-gradient(circle at top left, rgba(255,255,255,0.75), transparent 32%)",
    "radial-gradient(circle at bottom right, rgba(47,111,163,0.06), transparent 28%)",
    "linear-gradient(180deg, rgba(255,255,255,0.4), rgba(255,255,255,0))",
  ].join(", "),
};

const stageStyle: React.CSSProperties = {
  backgroundColor: "#f4ede0",
  backgroundImage: [
    "radial-gradient(circle at 12% 18%, rgba(255,255,255,0.78), transparent 22%)",
    "radial-gradient(circle at 85% 14%, rgba(47,111,163,0.07), transparent 20%)",
    "repeating-linear-gradient(180deg, rgba(39,29,22,0.02) 0, rgba(39,29,22,0.02) 1px, transparent 1px, transparent 23px)",
  ].join(", "),
};

function panelClassName(className?: string) {
  return cn(
    "rounded-[26px] border border-black/10 shadow-[0_24px_70px_rgba(28,22,18,0.08)]",
    className
  );
}

function SectionHeading({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div>
      <p
        className="text-[11px] uppercase tracking-[0.26em] text-black/42"
        style={{ fontFamily: bodyFont }}
      >
        {title}
      </p>
      {subtitle ? (
        <p className="mt-2 max-w-[26rem] text-sm leading-6 text-black/62" style={{ fontFamily: bodyFont }}>
          {subtitle}
        </p>
      ) : null}
    </div>
  );
}

function InstrumentButton({
  children,
  onClick,
  disabled,
  className,
  "data-testid": dataTestId,
}: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      data-testid={dataTestId}
      className={cn(
        "inline-flex h-9 items-center justify-center rounded-full border border-black/12 bg-white/80 px-3 text-[12px] text-black/72 transition-all hover:bg-white disabled:cursor-not-allowed disabled:opacity-35",
        className
      )}
      style={{ fontFamily: bodyFont }}
    >
      {children}
    </button>
  );
}

function HeatmapCanvas({
  values,
  resolution,
  size,
  borderColor,
  glowIntensity,
  opacity = 1,
}: {
  values: number[];
  resolution: number;
  size: number;
  borderColor: string;
  glowIntensity: number;
  opacity?: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const context = canvas.getContext("2d");
    if (!context) return;
    const image = context.createImageData(resolution, resolution);
    for (let index = 0; index < values.length; index++) {
      const rgb = divergingColor(values[index]).match(/\d+/g)?.map(Number) ?? [230, 221, 208];
      image.data[index * 4] = rgb[0];
      image.data[index * 4 + 1] = rgb[1];
      image.data[index * 4 + 2] = rgb[2];
      image.data[index * 4 + 3] = 255;
    }
    context.putImageData(image, 0, 0);
  }, [resolution, values]);

  return (
    <canvas
      ref={canvasRef}
      width={resolution}
      height={resolution}
      style={{
        width: size,
        height: size,
        borderRadius: 10,
        border: `2px solid ${borderColor}`,
        boxShadow:
          glowIntensity > 0.05
            ? `0 0 ${Math.round(10 + glowIntensity * 18)}px rgba(27, 22, 19, ${0.06 + glowIntensity * 0.16})`
            : "none",
        imageRendering: "pixelated",
        background: "#fbf6ee",
        opacity,
      }}
    />
  );
}

function LossSparkline({ history }: { history: LossMetrics[] }) {
  if (history.length < 2) {
    return (
      <div
        data-testid="loss-chart"
        className="flex h-24 items-center justify-center rounded-[18px] border border-black/8 bg-white/65 text-[11px] text-black/45"
      >
        ...
      </div>
    );
  }

  const width = 220;
  const height = 96;
  const values = history.flatMap((point) => [point.trainLoss, point.testLoss]);
  const minValue = Math.min(...values);
  const maxValue = Math.max(...values);
  const span = Math.max(0.001, maxValue - minValue);

  const toPath = (key: "trainLoss" | "testLoss") =>
    history
      .map((point, index) => {
        const x = (index / (history.length - 1)) * width;
        const y = height - ((point[key] - minValue) / span) * (height - 12) - 6;
        return `${index === 0 ? "M" : "L"} ${x.toFixed(2)} ${y.toFixed(2)}`;
      })
      .join(" ");

  return (
    <div
      data-testid="loss-chart"
      className="rounded-[18px] border border-black/8 bg-white/65 p-3"
      style={{ fontFamily: bodyFont }}
    >
      <svg viewBox={`0 0 ${width} ${height}`} className="h-20 w-full">
        <path d={toPath("testLoss")} fill="none" stroke="#857c73" strokeWidth="2" />
        <path d={toPath("trainLoss")} fill="none" stroke={INK_COLOR} strokeWidth="2.6" />
      </svg>
    </div>
  );
}

function DecisionPlot({
  network,
  activeFeatures,
  samples,
  selectedPointIndex,
  epoch,
  onSelectPoint,
}: {
  network: SimpleNN | null;
  activeFeatures: FeatureSpec[];
  samples: Sample[];
  selectedPointIndex: number | null;
  epoch: number;
  onSelectPoint: (index: number | null) => void;
}) {
  const { t } = useLang();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const size = 372;
  const ticks = [-1, -0.5, 0, 0.5, 1];

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !network) return;
    const context = canvas.getContext("2d");
    if (!context) return;
    canvas.width = size;
    canvas.height = size;
    context.clearRect(0, 0, size, size);

    const resolution = 4;
    for (let px = 0; px < size; px += resolution) {
      for (let py = 0; py < size; py += resolution) {
        const x = (px / size) * 2 - 1;
        const y = 1 - (py / size) * 2;
        const probability = network.predict(buildFeatureVector(x, y, activeFeatures));
        context.fillStyle = probabilityColor(probability);
        context.fillRect(px, py, resolution, resolution);
      }
    }

    context.strokeStyle = "rgba(31,26,23,0.08)";
    context.lineWidth = 1;
    ticks.forEach((tick) => {
      const x = ((tick + 1) / 2) * size;
      const y = ((1 - tick) / 2) * size;
      context.beginPath();
      context.moveTo(x, 0);
      context.lineTo(x, size);
      context.stroke();
      context.beginPath();
      context.moveTo(0, y);
      context.lineTo(size, y);
      context.stroke();
    });
  }, [activeFeatures, epoch, network]);

  const handleSelect = (event: React.MouseEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const relativeX = event.clientX - rect.left;
    const relativeY = event.clientY - rect.top;
    let bestIndex = -1;
    let bestDistance = Infinity;

    samples.forEach((sample, index) => {
      const screenX = ((sample.x + 1) / 2) * rect.width;
      const screenY = ((1 - sample.y) / 2) * rect.height;
      const distance = Math.hypot(relativeX - screenX, relativeY - screenY);
      if (distance < bestDistance) {
        bestDistance = distance;
        bestIndex = index;
      }
    });

    onSelectPoint(bestDistance < 20 ? bestIndex : null);
  };

  return (
    <div className="space-y-3">
      <div
        className="relative aspect-square overflow-hidden rounded-[22px] border border-black/12 bg-[#fcf8f1]"
        onClick={handleSelect}
      >
        <canvas
          id="main-canvas"
          ref={canvasRef}
          width={size}
          height={size}
          className="absolute inset-0 h-full w-full"
        />
        <svg viewBox={`0 0 ${size} ${size}`} className="absolute inset-0 h-full w-full">
          {samples.map((sample, index) => {
            const cx = ((sample.x + 1) / 2) * size;
            const cy = ((1 - sample.y) / 2) * size;
            const isSelected = selectedPointIndex === index;
            return (
              <circle
                key={`${sample.split}-${index}`}
                cx={cx}
                cy={cy}
                r={sample.split === "train" ? 4.8 : 4.1}
                fill={sample.label === 0 ? CLASS_ZERO_COLOR : CLASS_ONE_COLOR}
                fillOpacity={sample.split === "train" ? 0.86 : 0.54}
                stroke={isSelected ? INK_COLOR : "#ffffff"}
                strokeWidth={isSelected ? 2.2 : 1.4}
              />
            );
          })}
        </svg>
        <div className="pointer-events-none absolute inset-x-0 bottom-2 flex justify-between px-4 text-[10px] text-black/48">
          {ticks.map((tick) => (
            <span key={`x-${tick}`}>{tick}</span>
          ))}
        </div>
        <div className="pointer-events-none absolute inset-y-0 right-2 flex flex-col justify-between py-4 text-[10px] text-black/48">
          {[1, 0.5, 0, -0.5, -1].map((tick) => (
            <span key={`y-${tick}`}>{tick}</span>
          ))}
        </div>
      </div>
      <div className="flex items-center justify-between text-[11px] text-black/58" style={{ fontFamily: bodyFont }}>
        <span className="inline-flex items-center gap-2">
          <span className="h-3 w-3 rounded-full" style={{ backgroundColor: CLASS_ZERO_COLOR }} />
          {t("m1LegendClass0")}
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="h-3 w-3 rounded-full" style={{ backgroundColor: CLASS_ONE_COLOR }} />
          {t("m1LegendClass1")}
        </span>
      </div>
    </div>
  );
}

function buildFeatureThumbnail(spec: FeatureSpec, resolution: number) {
  const values: number[] = [];
  for (let py = 0; py < resolution; py++) {
    for (let px = 0; px < resolution; px++) {
      const x = (px / (resolution - 1)) * 2 - 1;
      const y = 1 - (py / (resolution - 1)) * 2;
      values.push(spec.compute(x, y));
    }
  }
  return normalizeSigned(values);
}

function centeredPositions(count: number, center: number, gap: number) {
  const totalHeight = (count - 1) * gap;
  const start = center - totalHeight / 2;
  return Array.from({ length: count }, (_, index) => start + index * gap);
}

function edgePath(x1: number, y1: number, x2: number, y2: number) {
  const delta = (x2 - x1) * 0.42;
  return `M ${x1} ${y1} C ${x1 + delta} ${y1}, ${x2 - delta} ${y2}, ${x2} ${y2}`;
}

function NeuronTile({
  values,
  resolution,
  borderColor,
  glowIntensity,
  label,
  activationValue,
  biasValue,
  incoming,
  size,
  opacity,
}: {
  values: number[];
  resolution: number;
  borderColor: string;
  glowIntensity: number;
  label: string;
  activationValue: number | null;
  biasValue: number | null;
  incoming: number[];
  size: number;
  opacity?: number;
}) {
  const { t } = useLang();
  const avgIncoming =
    incoming.length === 0 ? 0 : incoming.reduce((sum, value) => sum + Math.abs(value), 0) / incoming.length;
  const maxIncoming = incoming.reduce((largest, value) => Math.max(largest, Math.abs(value)), 0);

  return (
    <HoverCard openDelay={100} closeDelay={80}>
      <HoverCardTrigger asChild>
        <button type="button" className="cursor-default">
          <HeatmapCanvas
            values={values}
            resolution={resolution}
            size={size}
            borderColor={borderColor}
            glowIntensity={glowIntensity}
            opacity={opacity}
          />
        </button>
      </HoverCardTrigger>
      <HoverCardContent
        className="w-64 rounded-[18px] border-black/10 bg-[#fffaf3] p-4 shadow-[0_22px_60px_rgba(31,26,23,0.16)]"
        align="center"
        sideOffset={10}
      >
        <div className="space-y-1">
          <p className="text-sm font-medium text-black/82" style={{ fontFamily: headingFont }}>
            {label}
          </p>
          <p className="text-xs leading-5 text-black/56" style={{ fontFamily: bodyFont }}>
            {t("m1HoverHint")}
          </p>
        </div>
        <div className="mt-3 flex justify-center">
          <HeatmapCanvas
            values={values}
            resolution={resolution}
            size={104}
            borderColor={borderColor}
            glowIntensity={glowIntensity}
          />
        </div>
        <div className="mt-4 space-y-1 text-xs leading-5 text-black/58" style={{ fontFamily: bodyFont }}>
          {activationValue !== null ? <p>{t("m1ActivationValue", { value: activationValue.toFixed(3) })}</p> : null}
          {biasValue !== null ? <p>{t("m1BiasValue", { value: biasValue.toFixed(3) })}</p> : null}
          {incoming.length > 0 ? <p>{t("m1IncomingAvg", { value: avgIncoming.toFixed(3) })}</p> : null}
          {incoming.length > 0 ? <p>{t("m1IncomingMax", { value: maxIncoming.toFixed(3) })}</p> : null}
        </div>
      </HoverCardContent>
    </HoverCard>
  );
}

export function FeatureRail({
  dataset,
  onDatasetChange,
  datasetLabels,
  featureSpecs,
  selectedFeatures,
  onToggleFeature,
  className,
}: {
  dataset: DatasetKey;
  onDatasetChange: (dataset: DatasetKey) => void;
  datasetLabels: Record<DatasetKey, string>;
  featureSpecs: FeatureSpec[];
  selectedFeatures: FeatureKey[];
  onToggleFeature: (key: FeatureKey) => void;
  className?: string;
}) {
  const { t } = useLang();
  const thumbnails = useMemo(() => {
    const result = new Map<FeatureKey, number[]>();
    featureSpecs.forEach((spec) => {
      result.set(spec.key, buildFeatureThumbnail(spec, 18));
    });
    return result;
  }, [featureSpecs]);

  return (
    <aside className={panelClassName(className)} style={paperStyle}>
      <div className="space-y-6 p-5">
        <SectionHeading title={t("m1FeaturesTitle")} subtitle={t("m1FeaturesPrompt")} />

        <div className="space-y-2">
          <p className="text-[11px] uppercase tracking-[0.22em] text-black/42" style={{ fontFamily: bodyFont }}>
            {t("m1Dataset")}
          </p>
          <div className="flex flex-wrap gap-2">
            {(["donut", "spiral", "xor", "linear"] as DatasetKey[]).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => onDatasetChange(key)}
                className={cn(
                  "rounded-full border px-3 py-1.5 text-[12px] transition-all",
                  dataset === key
                    ? "border-black/15 bg-black text-white"
                    : "border-black/10 bg-white/70 text-black/68 hover:bg-white"
                )}
                style={{ fontFamily: bodyFont }}
              >
                {datasetLabels[key]}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          {featureSpecs.map((spec) => {
            const selected = selectedFeatures.includes(spec.key);
            const values = thumbnails.get(spec.key) ?? Array(18 * 18).fill(0);
            return (
              <button
                key={spec.key}
                type="button"
                onClick={() => onToggleFeature(spec.key)}
                className={cn(
                  "flex w-full items-center gap-3 rounded-[18px] border px-3 py-2 text-left transition-all",
                  selected
                    ? "border-black/14 bg-white/82 shadow-[0_12px_26px_rgba(23,18,15,0.08)]"
                    : "border-black/8 bg-white/42 hover:bg-white/65"
                )}
              >
                <HeatmapCanvas
                  values={values}
                  resolution={18}
                  size={42}
                  borderColor={selected ? INK_COLOR : "rgba(31,26,23,0.16)"}
                  glowIntensity={selected ? 0.2 : 0}
                  opacity={selected ? 1 : 0.38}
                />
                <div className="min-w-0">
                  <p className="text-sm text-black/78" style={{ fontFamily: headingFont }}>
                    {t(spec.labelKey)}
                  </p>
                  <p className="text-[11px] uppercase tracking-[0.16em] text-black/42" style={{ fontFamily: bodyFont }}>
                    {selected ? t("m1FeatureOn") : t("m1FeatureOff")}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        <div className="rounded-[18px] border border-black/8 bg-white/56 p-4 text-xs leading-6 text-black/55">
          <p style={{ fontFamily: bodyFont }}>{t("m1InputAxisHint")}</p>
          <p className="mt-2" style={{ fontFamily: bodyFont }}>
            {t("m1SelectedFeatureCount", { count: selectedFeatures.length })}
          </p>
        </div>
      </div>
    </aside>
  );
}

export function NetworkStage({
  activeFeatures,
  hiddenLayerSizes,
  onAddHiddenLayer,
  onRemoveHiddenLayer,
  onIncrementLayerSize,
  onDecrementLayerSize,
  network,
  inspection,
  epoch,
  className,
}: {
  activeFeatures: FeatureSpec[];
  hiddenLayerSizes: number[];
  onAddHiddenLayer: () => void;
  onRemoveHiddenLayer: () => void;
  onIncrementLayerSize: (index: number) => void;
  onDecrementLayerSize: (index: number) => void;
  network: SimpleNN | null;
  inspection: SelectedInspection;
  epoch: number;
  className?: string;
}) {
  const { t } = useLang();

  const featureThumbnails = useMemo(() => {
    const result = new Map<FeatureKey, number[]>();
    activeFeatures.forEach((spec) => {
      result.set(spec.key, buildFeatureThumbnail(spec, 18));
    });
    return result;
  }, [activeFeatures]);

  const nodeThumbnails = useMemo(() => {
    if (!network) return [] as number[][][];
    const layers: number[][][] = [];
    for (let layerIndex = 1; layerIndex < network.layers.length; layerIndex++) {
      const nodes: number[][] = [];
      for (let nodeIndex = 0; nodeIndex < network.layers[layerIndex]; nodeIndex++) {
        nodes.push(buildNodeThumbnail(network, activeFeatures, layerIndex, nodeIndex, 20));
      }
      layers.push(nodes);
    }
    return layers;
  }, [activeFeatures, epoch, network]);

  const stageWidth = Math.max(820, 260 + hiddenLayerSizes.length * 180 + 240);
  const stageHeight = Math.max(
    560,
    Math.max(activeFeatures.length * 78 + 180, Math.max(...hiddenLayerSizes, 1) * 92 + 220)
  );
  const stageCenter = stageHeight / 2 + 20;
  const inputX = 72;
  const hiddenStartX = 300;
  const layerGap = 184;
  const outputX = hiddenLayerSizes.length === 0 ? 548 : hiddenStartX + hiddenLayerSizes.length * layerGap;
  const inputY = centeredPositions(activeFeatures.length, stageCenter, 78);
  const hiddenY = hiddenLayerSizes.map((count) => centeredPositions(count, stageCenter, 92));
  const outputY = stageCenter;

  const maxWeight = useMemo(() => {
    if (!network) return 0;
    return network.weights.flat(2).reduce((largest, weight) => Math.max(largest, Math.abs(weight)), 0);
  }, [epoch, network]);

  const maxContribution = useMemo(() => {
    if (!inspection) return 0;
    return inspection.contributions
      .flat(2)
      .reduce((largest, value) => Math.max(largest, Math.abs(value)), 0);
  }, [inspection]);

  const edgeWeightOpacity = (weight: number, contribution: number) => {
    if (inspection && maxContribution > 0) {
      return 0.15 + (Math.abs(contribution) / maxContribution) * 0.85;
    }
    return 0.18 + (Math.abs(weight) / Math.max(maxWeight, 0.001)) * 0.62;
  };

  const edgeWeightStroke = (weight: number, contribution: number) => {
    const emphasis = inspection && maxContribution > 0 ? Math.abs(contribution) / maxContribution : 0;
    return 1 + (Math.abs(weight) / Math.max(maxWeight, 0.001)) * 3.5 + emphasis * 3;
  };

  const renderInputTile = (feature: FeatureSpec, index: number) => {
    const values = featureThumbnails.get(feature.key) ?? Array(18 * 18).fill(0);
    const contributionRow = inspection?.contributions[0] ?? [];
    const focus = contributionRow.reduce((largest, row) => {
      const next = Math.abs(row?.[index] ?? 0);
      return Math.max(largest, next);
    }, 0);
    return (
      <div
        key={feature.key}
        className="absolute flex flex-col items-center gap-2"
        style={{ left: inputX, top: inputY[index] - 26 }}
      >
        <Tooltip>
          <TooltipTrigger asChild>
            <div>
              <NeuronTile
                values={values}
                resolution={18}
                borderColor={INK_COLOR}
                glowIntensity={maxContribution > 0 ? focus / maxContribution : 0.12}
                label={t(feature.labelKey)}
                activationValue={inspection?.activations[0]?.[index] ?? null}
                biasValue={null}
                incoming={[]}
                size={52}
              />
            </div>
          </TooltipTrigger>
          <TooltipContent>{t("m1InputAxisHint")}</TooltipContent>
        </Tooltip>
        <span className="text-[12px] text-black/62" style={{ fontFamily: bodyFont }}>
          {t(feature.labelKey)}
        </span>
      </div>
    );
  };

  return (
    <section className={panelClassName(className)} style={paperStyle}>
      <div className="border-b border-black/8 px-5 py-4">
        <SectionHeading
          title={t("m1NetworkArchitectureTitle")}
          subtitle={t("m1NetworkStagePrompt")}
        />
      </div>

      <div className="border-b border-black/8 px-5 py-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-2 rounded-full border border-black/8 bg-white/70 px-3 py-2">
            <span className="text-[11px] uppercase tracking-[0.2em] text-black/42" style={{ fontFamily: bodyFont }}>
              {t("m1Layers")}
            </span>
            <Tooltip>
              <TooltipTrigger asChild>
                <div>
                  <InstrumentButton
                    onClick={onAddHiddenLayer}
                    disabled={hiddenLayerSizes.length >= 3}
                    data-testid="add-layer-btn"
                  >
                    <Plus className="h-4 w-4" />
                  </InstrumentButton>
                </div>
              </TooltipTrigger>
              <TooltipContent>{t("m1AddHiddenLayer")}</TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <div>
                  <InstrumentButton onClick={onRemoveHiddenLayer} disabled={hiddenLayerSizes.length === 0}>
                    <Minus className="h-4 w-4" />
                  </InstrumentButton>
                </div>
              </TooltipTrigger>
              <TooltipContent>{t("m1RemoveHiddenLayer")}</TooltipContent>
            </Tooltip>
            <span className="pl-1 text-sm text-black/72" style={{ fontFamily: headingFont }}>
              {t("m1HiddenLayersCount", { count: hiddenLayerSizes.length })}
            </span>
          </div>

          <div className="text-xs text-black/52" style={{ fontFamily: bodyFont }}>
            {t("m1InspectOnly")}
          </div>
        </div>
      </div>

      <div className="overflow-x-auto px-5 py-5">
        <div className="relative rounded-[22px] border border-black/8 p-5" style={{ ...stageStyle, minWidth: stageWidth, height: stageHeight }}>
          <div className="absolute inset-x-5 top-4 flex justify-between text-[11px] uppercase tracking-[0.22em] text-black/38" style={{ fontFamily: bodyFont }}>
            <span>{t("m1FeaturesTitle")}</span>
            <span>{t("m1OutputTitle")}</span>
          </div>

          <svg width={stageWidth - 40} height={stageHeight - 40} className="absolute left-5 top-5">
            {network && activeFeatures.map((feature, inputIndex) => {
              if (hiddenLayerSizes.length === 0) {
                const weight = network.weights[0]?.[0]?.[inputIndex] ?? 0;
                const contribution = inspection?.contributions[0]?.[0]?.[inputIndex] ?? 0;
                return (
                  <path
                    key={`input-out-${feature.key}`}
                    d={edgePath(inputX + 66, inputY[inputIndex], outputX - 8, outputY)}
                    fill="none"
                    stroke={weight >= 0 ? CLASS_ONE_COLOR : CLASS_ZERO_COLOR}
                    strokeWidth={edgeWeightStroke(weight, contribution)}
                    strokeOpacity={edgeWeightOpacity(weight, contribution)}
                    strokeDasharray={weight < 0 ? "6 5" : undefined}
                  />
                );
              }

              return hiddenY[0].map((y, hiddenIndex) => {
                const weight = network.weights[0]?.[hiddenIndex]?.[inputIndex] ?? 0;
                const contribution = inspection?.contributions[0]?.[hiddenIndex]?.[inputIndex] ?? 0;
                return (
                  <path
                    key={`input-${feature.key}-${hiddenIndex}`}
                    d={edgePath(inputX + 66, inputY[inputIndex], hiddenStartX - 12, y)}
                    fill="none"
                    stroke={weight >= 0 ? CLASS_ONE_COLOR : CLASS_ZERO_COLOR}
                    strokeWidth={edgeWeightStroke(weight, contribution)}
                    strokeOpacity={edgeWeightOpacity(weight, contribution)}
                    strokeDasharray={weight < 0 ? "6 5" : undefined}
                  />
                );
              });
            })}

            {network && hiddenLayerSizes.map((size, layerIndex) => {
              const fromX = hiddenStartX + layerIndex * layerGap;
              const toX =
                layerIndex === hiddenLayerSizes.length - 1 ? outputX - 8 : hiddenStartX + (layerIndex + 1) * layerGap - 12;

              return hiddenY[layerIndex].map((fromY, fromIndex) => {
                const nextY = layerIndex === hiddenLayerSizes.length - 1 ? [outputY] : hiddenY[layerIndex + 1];
                return nextY.map((toY, toIndex) => {
                  const weight = network.weights[layerIndex + 1]?.[toIndex]?.[fromIndex] ?? 0;
                  const contribution = inspection?.contributions[layerIndex + 1]?.[toIndex]?.[fromIndex] ?? 0;
                  return (
                    <path
                      key={`edge-${layerIndex}-${fromIndex}-${toIndex}`}
                      d={edgePath(fromX + 64, fromY, toX, toY)}
                      fill="none"
                      stroke={weight >= 0 ? CLASS_ONE_COLOR : CLASS_ZERO_COLOR}
                      strokeWidth={edgeWeightStroke(weight, contribution)}
                      strokeOpacity={edgeWeightOpacity(weight, contribution)}
                      strokeDasharray={weight < 0 ? "6 5" : undefined}
                    />
                  );
                });
              });
            })}
          </svg>

          {activeFeatures.map(renderInputTile)}

          {hiddenLayerSizes.map((size, layerIndex) => (
            <div
              key={`layer-head-${layerIndex}`}
              className="layer-column absolute top-18 flex flex-col items-center gap-3"
              style={{ left: hiddenStartX + layerIndex * layerGap - 16 }}
            >
              <div className="inline-flex items-center gap-2 rounded-full border border-black/10 bg-white/74 px-2 py-1.5">
                <Tooltip>
                  <TooltipTrigger asChild>
                    <div>
                      <InstrumentButton onClick={() => onIncrementLayerSize(layerIndex)} disabled={size >= 8}>
                        <Plus className="h-4 w-4" />
                      </InstrumentButton>
                    </div>
                  </TooltipTrigger>
                  <TooltipContent>{t("m1AddNeuron")}</TooltipContent>
                </Tooltip>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <div>
                      <InstrumentButton onClick={() => onDecrementLayerSize(layerIndex)} disabled={size <= 1}>
                        <Minus className="h-4 w-4" />
                      </InstrumentButton>
                    </div>
                  </TooltipTrigger>
                  <TooltipContent>{t("m1RemoveNeuron")}</TooltipContent>
                </Tooltip>
              </div>
              <span className="text-[13px] text-black/66" style={{ fontFamily: bodyFont }}>
                {t("m1NeuronCount", { count: size })}
              </span>
            </div>
          ))}

          {network && hiddenLayerSizes.map((size, layerIndex) =>
            hiddenY[layerIndex].map((y, nodeIndex) => {
              const activationValue = inspection?.activations[layerIndex + 1]?.[nodeIndex] ?? null;
              const borderColor =
                activationValue === null
                  ? INK_COLOR
                  : activationValue >= 0
                    ? CLASS_ONE_COLOR
                    : CLASS_ZERO_COLOR;
              return (
                <div
                  key={`hidden-${layerIndex}-${nodeIndex}`}
                  className="absolute"
                  style={{ left: hiddenStartX + layerIndex * layerGap, top: y - 26 }}
                >
                  <NeuronTile
                    values={nodeThumbnails[layerIndex]?.[nodeIndex] ?? Array(400).fill(0)}
                    resolution={20}
                    borderColor={borderColor}
                    glowIntensity={activationValue === null ? 0 : Math.min(1, Math.abs(activationValue))}
                    label={`${t("m1HiddenNeuronLabel")} ${layerIndex + 1}-${nodeIndex + 1}`}
                    activationValue={activationValue}
                    biasValue={network.biases[layerIndex]?.[nodeIndex] ?? null}
                    incoming={network.weights[layerIndex]?.[nodeIndex] ?? []}
                    size={54}
                  />
                </div>
              );
            })
          )}

          {network ? (
            <div className="absolute" style={{ left: outputX, top: outputY - 30 }}>
              <NeuronTile
                values={nodeThumbnails[hiddenLayerSizes.length]?.[0] ?? Array(400).fill(0)}
                resolution={20}
                borderColor={
                  inspection?.activations[network.layers.length - 1]?.[0] === undefined
                    ? INK_COLOR
                    : (inspection.activations[network.layers.length - 1][0] ?? 0) >= 0.5
                      ? CLASS_ONE_COLOR
                      : CLASS_ZERO_COLOR
                }
                glowIntensity={
                  inspection?.activations[network.layers.length - 1]?.[0] === undefined
                    ? 0
                    : Math.abs((inspection.activations[network.layers.length - 1][0] ?? 0) - 0.5) * 2
                }
                label={t("m1OutputNeuronLabel")}
                activationValue={
                  inspection?.activations[network.layers.length - 1]?.[0] === undefined
                    ? null
                    : inspection.activations[network.layers.length - 1][0]
                }
                biasValue={network.biases[network.biases.length - 1]?.[0] ?? null}
                incoming={network.weights[network.weights.length - 1]?.[0] ?? []}
                size={60}
              />
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}

export function OutputPanel({
  network,
  activeFeatures,
  samples,
  selectedPointIndex,
  selectedInspection,
  epoch,
  onSelectPoint,
  trainLoss,
  testLoss,
  lossHistory,
  className,
}: {
  network: SimpleNN | null;
  activeFeatures: FeatureSpec[];
  samples: Sample[];
  selectedPointIndex: number | null;
  selectedInspection: SelectedInspection;
  epoch: number;
  onSelectPoint: (index: number | null) => void;
  trainLoss: number;
  testLoss: number;
  lossHistory: LossMetrics[];
  className?: string;
}) {
  const { t } = useLang();

  return (
    <section className={panelClassName(className)} style={paperStyle}>
      <div className="space-y-5 p-5">
        <SectionHeading title={t("m1OutputTitle")} subtitle={t("m1InspectPrompt")} />

        <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_220px]">
          <div className="rounded-[18px] border border-black/8 bg-white/68 p-4">
            <div className="flex items-end justify-between gap-3">
              <div className="space-y-1">
                <p className="text-[11px] uppercase tracking-[0.22em] text-black/42" style={{ fontFamily: bodyFont }}>
                  {t("m1DecisionBoundaryTitle")}
                </p>
                <p className="text-sm text-black/62" style={{ fontFamily: bodyFont }}>
                  {selectedInspection ? t("m1PlotSelection", {
                    split: selectedInspection.point.split === "train" ? t("m1SplitTrain") : t("m1SplitTest"),
                  }) : t("m1ClickInspect")}
                </p>
              </div>
              <div className="text-right text-xs text-black/56" style={{ fontFamily: bodyFont }}>
                <p>{t("m1TestLossLabel", { value: testLoss.toFixed(3) })}</p>
                <p>{t("m1TrainLossLabel", { value: trainLoss.toFixed(3) })}</p>
              </div>
            </div>

            <div className="mt-4">
              <DecisionPlot
                network={network}
                activeFeatures={activeFeatures}
                samples={samples}
                selectedPointIndex={selectedPointIndex}
                epoch={epoch}
                onSelectPoint={onSelectPoint}
              />
            </div>
          </div>

          <div className="space-y-4">
            <LossSparkline history={lossHistory} />

            <div className="rounded-[18px] border border-black/8 bg-white/60 p-4 text-xs leading-6 text-black/56" style={{ fontFamily: bodyFont }}>
              {selectedInspection ? (
                <p>
                  {t("m1SelectedPointValue", {
                    x: selectedInspection.point.x.toFixed(2),
                    y: selectedInspection.point.y.toFixed(2),
                    label: selectedInspection.point.label,
                    split: selectedInspection.point.split === "train" ? t("m1SplitTrain") : t("m1SplitTest"),
                  })}
                </p>
              ) : (
                <p>{t("m1NetworkHint")}</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function CoachPanel({
  activation,
  learningRate,
  training,
  epoch,
  selectedFeatureCount,
  reflection,
  challengeState,
  liveChallengeState,
  onActivationChange,
  onLearningRateChange,
  onTrainingToggle,
  onReset,
  onReflectionChange,
  className,
}: {
  activation: ActivationType;
  learningRate: number;
  training: boolean;
  epoch: number;
  selectedFeatureCount: number;
  reflection: string;
  challengeState: ChallengeState;
  liveChallengeState: ChallengeState;
  onActivationChange: (activation: ActivationType) => void;
  onLearningRateChange: (value: number) => void;
  onTrainingToggle: () => void;
  onReset: () => void;
  onReflectionChange: (value: string) => void;
  className?: string;
}) {
  const { t } = useLang();
  const challengeRows = [
    { key: "m1ChallengeA", id: "A", complete: challengeState.A || liveChallengeState.A },
    { key: "m1ChallengeB", id: "B", complete: challengeState.B || liveChallengeState.B },
    { key: "m1ChallengeC", id: "C", complete: challengeState.C || liveChallengeState.C },
  ];

  return (
    <section className={panelClassName(className)} style={paperStyle}>
      <div className="space-y-5 p-5">
        <SectionHeading title={t("m1CoachTitle")} subtitle={t("m1InspectOnly")} />

        <div className="rounded-[18px] border border-black/8 bg-white/70 p-4">
          <p className="text-[11px] uppercase tracking-[0.22em] text-black/42" style={{ fontFamily: bodyFont }}>
            {t("m1TrainingControls")}
          </p>

          <div className="mt-4 space-y-4">
            <div className="space-y-2">
              <p className="text-xs text-black/55" style={{ fontFamily: bodyFont }}>
                {t("m1Activation")}
              </p>
              <div className="flex flex-wrap gap-2">
                {(["tanh", "relu", "sigmoid"] as ActivationType[]).map((value) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => onActivationChange(value)}
                    className={cn(
                      "rounded-full border px-3 py-1.5 text-[12px] transition-all",
                      activation === value
                        ? "border-black/12 bg-black text-white"
                        : "border-black/10 bg-[#efe6d8] text-black/66 hover:bg-[#e6dccd]"
                    )}
                    style={{ fontFamily: bodyFont }}
                  >
                    {value}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs text-black/55" style={{ fontFamily: bodyFont }}>
                <span>{t("m1LearningRate")}</span>
                <span>{learningRate.toFixed(3)}</span>
              </div>
              <input
                type="range"
                min={0.005}
                max={0.12}
                step={0.005}
                value={learningRate}
                onChange={(event) => onLearningRateChange(Number(event.target.value))}
                className="w-full accent-black"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                data-testid="run-btn"
                onClick={onTrainingToggle}
                className="inline-flex items-center gap-2 rounded-full border border-black/10 bg-black px-4 py-2 text-sm text-white transition-opacity hover:opacity-92"
                style={{ fontFamily: bodyFont }}
              >
                {training ? <Square className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                {training ? t("m1Stop") : t("m1Train")}
              </button>
              <button
                type="button"
                onClick={onReset}
                className="inline-flex items-center gap-2 rounded-full border border-black/10 bg-white/82 px-4 py-2 text-sm text-black/70"
                style={{ fontFamily: bodyFont }}
              >
                <RotateCcw className="h-4 w-4" />
                {t("m1Reset")}
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 rounded-[16px] border border-black/7 bg-[#fbf6ee] p-3 text-xs text-black/55" style={{ fontFamily: bodyFont }}>
              <p>{t("m1Epoch")}: {epoch}</p>
              <p>{t("m1SelectedFeatureCount", { count: selectedFeatureCount })}</p>
            </div>
          </div>
        </div>

        <div className="rounded-[18px] border border-black/8 bg-white/70 p-4">
          <p className="text-[11px] uppercase tracking-[0.22em] text-black/42" style={{ fontFamily: bodyFont }}>
            {t("m1ChallengeGuide")}
          </p>

          <div className="mt-4 space-y-3">
            {challengeRows.map((challenge) => (
              <div
                key={challenge.key}
                className="flex items-start justify-between gap-3 rounded-[16px] border border-black/7 bg-[#fbf6ee] px-3 py-3"
              >
                <div className="flex items-start gap-3">
                  <span
                    className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-black/10 bg-white text-[11px] text-black/62"
                    style={{ fontFamily: bodyFont }}
                  >
                    {challenge.id}
                  </span>
                  <p className="text-sm leading-6 text-black/70" style={{ fontFamily: bodyFont }}>
                    {t(challenge.key)}
                  </p>
                </div>
                {challenge.complete ? (
                  <span
                    data-testid={`challenge-${challenge.id.toLowerCase()}-complete`}
                    className="shrink-0 rounded-full border border-[#2d7a52]/15 bg-[#2d7a52]/10 px-2 py-1 text-[11px] text-[#2d7a52]"
                    style={{ fontFamily: bodyFont }}
                  >
                    {t("m1ChallengeComplete")}
                  </span>
                ) : null}
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-[18px] border border-black/8 bg-white/70 p-4">
          <p className="text-sm leading-6 text-black/64" style={{ fontFamily: headingFont }}>
            {t("m1Reflection")}
          </p>
          <textarea
            value={reflection}
            onChange={(event) => onReflectionChange(event.target.value)}
            placeholder={t("m1ReflectionPlaceholder")}
            className="mt-4 min-h-32 w-full rounded-[18px] border border-black/10 bg-[#fffaf4] px-4 py-3 text-sm text-black/76 outline-none transition-all focus:border-black/18"
            style={{ fontFamily: bodyFont }}
          />
          {reflection.trim() ? (
            <p className="mt-3 text-xs text-black/48" style={{ fontFamily: bodyFont }}>
              {t("m1ReflectionSaved")}
            </p>
          ) : null}
        </div>
      </div>
    </section>
  );
}
