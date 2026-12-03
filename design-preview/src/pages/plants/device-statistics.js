import {createTextElement as text} from "../../foundations/dom.js";
import {assetURL, createMaskedIcon} from "../../components/icons.js";

const SVG_NS = "http://www.w3.org/2000/svg";
let chartSequence = 0;
const impactIconFiles = Object.freeze({
  "Coal saved": assetURL("plants/statistics/coal.svg"),
  "CO2 emission avoided": assetURL("plants/statistics/co2.svg"),
  "Trees saved": assetURL("plants/statistics/tree.svg"),
});

function finite(value) {
  if (value === null || value === undefined || value === "") return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function metricValue(value, unit = "") {
  return Number.isFinite(value)
    ? `${Number(value.toFixed(2)).toLocaleString("en", {
        maximumFractionDigits: 2,
      })}${unit ? ` ${unit}` : ""}`
    : "--";
}

function energyValue(value) {
  if (!Number.isFinite(value)) return "--";
  const magnitude = Math.abs(value);
  if (magnitude >= 1_000_000_000) return metricValue(value / 1_000_000_000, "TWh");
  if (magnitude >= 1_000_000) return metricValue(value / 1_000_000, "GWh");
  if (magnitude >= 1_000) return metricValue(value / 1_000, "MWh");
  return metricValue(value, "kWh");
}

function massValue(value) {
  if (!Number.isFinite(value)) return "--";
  return Math.abs(value) >= 1000
    ? metricValue(value / 1000, "t")
    : metricValue(value, "kg");
}

function percentageValue(value) {
  return Number.isFinite(value) ? `${metricValue(value)}%` : "--";
}

function sourceRatio(solar, grid) {
  const solarValue = finite(solar) ?? 0;
  const gridValue = finite(grid) ?? 0;
  const total = solarValue + gridValue;
  return total > 0 ? (solarValue / total) * 100 : 0;
}

function createBatteryTrend(values) {
  const points = (Array.isArray(values) ? values : []).map(value => finite(value) ?? 0);
  const wrapper = text("div", "plant-device-statistics-trend");
  const plot = text("div", "plant-device-statistics-trend-plot");
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.classList.add("plant-device-statistics-trend-chart");
  svg.setAttribute("viewBox", "0 0 240 64");
  svg.setAttribute("preserveAspectRatio", "none");
  svg.setAttribute("role", "img");
  const latest = points.at(-1);
  const minimum = points.length ? Math.min(...points) : null;
  const maximum = points.length ? Math.max(...points) : null;
  svg.setAttribute(
    "aria-label",
    points.length
      ? `Total charge trend for ${points.length} days, minimum ${metricValue(minimum)}, maximum ${metricValue(maximum)}, latest ${metricValue(latest)}`
      : "No recent total charge trend is available",
  );

  if (points.length) {
    const gradientId = `plant-battery-statistics-fill-${++chartSequence}`;
    const defs = document.createElementNS(SVG_NS, "defs");
    const gradient = document.createElementNS(SVG_NS, "linearGradient");
    gradient.id = gradientId;
    gradient.setAttribute("x1", "0");
    gradient.setAttribute("x2", "0");
    gradient.setAttribute("y1", "0");
    gradient.setAttribute("y2", "1");
    const top = document.createElementNS(SVG_NS, "stop");
    top.setAttribute("offset", "0");
    top.setAttribute("stop-color", "currentColor");
    top.setAttribute("stop-opacity", ".24");
    const bottom = document.createElementNS(SVG_NS, "stop");
    bottom.setAttribute("offset", "1");
    bottom.setAttribute("stop-color", "currentColor");
    bottom.setAttribute("stop-opacity", "0");
    gradient.append(top, bottom);
    defs.append(gradient);
    svg.append(defs);

    const span = Math.max(1, maximum - minimum);
    const flat = maximum === minimum;
    const coordinates = points.map((value, index) => {
      const x = points.length === 1 ? 120 : (index / (points.length - 1)) * 232 + 4;
      const y = flat ? 32 : 56 - ((value - minimum) / span) * 44;
      return [x, y];
    });
    const linePath = coordinates
      .map(([x, y], index) => `${index ? "L" : "M"}${x.toFixed(2)} ${y.toFixed(2)}`)
      .join(" ");
    const areaPath = `${linePath} L${coordinates.at(-1)[0].toFixed(2)} 60 L4 60 Z`;
    const area = document.createElementNS(SVG_NS, "path");
    area.classList.add("plant-device-statistics-trend-area");
    area.setAttribute("d", areaPath);
    area.setAttribute("fill", `url(#${gradientId})`);
    const line = document.createElementNS(SVG_NS, "path");
    line.classList.add("plant-device-statistics-trend-line");
    line.setAttribute("d", linePath);
    svg.append(area, line);
    const last = text("span", "plant-device-statistics-trend-last");
    last.style.setProperty("--plant-statistics-dot-y", `${(coordinates.at(-1)[1] / 64) * 100}%`);
    plot.append(last);
  } else {
    const empty = document.createElementNS(SVG_NS, "path");
    empty.classList.add("plant-device-statistics-trend-empty");
    empty.setAttribute("d", "M4 32 H236");
    svg.append(empty);
  }

  plot.prepend(svg);
  wrapper.append(
    text(
      "span",
      "plant-device-statistics-trend-caption",
      points.length ? "Recent 30 days trend" : "No recent trend data",
      "Caption1/Regular",
    ),
    plot,
  );
  return wrapper;
}

function createBatteryReading(label, value) {
  const item = text("div", "plant-device-statistics-battery-reading");
  item.append(
    text("strong", "plant-device-statistics-battery-value", value, "Headline/Emphasized"),
    text("span", "plant-device-statistics-battery-label", label, "Caption1/Regular"),
  );
  return item;
}

function createImpactItem(label, value) {
  const item = text(
    "section",
    "plant-device-statistics-card plant-device-statistics-impact-item",
  );
  const icon = createMaskedIcon(impactIconFiles[label], {
    className: "plant-device-statistics-impact-icon",
  });
  const copy = text("span", "plant-device-statistics-impact-copy");
  copy.append(
    text("strong", "plant-device-statistics-impact-value", value, "Headline/Emphasized"),
    text("span", "plant-device-statistics-impact-label", label, "Caption1/Regular"),
  );
  item.append(icon, copy);
  return item;
}

function batteryBody(data) {
  const layout = text("div", "plant-device-statistics-layout is-battery");
  const main = text("section", "plant-device-statistics-card is-battery-main");
  const readings = text("div", "plant-device-statistics-battery-readings");
  readings.append(
    createBatteryReading("Total charged", energyValue(data?.totalChargeKwh)),
    createBatteryReading("Total discharged", energyValue(data?.totalDischargeKwh)),
  );
  main.append(readings, createBatteryTrend(data?.totalChargeTrend));

  const impact = text("div", "plant-device-statistics-impact-list");
  impact.append(
    createImpactItem("Coal saved", massValue(data?.coalSavedKg)),
    createImpactItem("CO2 emission avoided", massValue(data?.carbonDioxideKg)),
    createImpactItem(
      "Trees saved",
      Number.isFinite(data?.treesSaved) ? metricValue(data.treesSaved) : "--",
    ),
  );
  layout.append(main, impact);
  return layout;
}

function createHeaterRing(percent, period) {
  const ring = text("div", "plant-device-statistics-concentric-ring");
  const radius = 39;
  const circumference = 2 * Math.PI * radius;
  const value = Math.max(0, Math.min(100, finite(percent) ?? 0));
  ring.setAttribute("role", "img");
  ring.setAttribute("aria-label", `${period} solar ratio ${percentageValue(value)}`);
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("viewBox", "0 0 100 100");
  const track = document.createElementNS(SVG_NS, "circle");
  track.classList.add("plant-device-statistics-ring-track");
  track.setAttribute("cx", "50");
  track.setAttribute("cy", "50");
  track.setAttribute("r", String(radius));
  const arc = document.createElementNS(SVG_NS, "circle");
  arc.classList.add(
    "plant-device-statistics-ring-value",
    period === "Today" ? "is-today" : "is-total",
  );
  arc.setAttribute("cx", "50");
  arc.setAttribute("cy", "50");
  arc.setAttribute("r", String(radius));
  arc.setAttribute("stroke-dasharray", `${(value / 100) * circumference} ${circumference}`);
  arc.setAttribute("transform", "rotate(-90 50 50)");
  const center = document.createElementNS(SVG_NS, "text");
  center.classList.add("plant-device-statistics-ring-center");
  center.setAttribute("x", "50");
  center.setAttribute("y", "54");
  center.setAttribute("text-anchor", "middle");
  center.textContent = percentageValue(value);
  svg.append(track, arc, center);
  ring.append(svg);
  return ring;
}

function createHeaterCell(label, value, tone = "") {
  const cell = text("div", `plant-device-statistics-heater-cell${tone ? ` is-${tone}` : ""}`);
  cell.append(
    text("strong", "plant-device-statistics-heater-value", value, "Headline/Emphasized"),
    text("span", "plant-device-statistics-heater-label", label, "Caption2/Regular"),
  );
  return cell;
}

function createHeaterPeriod(period, solar, grid) {
  const section = text("section", "plant-device-statistics-heater-period");
  const body = text("div", "plant-device-statistics-heater-period-body");
  const content = text("div", "plant-device-statistics-heater-period-content");
  const metrics = text("div", "plant-device-statistics-heater-metrics");
  metrics.append(
    createHeaterCell("Solar energy", energyValue(solar), "solar"),
    createHeaterCell("Grid energy", energyValue(grid)),
    createHeaterCell("Consumption ratio", percentageValue(sourceRatio(solar, grid))),
  );
  content.append(
    text("h3", "plant-device-statistics-heater-period-title", period, "Footnote/Emphasized"),
    metrics,
  );
  body.append(createHeaterRing(sourceRatio(solar, grid), period), content);
  section.append(body);
  return section;
}

function heaterBody(data) {
  const todaySolar = finite(data?.todaySolarKwh);
  const todayGrid = finite(data?.todayGridKwh);
  const totalSolar = finite(data?.totalSolarKwh);
  const totalGrid = finite(data?.totalGridKwh);
  const layout = text("div", "plant-device-statistics-layout is-heater");
  layout.append(
    createHeaterPeriod("Today", todaySolar, todayGrid),
    createHeaterPeriod("Total", totalSolar, totalGrid),
  );
  return layout;
}

function stateMessage(message, {error = false} = {}) {
  const host = text(
    "div",
    `plant-device-statistics-state${error ? " is-error" : ""}`,
  );
  host.setAttribute("role", error ? "alert" : "status");
  host.append(text("p", "plant-device-statistics-state-copy", message, "Footnote/Regular"));
  return host;
}

export function createDeviceStatistics({
  deviceType,
  subSysId,
  initialData = null,
  load = null,
} = {}) {
  const label = deviceType === "heater" ? "Heater" : "Battery";
  const section = text(
    "section",
    "plant-overview-stats plant-overview-device-statistics",
  );
  section.dataset.deviceStatistics = deviceType;
  section.setAttribute("aria-label", `${label} statistics`);
  const head = text("div", "plant-overview-stats-head");
  head.append(
    text("h2", "plant-overview-stats-title", "Statistics", "Subheadline/Emphasized"),
  );
  const body = text("div", "plant-overview-device-statistics-body");
  body.setAttribute("aria-live", "polite");
  section.append(head, body);

  let disposed = false;
  let requestId = 0;
  let currentData = initialData;

  function renderData(data) {
    currentData = data;
    section.dataset.statisticsState = "ready";
    body.removeAttribute("aria-busy");
    body.replaceChildren(deviceType === "heater" ? heaterBody(data) : batteryBody(data));
  }

  function renderLoading() {
    section.dataset.statisticsState = "loading";
    body.setAttribute("aria-busy", "true");
    body.replaceChildren(stateMessage("Loading statistics"));
  }

  function renderError() {
    section.dataset.statisticsState = "error";
    body.removeAttribute("aria-busy");
    const message = stateMessage("Statistics unavailable", {error: true});
    const retry = text("button", "plant-device-statistics-retry wd-control-state");
    retry.type = "button";
    retry.append(
      text("span", "plant-device-statistics-retry-label wd-control-label", "Retry", "Footnote/Regular"),
    );
    retry.addEventListener("click", () => void requestStatistics());
    message.append(retry);
    body.replaceChildren(message);
  }

  async function requestStatistics() {
    if (!load || !subSysId) {
      if (currentData) renderData(currentData);
      else renderError();
      return;
    }
    const id = ++requestId;
    renderLoading();
    try {
      const data = await load(deviceType, subSysId);
      if (disposed || id !== requestId) return;
      if (!data) {
        renderError();
        return;
      }
      renderData(data);
    } catch {
      if (!disposed && id === requestId) renderError();
    }
  }

  if (initialData) renderData(initialData);
  else if (load && subSysId) void requestStatistics();
  else renderError();

  return {
    element: section,
    controls: [],
    refresh(nextData) {
      if (nextData) renderData(nextData);
      else void requestStatistics();
    },
    destroy() {
      disposed = true;
      requestId += 1;
    },
  };
}
