import React, { useRef, useEffect, useMemo } from "react";

// Colors matching TF Playground: blue = positive, orange = negative
const POS_COLOR = "#1f77b4"; // blue
const NEG_COLOR = "#f28e2b"; // orange
const NEURON_SIZE = 28;
const NEURON_CANVAS_RES = 20; // resolution for mini heatmaps

interface NetworkVizProps {
  weights: number[][][];       // weights[layerIdx][toNeuron][fromNeuron]
  layerSizes: number[];         // e.g. [2, 8, 8, 1]
  activations: number[][] | null;
  epoch: number;
  activation: string;
}

/** Compute what a single neuron outputs across a 2D grid, by forward-propagating through
 *  the network up to that neuron. We'll render this as a mini heatmap. */
function computeNeuronHeatmap(
  weights: number[][][],
  layerIdx: number,
  neuronIdx: number,
  activation: string,
  res: number
): number[] {
  const pixels: number[] = new Array(res * res);
  const act = (x: number, a: string) => {
    if (a === "relu") return Math.max(0, x);
    if (a === "tanh") return Math.tanh(x);
    return 1 / (1 + Math.exp(-x));
  };

  for (let py = 0; py < res; py++) {
    for (let px = 0; px < res; px++) {
      let current = [(px / (res - 1)) * 2 - 1, (py / (res - 1)) * 2 - 1];
      // Forward through layers up to layerIdx
      for (let l = 0; l <= layerIdx; l++) {
        const next: number[] = [];
        const isLast = l === weights.length - 1;
        const neuronCount = l === layerIdx ? neuronIdx + 1 : weights[l].length;
        for (let j = 0; j < neuronCount; j++) {
          let sum = 0; // skip bias for viz simplicity
          for (let k = 0; k < current.length; k++) {
            sum += (weights[l][j]?.[k] ?? 0) * current[k];
          }
          next.push(isLast ? 1 / (1 + Math.exp(-sum)) : act(sum, activation));
        }
        current = next;
      }
      // The last value in current is our target neuron's output
      pixels[py * res + px] = current[current.length - 1];
    }
  }
  return pixels;
}

function weightColor(w: number): string {
  return w >= 0 ? POS_COLOR : NEG_COLOR;
}

function weightOpacity(w: number, maxW: number): number {
  if (maxW === 0) return 0.1;
  return 0.08 + (Math.abs(w) / maxW) * 0.92;
}

function weightWidth(w: number, maxW: number): number {
  if (maxW === 0) return 0.5;
  return 0.5 + (Math.abs(w) / maxW) * 3.5;
}

/** Mini canvas that shows the neuron's learned function as a blue-orange heatmap */
function NeuronCanvas({
  pixels,
  res,
  size,
  borderColor,
  glowIntensity,
}: {
  pixels: number[] | null;
  res: number;
  size: number;
  borderColor: string;
  glowIntensity: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d")!;
    if (!pixels) {
      ctx.fillStyle = "#e5e5e5";
      ctx.fillRect(0, 0, res, res);
      return;
    }
    const imgData = ctx.createImageData(res, res);
    for (let i = 0; i < pixels.length; i++) {
      const v = pixels[i]; // 0..1 range (approx)
      const clamped = Math.max(0, Math.min(1, v));
      // Blue (positive / class 0) to Orange (negative / class 1)
      // 0 -> blue [31, 119, 180], 1 -> orange [242, 142, 43]
      const r = Math.round(31 + clamped * (242 - 31));
      const g = Math.round(119 + clamped * (142 - 119));
      const b = Math.round(180 + clamped * (43 - 180));
      imgData.data[i * 4] = r;
      imgData.data[i * 4 + 1] = g;
      imgData.data[i * 4 + 2] = b;
      imgData.data[i * 4 + 3] = 255;
    }
    ctx.putImageData(imgData, 0, 0);
  }, [pixels, res]);

  return (
    <canvas
      ref={canvasRef}
      width={res}
      height={res}
      style={{
        width: size,
        height: size,
        imageRendering: "pixelated",
        border: `2px solid ${borderColor}`,
        borderRadius: 3,
        boxShadow:
          glowIntensity > 0.1
            ? `0 0 ${Math.round(glowIntensity * 10)}px ${Math.round(glowIntensity * 4)}px ${borderColor}44`
            : "none",
      }}
    />
  );
}

export function NetworkViz({ weights, layerSizes, activations, epoch, activation }: NetworkVizProps) {
  // Layout constants
  const maxNeuronsDisplay = 8;
  const layerGap = 100;
  const neuronGap = 36;
  const padding = { top: 28, bottom: 16, left: 20, right: 20 };

  // Compute positions for each neuron
  const layerPositions = useMemo(() => {
    return layerSizes.map((size, layerIdx) => {
      const displayCount = Math.min(size, maxNeuronsDisplay);
      const totalHeight = (displayCount - 1) * neuronGap;
      const startY = -totalHeight / 2;
      return Array.from({ length: displayCount }, (_, n) => ({
        x: layerIdx * layerGap,
        y: startY + n * neuronGap,
      }));
    });
  }, [layerSizes]);

  // SVG dimensions
  const svgWidth = (layerSizes.length - 1) * layerGap + NEURON_SIZE + padding.left + padding.right;
  const maxDisplayNeurons = Math.max(...layerSizes.map((s) => Math.min(s, maxNeuronsDisplay)));
  const svgHeight = (maxDisplayNeurons - 1) * neuronGap + NEURON_SIZE + padding.top + padding.bottom;
  const centerY = svgHeight / 2;

  // Find global max weight for normalization
  const globalMaxW = useMemo(() => {
    let m = 0;
    for (const layer of weights) for (const neuron of layer) for (const w of neuron) m = Math.max(m, Math.abs(w));
    return m;
  }, [weights, epoch]); // eslint-disable-line react-hooks/exhaustive-deps

  // Pre-compute neuron heatmaps (throttled by checking epoch)
  const neuronPixels = useMemo(() => {
    const result: (number[] | null)[][] = [];
    for (let l = 0; l < layerSizes.length; l++) {
      const layerPixels: (number[] | null)[] = [];
      const displayCount = Math.min(layerSizes[l], maxNeuronsDisplay);
      for (let n = 0; n < displayCount; n++) {
        if (l === 0) {
          // Input neurons: just show x or y gradient
          const px = new Array(NEURON_CANVAS_RES * NEURON_CANVAS_RES);
          for (let py = 0; py < NEURON_CANVAS_RES; py++) {
            for (let ppx = 0; ppx < NEURON_CANVAS_RES; ppx++) {
              px[py * NEURON_CANVAS_RES + ppx] =
                n === 0
                  ? ppx / (NEURON_CANVAS_RES - 1)
                  : py / (NEURON_CANVAS_RES - 1);
            }
          }
          layerPixels.push(px);
        } else {
          // Hidden / output neurons: compute heatmap
          layerPixels.push(
            computeNeuronHeatmap(weights, l - 1, n, activation, NEURON_CANVAS_RES)
          );
        }
      }
      result.push(layerPixels);
    }
    return result;
  }, [weights, layerSizes, activation, epoch]); // eslint-disable-line react-hooks/exhaustive-deps

  // Layer labels
  const layerLabels = layerSizes.map((size, i) => {
    if (i === 0) return "Input";
    if (i === layerSizes.length - 1) return "Output";
    return `${size} neurons`;
  });

  return (
    <div className="w-full overflow-x-auto">
      <div className="relative" style={{ width: svgWidth, height: svgHeight, margin: "0 auto" }}>
        {/* SVG for connection lines */}
        <svg
          width={svgWidth}
          height={svgHeight}
          className="absolute inset-0"
          style={{ pointerEvents: "none" }}
        >
          {weights.map((layerW, l) => {
            const fromPositions = layerPositions[l];
            const toPositions = layerPositions[l + 1];
            if (!fromPositions || !toPositions) return null;
            return layerW.map((neuronW, toIdx) => {
              if (toIdx >= toPositions.length) return null;
              return neuronW.map((w, fromIdx) => {
                if (fromIdx >= fromPositions.length) return null;
                const from = fromPositions[fromIdx];
                const to = toPositions[toIdx];
                return (
                  <line
                    key={`${l}-${fromIdx}-${toIdx}`}
                    x1={padding.left + from.x + NEURON_SIZE}
                    y1={centerY + from.y + NEURON_SIZE / 2}
                    x2={padding.left + to.x}
                    y2={centerY + to.y + NEURON_SIZE / 2}
                    stroke={weightColor(w)}
                    strokeWidth={weightWidth(w, globalMaxW)}
                    opacity={weightOpacity(w, globalMaxW)}
                    strokeDasharray={w < 0 ? "4 2" : undefined}
                  />
                );
              });
            });
          })}
        </svg>

        {/* Neuron canvases */}
        {layerSizes.map((size, l) => {
          const displayCount = Math.min(size, maxNeuronsDisplay);
          const positions = layerPositions[l];
          return (
            <React.Fragment key={`layer-${l}`}>
              {/* Layer label */}
              <div
                className="absolute text-[10px] text-muted-foreground text-center"
                style={{
                  left: padding.left + l * layerGap,
                  top: 2,
                  width: NEURON_SIZE,
                }}
              >
                {layerLabels[l]}
              </div>
              {positions.map((pos, n) => {
                const act =
                  activations && activations[l] ? activations[l][n] ?? 0 : 0;
                const absAct = Math.min(Math.abs(act), 1);
                const borderColor =
                  l === 0
                    ? POS_COLOR
                    : l === layerSizes.length - 1
                    ? NEG_COLOR
                    : act >= 0
                    ? POS_COLOR
                    : NEG_COLOR;
                return (
                  <div
                    key={`n-${l}-${n}`}
                    className="absolute"
                    style={{
                      left: padding.left + pos.x,
                      top: centerY + pos.y,
                    }}
                    title={activations ? `Activation: ${act.toFixed(4)}` : undefined}
                  >
                    <NeuronCanvas
                      pixels={neuronPixels[l]?.[n] ?? null}
                      res={NEURON_CANVAS_RES}
                      size={NEURON_SIZE}
                      borderColor={borderColor}
                      glowIntensity={activations ? absAct : 0}
                    />
                  </div>
                );
              })}
              {/* Show "+N" if truncated */}
              {size > maxNeuronsDisplay && (
                <div
                  className="absolute text-[9px] text-muted-foreground text-center"
                  style={{
                    left: padding.left + l * layerGap,
                    top:
                      centerY +
                      positions[positions.length - 1].y +
                      NEURON_SIZE +
                      2,
                    width: NEURON_SIZE,
                  }}
                >
                  +{size - maxNeuronsDisplay}
                </div>
              )}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
}
