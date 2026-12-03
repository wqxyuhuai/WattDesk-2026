import {createTextElement as text} from "../foundations/dom.js";

const SVG_NS = "http://www.w3.org/2000/svg";

function finiteChartValue(value) {
  if (value === null || value === undefined || value === "") return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function clampChartValue(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function contiguousValueRuns(values) {
  const runs = [];
  let start = -1;
  let count = 0;
  for (let index = 0; index < values.length; index += 1) {
    const finite = finiteChartValue(values[index]) !== null;
    if (finite) {
      if (start < 0) start = index;
      count += 1;
    } else if (start >= 0) {
      runs.push({start, end:index - 1});
      start = -1;
    }
  }
  if (start >= 0) runs.push({start, end:values.length - 1});
  return {runs, count};
}

function sampleRunIndexes(values, start, end, budget) {
  const length = end - start + 1;
  if (length <= budget) {
    return Array.from({length}, (_, index) => start + index);
  }
  if (budget <= 2) return [start, end];
  if (budget === 3) {
    let extreme = start;
    let extremeValue = finiteChartValue(values[start]);
    for (let index = start + 1; index < end; index += 1) {
      const value = finiteChartValue(values[index]);
      if (value === null) continue;
      if (
        extremeValue === null ||
        Math.abs(value) > Math.abs(extremeValue)
      ) {
        extreme = index;
        extremeValue = value;
      }
    }
    return [...new Set([start, extreme, end])].sort((left, right) => left - right);
  }
  const bucketCount = Math.max(1, Math.floor(budget / 4));
  const bucketSize = length / bucketCount;
  const indexes = new Set();
  for (let bucket = 0; bucket < bucketCount; bucket += 1) {
    const bucketStart = start + Math.floor(bucket * bucketSize);
    const bucketEnd = Math.min(
      end,
      start + Math.ceil((bucket + 1) * bucketSize) - 1,
    );
    let minIndex = bucketStart;
    let maxIndex = bucketStart;
    let minValue = finiteChartValue(values[bucketStart]);
    let maxValue = minValue;
    for (let index = bucketStart + 1; index <= bucketEnd; index += 1) {
      const value = finiteChartValue(values[index]);
      if (value === null) continue;
      if (minValue === null || value < minValue) {
        minValue = value;
        minIndex = index;
      }
      if (maxValue === null || value > maxValue) {
        maxValue = value;
        maxIndex = index;
      }
    }
    indexes.add(bucketStart);
    indexes.add(minIndex);
    indexes.add(maxIndex);
    indexes.add(bucketEnd);
  }
  return [...indexes].sort((left, right) => left - right);
}

function sampledRuns(values, maxPoints) {
  const {runs, count} = contiguousValueRuns(values);
  if (!count) return [];
  if (count <= maxPoints) {
    return runs.map(run => ({
      indexes: Array.from(
        {length:run.end - run.start + 1},
        (_, index) => run.start + index,
      ),
    }));
  }
  let sampled = runs.map((run) => {
    const runCount = run.end - run.start + 1;
    const budget = Math.max(
      2,
      Math.floor((maxPoints * runCount) / count),
    );
    return {
      indexes:sampleRunIndexes(values, run.start, run.end, budget),
    };
  });
  const total = sampled.reduce((sum, run) => sum + run.indexes.length, 0);
  if (total <= maxPoints) return sampled;
  if (sampled.length >= maxPoints) {
    return Array.from({length:maxPoints}, (_, index) => {
      const sourceIndex = Math.round(
        index * (sampled.length - 1) / Math.max(1, maxPoints - 1),
      );
      return {indexes:[sampled[sourceIndex].indexes[0]]};
    });
  }
  const budget = Math.max(1, Math.floor(maxPoints / sampled.length));
  return sampled.map((run) => {
    if (run.indexes.length <= budget) return run;
    const indexes = Array.from({length:budget}, (_, index) =>
      run.indexes[Math.round(
        index * (run.indexes.length - 1) / Math.max(1, budget - 1),
      )]
    );
    return {indexes:[...new Set(indexes)]};
  });
}

export function createSvgNode(name, attributes = {}, parent = null) {
  const node = document.createElementNS(SVG_NS, name);
  for (const [key, value] of Object.entries(attributes)) {
    node.setAttribute(key, String(value));
  }
  if (parent) parent.append(node);
  return node;
}

export function createSvgText(parent, attributes = {}, value = "") {
  const node = createSvgNode("text", attributes, parent);
  node.textContent = String(value);
  return node;
}

export function createChartReadout({
  className = "plant-overview-chart-readout",
  copyClassName = "plant-overview-chart-readout-copy",
} = {}) {
  const output = text("output", className);
  output.classList.add("wd-glass--surface", "wd-glass-popup");
  const copy = text("span", copyClassName);
  output.append(copy);
  output.setAttribute("aria-live", "polite");
  output.setAttribute("aria-atomic", "true");
  return {output, copy};
}

export function createSampledSmoothPath(values, {
  width = 1000,
  height = 220,
  maxPoints = width,
  mapY = value => height - value,
} = {}) {
  const source = Array.isArray(values) ? values : [];
  if (!source.length) {
    return {path:"", sourcePointCount:0, renderedPointCount:0};
  }
  const targetPoints = Math.max(8, Math.floor(maxPoints || width));
  const runs = sampledRuns(source, targetPoints);
  if (!runs.length) {
    return {path:"", sourcePointCount:source.length, renderedPointCount:0};
  }
  let path = "";
  let renderedPointCount = 0;
  for (const run of runs) {
    const points = run.indexes.flatMap((index) => {
      const value = finiteChartValue(source[index]);
      if (value === null) return [];
      return [{
        x:source.length <= 1 ? width / 2 : index / (source.length - 1) * width,
        y:clampChartValue(Number(mapY(value, index)), 0, height),
      }];
    });
    if (!points.length) continue;
    renderedPointCount += points.length;
    path += `M${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`;
    for (let index = 0; index < points.length - 1; index += 1) {
      const p0 = points[Math.max(0, index - 1)];
      const p1 = points[index];
      const p2 = points[index + 1];
      const p3 = points[Math.min(points.length - 1, index + 2)];
      const c1x = p1.x + (p2.x - p1.x) / 3;
      const c2x = p1.x + (p2.x - p1.x) * 2 / 3;
      const c1y = clampChartValue(
        p1.y + (p2.y - p0.y) / 9,
        0,
        height,
      );
      const c2y = clampChartValue(
        p2.y - (p3.y - p1.y) / 9,
        0,
        height,
      );
      path += `C${c1x.toFixed(2)} ${c1y.toFixed(2)} ${c2x.toFixed(2)} ${c2y.toFixed(2)} ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`;
    }
  }
  return {
    path,
    sourcePointCount:source.length,
    renderedPointCount,
  };
}
