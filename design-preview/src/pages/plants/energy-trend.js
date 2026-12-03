import {createTextElement as text} from "../../foundations/dom.js";
import {motionDuration,motionEasing,reducedMotion} from "../../foundations/motion.js";
import {applyTypeStyle} from "../../foundations/typography.js";
import {createStandardButton} from "../../components/controls.js";
import {
  createSampledSmoothPath,
  createSvgNode as svgNode,
} from "../../components/chart-primitives.js";
import {createConfirmDialog} from "../../components/confirm-dialog.js";
import {createDatePicker} from "../../components/date-picker.js";
import {createHoverPanelBinder} from "../../components/hover-panel.js";
import {assetURL,createMaskedIcon,opaqueMaskURL} from "../../components/icons.js";
import {menuList,menuRow,mountMenu} from "../../components/menu-popover.js";
import {
  createDialogTitleIcon,
  createModalDialog,
} from "../../components/modal-dialog.js";
import {createScrollFeedback} from "../../components/scroll-feedback.js";
import {createSegmentedControl} from "../../components/segmented-control.js";
import {createSelectControl} from "../../components/select-control.js";
import {createSkeleton} from "../../components/skeleton.js";
import {
  trendBatteryGroupTitle,
  trendFieldMeta,
  trendLegendVisible,
} from "./trend-field-meta.js";

const DAY = 24 * 60 * 60 * 1000;
const PLOT_WIDTH = 1000;
const PLOT_HEIGHT = 220;
const REALTIME_POLL_INTERVAL = 4000;
const AUXILIARY_SETTLE_TIMEOUT = 1200;
const FLAT_TREND_DEVICES = new Set(["bms", "heater"]);
const CELL_CATEGORY_OPTIONS = Object.freeze([
  {id: "module-voltage", label: "Module voltage", unit: "V"},
  {id: "cell-voltage", label: "Cell voltage", unit: "V"},
  {id: "balance-status", label: "Balance status", unit: ""},
  {id: "cluster-soc", label: "Cluster SOC", unit: "%"},
  {id: "module-balance", label: "Module balance", unit: ""},
]);
const DEFAULT_CELL_CATEGORIES = Object.freeze([
  "cell-voltage",
  "cluster-soc",
]);
const CELL_BATTERY_COLORS = Object.freeze([
  "--wd-accent-orange",
  "--wd-accent-green",
  "--wd-accent-blue",
  "--wd-accent-purple",
  "--wd-accent-red",
]);
const TREND_PRESETS = Object.freeze([
  "Realtime",
  "Today",
  "Last 2 days",
  "Last 3 hours",
  "Yesterday",
  "Last 7 days",
  "Last 12 hours",
  "This month",
  "Last 30 days",
  "Last 24 hours",
  "This year",
  "Last 12 months",
  "Custom range",
]);
const STUB_TAG_STORAGE_KEY = "wattdesk.energy-trend.tags.v1";
const GROUP_ORDER = [
  "pv",
  "genset",
  "gridMeter",
  "backup",
  "status",
  "battery1",
  "battery2",
  "inverter",
  "gridLoad",
  "gridTied",
];
const GROUP_META = Object.freeze({
  pv: {
    title: "PV",
    icon: "plants/trend/pv.svg",
    labelWidth: 40,
    colors: ["--wd-accent-yellow", "--wd-accent-orange", "--wd-accent-pink"],
  },
  battery1: {
    title: "Battery #1",
    icon: "plants/trend/battery.svg",
    labelWidth: 56,
    colors: ["--wd-accent-green", "--wd-accent-mint", "--wd-accent-teal"],
  },
  battery2: {
    title: "Battery #2",
    icon: "plants/trend/battery.svg",
    labelWidth: 56,
    colors: ["--wd-accent-green", "--wd-accent-mint", "--wd-accent-teal"],
  },
  genset: {
    title: "Genset",
    icon: "plants/trend/genset.svg",
    labelWidth: 60,
    colors: ["--wd-accent-red", "--wd-accent-orange"],
  },
  gridMeter: {
    title: "Grid(Meter)",
    icon: "plants/trend/grid_meter.svg",
    labelWidth: 82,
    colors: ["--wd-accent-blue", "--wd-accent-cyan", "--wd-accent-indigo"],
  },
  backup: {
    title: "Backup Load",
    icon: "plants/trend/backup_load.svg",
    labelWidth: 88,
    colors: ["--wd-accent-purple", "--wd-accent-pink", "--wd-accent-teal"],
  },
  inverter: {
    title: "Inverter AC",
    icon: "plants/trend/grid_inverter.svg",
    labelWidth: 90,
    colors: ["--wd-accent-teal", "--wd-accent-cyan", "--wd-accent-green"],
  },
  gridTied: {
    title: "Grid-Tied Inverter",
    icon: "plants/trend/grid_inverter.svg",
    labelWidth: 88,
    colors: ["--wd-accent-indigo", "--wd-accent-blue"],
  },
  gridLoad: {
    title: "Grid Load",
    icon: "plants/trend/grid_load.svg",
    labelWidth: 82,
    colors: ["--wd-accent-blue", "--wd-accent-cyan", "--wd-accent-indigo"],
  },
  status: {
    title: "Status",
    icon: "plants/trend/status.svg",
    labelWidth: 52,
    colors: ["--wd-accent-orange", "--wd-accent-red"],
  },
});
const GROUP_ID_BY_NAME = Object.freeze({
  PV: "pv",
  Genset: "genset",
  "Grid(Meter)": "gridMeter",
  "Backup Load": "backup",
  Status: "status",
  "Battery #1": "battery1",
  "Battery #2": "battery2",
  "Inverter AC": "inverter",
  "Grid-Tied Inverter": "gridTied",
  "Grid Load": "gridLoad",
});
const GROUP_FIELD_ORDER = Object.freeze({
  pv: [
    "pvTotalPower",
    "pv1Power", "pv1Voltage", "pv1Current",
    "pv2Power", "pv2Voltage", "pv2Current",
    "pv3Power", "pv3Voltage", "pv3Current",
    "pv4Power", "pv4Voltage", "pv4Current",
  ],
  battery1: [
    "bat1PowerTotal", "bmsBat1Soc", "bat1Power",
    "bat1Voltage", "bat1Current",
    "bmsBat1ChargeLimitCurrent", "bmsBat1DischargeLimitCurrent",
    "bmsBat1MaxTemperatureCell", "bmsBat1MinTemperatureCell",
    "bmsBat1MaxVoltageCell", "bmsBat1MinVoltageCell",
  ],
  battery2: [
    "bat2PowerTotal", "bat1PowerTotal", "bmsBat2Soc", "bat2Power",
    "bat2Voltage", "bat2Current",
    "bmsBat2ChargeLimitCurrent", "bmsBat2DischargeLimitCurrent",
    "bmsBat2MaxTemperatureCell", "bmsBat2MinTemperatureCell",
    "bmsBat2MaxVoltageCell", "bmsBat2MinVoltageCell",
  ],
  genset: [
    "gensetTotalPower", "dieselFrequency",
    "gensetL1Power", "gensetL1Voltage", "gensetL1Current",
    "gensetL2Power", "gensetL2Voltage", "gensetL2Current",
    "gensetL3Power", "gensetL3Voltage", "gensetL3Current",
  ],
  gridMeter: [
    "gridActivePowerTotal", "meterFrequency",
    "gridActivePowerA", "gridVoltageA", "gridCurrentA",
    "gridActivePowerB", "gridVoltageB", "gridCurrentB",
    "gridActivePowerC", "gridVoltageC", "gridCurrentC",
  ],
  backup: [
    "backupActivePowerTotal", "inverterFrequency",
    "backupActivePowerA", "backupVoltageA", "backupCurrentA",
    "backupActivePowerB", "backupVoltageB", "backupCurrentB",
    "backupActivePowerC", "backupVoltageC", "backupCurrentC",
  ],
  inverter: [
    "inverterActivePowerTotal", "inverterPowerFactorTotal", "gridFrequency",
    "inverterActivePowerA", "inverterVoltageA", "inverterCurrentA",
    "inverterActivePowerB", "inverterVoltageB", "inverterCurrentB",
    "inverterActivePowerC", "inverterVoltageC", "inverterCurrentC",
  ],
  gridTied: [
    "gridTiedInverterActivePowerTotal",
    "gridTiedInverterActivePowerA",
    "gridTiedInverterActivePowerB",
    "gridTiedInverterActivePowerC",
  ],
  gridLoad: [
    "onGridActivePowerTotal",
    "onGridActivePowerA",
    "onGridActivePowerB",
    "onGridActivePowerC",
  ],
  status: ["acInternalTemperature", "errorFault"],
});
const METRIC_OVERRIDES = Object.freeze({
  solar: ["Solar", "kW", "pv"],
  home: ["Home use", "kW", "gridLoad"],
  grid: ["Grid exchange", "kW", "gridMeter"],
  charge: ["Battery power", "kW", "battery1"],
  soc: ["State of charge", "%", "battery1"],
  temperature: ["Temperature", "°C", "status"],
  chargeCurrentLimit: ["Charge current limit", "A", "battery1"],
  dischargeCurrentLimit: ["Discharge current limit", "A", "battery1"],
  maxVoltage: ["Max. cell voltage", "V", "battery1"],
  minVoltage: ["Min. cell voltage", "V", "battery1"],
  power: ["Battery power", "kW", "battery1"],
  soh: ["State of health", "%", "battery1"],
  current: ["Battery current", "A", "battery1"],
  voltage: ["Battery voltage", "V", "battery1"],
  totalCharge: ["Total charge", "kWh", "battery1"],
  totalDischarge: ["Total discharge", "kWh", "battery1"],
  heating: ["Heating power", "kW", "inverter"],
  target: ["Target temperature", "°C", "status"],
  return: ["Return temperature", "°C", "status"],
  currentPower: ["current Power", "kW", "status"],
  targetPower: ["target Total Power", "kW", "status"],
  targetTemp: ["target Temp", "°C", "status"],
  maxTemp: ["max Temp", "°C", "status"],
  currentTemp: ["current Temp", "°C", "status"],
  solarPower: ["solar Power", "kW", "status"],
  gridPower: ["grid Power", "kW", "status"],
  voltageL1: ["voltage L1", "V", "status"],
  currentL1: ["current L1", "A", "status"],
  pvTotalPower: ["Solar power", "kW", "pv"],
  bat1PowerTotal: ["Battery power", "kW", "battery1"],
  bat1Power: ["Battery DC power", "kW", "battery1"],
  bat2PowerTotal: ["Battery #2 power", "kW", "battery2"],
  bat2Power: ["Battery #2 DC power", "kW", "battery2"],
  bmsBat1Soc: ["Battery SOC", "%", "battery1"],
  bmsBat2Soc: ["Battery #2 SOC", "%", "battery2"],
  gensetTotalPower: ["Generator power", "kW", "genset"],
  dieselFrequency: ["Generator frequency", "Hz", "genset"],
  gridActivePowerTotal: ["Grid meter power", "kW", "gridMeter"],
  onGridActivePowerTotal: ["On-grid load", "kW", "gridLoad"],
  backupActivePowerTotal: ["Backup load", "kW", "backup"],
  inverterActivePowerTotal: ["Inverter AC power", "kW", "inverter"],
  inverterFrequency: ["Inverter frequency", "Hz", "inverter"],
  acInternalTemperature: ["Inverter temperature", "°C", "status"],
  gridTiedInverterActivePowerTotal: ["Grid-tied inverter power", "kW", "gridTied"],
  errorFault: ["Fault & warning", "", "status"],
});
const DEVICE_TYPE_TO_TREND = Object.freeze({inverter: 3, bms: 0, heater: 1});
const STUB_DEFAULT_FIELDS = Object.freeze({
  bms: Object.freeze([
    "soc",
    "chargeCurrentLimit",
    "dischargeCurrentLimit",
    "maxVoltage",
    "minVoltage",
    "power",
  ]),
});
const STUB_FIELDS = Object.freeze({
  inverter: Object.freeze([
    ["solar", "Solar", "kW", "pv"],
    ["home", "Home use", "kW", "gridLoad"],
    ["grid", "Grid exchange", "kW", "gridMeter"],
    ["errorFault", "Fault & warning", "", "status"],
  ]),
  bms: Object.freeze([
    ["errorFault", "Fault & Warnings", "", "status"],
    ["soc", "State of charge", "%", "battery1"],
    ["chargeCurrentLimit", "Charge current limit", "A", "battery1"],
    ["dischargeCurrentLimit", "Discharge current limit", "A", "battery1"],
    ["maxVoltage", "Max. cell voltage", "V", "battery1"],
    ["minVoltage", "Min. cell voltage", "V", "battery1"],
    ["soh", "State of health", "%", "battery1"],
    ["current", "Battery current", "A", "battery1"],
    ["voltage", "Battery voltage", "V", "battery1"],
    ["power", "Power", "W", "battery1"],
    ["totalCharge", "Total charge", "kWh", "battery1"],
    ["totalDischarge", "Total discharge", "kWh", "battery1"],
  ]),
  heater: Object.freeze([
    ["errorFault", "Fault & Warnings", "", "status"],
    ["currentPower", "Heating Power", "W", "status"],
    ["targetPower", "EMS Target Power", "W", "status"],
    ["targetTemp", "target Temp", "°C", "status"],
    ["maxTemp", "max Temp", "°C", "status"],
    ["currentTemp", "current Temp", "°C", "status"],
    ["solarPower", "Solar Heating", "W", "status"],
    ["gridPower", "Grid Heating", "W", "status"],
    ["voltageL1", "voltage L1", "V", "status"],
    ["currentL1", "current L1", "A", "status"],
  ]),
});

function finite(value) {
  if (value === null || value === undefined || value === "") return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

const timestampFormatters = new Map();

function timestampFormatter(timezone) {
  const key = String(timezone || "");
  if (timestampFormatters.has(key)) return timestampFormatters.get(key);
  const formatter = new Intl.DateTimeFormat("en-GB", {
    timeZone: timezone || undefined,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  });
  timestampFormatters.set(key, formatter);
  return formatter;
}

function pad2(value) {
  return String(value).padStart(2, "0");
}

function hash(value) {
  return [...String(value)].reduce(
    (total, character) => ((total * 31) + character.charCodeAt(0)) >>> 0,
    7,
  );
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function rounded(value, digits = 1) {
  const factor = 10 ** digits;
  return Math.round((Number(value) || 0) * factor) / factor;
}

function waitForAtMost(promise, milliseconds) {
  return new Promise(resolve => {
    const timer = window.setTimeout(() => resolve(false), milliseconds);
    promise.then(() => {
      window.clearTimeout(timer);
      resolve(true);
    }, () => {
      window.clearTimeout(timer);
      resolve(false);
    });
  });
}

function datePartsInZone(timestamp, timezone) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: timezone || undefined,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date(timestamp));
  return Object.fromEntries(
    parts
      .filter(part => part.type !== "literal")
      .map(part => [part.type, Number(part.value)]),
  );
}

function wallDate(timestamp, timezone) {
  const parts = datePartsInZone(timestamp, timezone);
  return new Date(
    parts.year,
    parts.month - 1,
    parts.day,
    parts.hour,
    parts.minute,
    parts.second,
  );
}

function timezoneOffset(timestamp, timezone) {
  const parts = datePartsInZone(timestamp, timezone);
  const represented = Date.UTC(
    parts.year,
    parts.month - 1,
    parts.day,
    parts.hour,
    parts.minute,
    parts.second,
  );
  return represented - timestamp;
}

function wallDateToTimestamp(date, timezone) {
  const target = Date.UTC(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
    date.getHours(),
    date.getMinutes(),
    date.getSeconds(),
  );
  let timestamp = target - timezoneOffset(target, timezone);
  timestamp = target - timezoneOffset(timestamp, timezone);
  return timestamp;
}

function startOfWallDay(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, 0, 0);
}

function endOfWallDay(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 23, 59, 59);
}

function initialRange(now, timezone) {
  const wallNow = wallDate(now.getTime(), timezone);
  return {
    start: startOfWallDay(wallNow),
    end: endOfWallDay(wallNow),
    preset: "Today",
    isRealtime: false,
  };
}

function cloneRange(range) {
  return {
    start: new Date(range.start),
    end: new Date(range.end),
    preset: range.preset || "",
    isRealtime: Boolean(range.isRealtime),
  };
}

function sameWallDay(left, right) {
  return left.getFullYear() === right.getFullYear() &&
    left.getMonth() === right.getMonth() &&
    left.getDate() === right.getDate();
}

function fullWallMonthRange(range) {
  const lastDay = new Date(
    range.start.getFullYear(),
    range.start.getMonth() + 1,
    0,
  ).getDate();
  return range.start.getFullYear() === range.end.getFullYear() &&
    range.start.getMonth() === range.end.getMonth() &&
    range.start.getDate() === 1 &&
    range.end.getDate() === lastDay;
}

function fullWallYearRange(range) {
  return range.start.getFullYear() === range.end.getFullYear() &&
    range.start.getMonth() === 0 &&
    range.start.getDate() === 1 &&
    range.end.getMonth() === 11 &&
    range.end.getDate() === 31;
}

function shiftRange(range, direction) {
  if (sameWallDay(range.start, range.end)) {
    const start = new Date(range.start);
    const end = new Date(range.end);
    start.setDate(start.getDate() + direction);
    end.setDate(end.getDate() + direction);
    return {
      start,
      end,
      preset: "Custom range",
      isRealtime: false,
    };
  }
  if (fullWallMonthRange(range)) {
    const monthStart = new Date(
      range.start.getFullYear(),
      range.start.getMonth() + direction,
      1,
      range.start.getHours(),
      range.start.getMinutes(),
      range.start.getSeconds(),
    );
    const monthEnd = new Date(
      range.end.getFullYear(),
      range.end.getMonth() + direction + 1,
      0,
      range.end.getHours(),
      range.end.getMinutes(),
      range.end.getSeconds(),
    );
    return {
      start: monthStart,
      end: monthEnd,
      preset: "Custom range",
      isRealtime: false,
    };
  }
  if (fullWallYearRange(range)) {
    return {
      start: new Date(
        range.start.getFullYear() + direction,
        range.start.getMonth(),
        range.start.getDate(),
        range.start.getHours(),
        range.start.getMinutes(),
        range.start.getSeconds(),
      ),
      end: new Date(
        range.end.getFullYear() + direction,
        range.end.getMonth(),
        range.end.getDate(),
        range.end.getHours(),
        range.end.getMinutes(),
        range.end.getSeconds(),
      ),
      preset: "Custom range",
      isRealtime: false,
    };
  }
  const duration = Math.max(1, range.end.getTime() - range.start.getTime());
  return {
    start: new Date(range.start.getTime() + direction * duration),
    end: new Date(range.end.getTime() + direction * duration),
    preset: "Custom range",
    isRealtime: false,
  };
}

function shiftWallMonths(date, months) {
  const shifted = new Date(date);
  const day = shifted.getDate();
  shifted.setDate(1);
  shifted.setMonth(shifted.getMonth() + months);
  const lastDay = new Date(
    shifted.getFullYear(),
    shifted.getMonth() + 1,
    0,
  ).getDate();
  shifted.setDate(Math.min(day, lastDay));
  return shifted;
}

function endOfWallMonth(date) {
  return new Date(date.getFullYear(), date.getMonth() + 1, 0, 23, 59, 59);
}

function endOfWallYear(date) {
  return new Date(date.getFullYear(), 11, 31, 23, 59, 59);
}

function buildTrendPreset(label, wallNow) {
  const hourStart = new Date(wallNow);
  hourStart.setMinutes(0, 0, 0);
  const hourEnd = new Date(wallNow);
  hourEnd.setMinutes(59, 59, 999);
  const relativeHours = value => new Date(wallNow.getTime() - value * 60 * 60 * 1000);
  const relativeDays = value => new Date(wallNow.getTime() - value * DAY);
  let range;
  switch (label) {
    case "Realtime":
      range = {start: hourStart, end: hourEnd, isRealtime: true};
      break;
    case "Today":
      range = {start: startOfWallDay(wallNow), end: endOfWallDay(wallNow)};
      break;
    case "Last 2 days":
      range = {start: relativeDays(2), end: wallNow};
      break;
    case "Last 3 hours":
      range = {start: relativeHours(3), end: wallNow};
      break;
    case "Yesterday":
      range = {
        start: new Date(
          wallNow.getFullYear(),
          wallNow.getMonth(),
          wallNow.getDate() - 1,
        ),
        end: new Date(
          wallNow.getFullYear(),
          wallNow.getMonth(),
          wallNow.getDate() - 1,
          23,
          59,
          59,
        ),
      };
      break;
    case "Last 7 days":
      range = {start: relativeDays(7), end: wallNow};
      break;
    case "Last 12 hours":
      range = {start: relativeHours(12), end: wallNow};
      break;
    case "This month":
      range = {
        start: new Date(wallNow.getFullYear(), wallNow.getMonth(), 1),
        end: endOfWallMonth(wallNow),
      };
      break;
    case "Last 30 days":
      range = {start: relativeDays(30), end: wallNow};
      break;
    case "Last 24 hours":
      range = {start: relativeHours(24), end: wallNow};
      break;
    case "This year":
      range = {
        start: new Date(wallNow.getFullYear(), 0, 1),
        end: endOfWallYear(wallNow),
      };
      break;
    case "Last 12 months":
      range = {start: shiftWallMonths(wallNow, -12), end: wallNow};
      break;
    default:
      return null;
  }
  return {
    start: new Date(range.start),
    end: new Date(range.end),
    preset: label,
    isRealtime: Boolean(range.isRealtime),
  };
}

function calendarDay(value) {
  return new Date(value.getFullYear(), value.getMonth(), value.getDate()).getTime();
}

function formatRangeLabel(range, now, timezone) {
  const wallNow = wallDate(now.getTime(), timezone);
  const today = calendarDay(wallNow);
  const start = calendarDay(range.start);
  const end = calendarDay(range.end);
  if (start === end && start === today) return "Today";
  if (start === end && start === today - DAY) return "Yesterday";
  if (range.preset === "Realtime" || range.preset?.startsWith("Last ")) {
    return range.preset;
  }
  const fullDay = sameWallDay(range.start, range.end);
  const sameMonth = range.start.getFullYear() === range.end.getFullYear() &&
    range.start.getMonth() === range.end.getMonth();
  const fullMonth = fullWallMonthRange(range);
  const fullYear = fullWallYearRange(range);
  const shortMonth = new Intl.DateTimeFormat("en", {month: "short"});
  if (fullDay) return shortMonth.format(range.start) + ` ${range.start.getDate()}`;
  if (fullMonth) {
    return `${shortMonth.format(range.start)} ${range.start.getFullYear()}`;
  }
  if (fullYear) return String(range.start.getFullYear());
  if (range.preset && range.preset !== "Custom range") return range.preset;
  const startDay = `${shortMonth.format(range.start)} ${range.start.getDate()}`;
  const endDay = `${shortMonth.format(range.end)} ${range.end.getDate()}`;
  if (sameMonth) return `${startDay} – ${range.end.getDate()}`;
  if (range.start.getFullYear() === range.end.getFullYear()) {
    return `${startDay} – ${endDay}`;
  }
  return `${startDay}, ${range.start.getFullYear()} – ${endDay}, ${range.end.getFullYear()}`;
}

function formatTimestamp(timestamp, timezone, {clock = false, seconds = false} = {}) {
  try {
    const values = {};
    for (const part of timestampFormatter(timezone).formatToParts(new Date(timestamp))) {
      if (part.type !== "literal") values[part.type] = part.value;
    }
    const value = type => values[type] || "--";
    const time = `${value("hour")}:${value("minute")}${seconds ? `:${value("second")}` : ""}`;
    return clock
      ? time
      : `${value("year")}/${value("month")}/${value("day")} ${time}`;
  } catch {
    return clock ? (seconds ? "--:--:--" : "--:--") : "Date unavailable";
  }
}

function formatValue(value, unit = "", deviceNo = null) {
  if (value === null || value === undefined || !Number.isFinite(Number(value))) return "--";
  const number = Number(value);
  const digits = Math.abs(number) >= 100 ? 0 : Math.abs(number) >= 10 ? 1 : 2;
  const reading = `${number.toFixed(digits)}${unit ? ` ${unit}` : ""}`;
  return deviceNo !== null && deviceNo !== undefined && String(deviceNo).trim()
    ? `${reading}(${deviceNo})`
    : reading;
}

function groupForField(field) {
  if (METRIC_OVERRIDES[field]) return METRIC_OVERRIDES[field][2];
  if (/^pv/i.test(field)) return "pv";
  if (/^(bat2|bmsBat2)/i.test(field)) return "battery2";
  if (/^(bat1|bmsBat1|bat|bms)/i.test(field)) return "battery1";
  if (/^(genset|diesel)/i.test(field)) return "genset";
  if (/^backup/i.test(field)) return "backup";
  if (/^onGrid/i.test(field)) return "gridLoad";
  if (/^gridTied/i.test(field)) return "gridTied";
  if (/^(gridActive|meter|gridFrequency|gridVoltage|gridCurrent)/i.test(field)) return "gridMeter";
  if (/^(inverter|acInternal)/i.test(field)) return "inverter";
  return "status";
}

function unitForField(field) {
  if (METRIC_OVERRIDES[field]) return METRIC_OVERRIDES[field][1];
  if (/Soc$/i.test(field)) return "%";
  if (/Frequency$/i.test(field)) return "Hz";
  if (/Voltage/i.test(field)) return "V";
  if (/Current/i.test(field)) return "A";
  if (/Temperature/i.test(field)) return "°C";
  if (/PowerFactor/i.test(field)) return "";
  if (/Power/i.test(field)) return "kW";
  return "";
}

function labelForField(field) {
  if (METRIC_OVERRIDES[field]) return METRIC_OVERRIDES[field][0];
  return String(field)
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/\bSoc\b/g, "SOC")
    .replace(/\bPv\b/g, "PV")
    .replace(/\bBms\b/g, "BMS")
    .replace(/\bBat\b/g, "Battery")
    .replace(/\bAc\b/g, "AC")
    .replace(/\bDc\b/g, "DC")
    .replace(/\s+/g, " ")
    .trim();
}

function subgroupForField(field) {
  const pv = field.match(/^pv([1-4])(Power|Voltage|Current)$/);
  if (pv) return {subgroup: `PV #${pv[1]}`, alias: pv[2]};
  const genset = field.match(/^gensetL([123])(Power|Voltage|Current)$/);
  if (genset) return {subgroup: `Genset L${genset[1]}`, alias: genset[2]};
  const phase = field.match(/^(grid|backup|inverter|onGrid)(ActivePower|Voltage|Current)([ABC])$/);
  if (phase) {
    const prefix = {
      grid: "Meter_Grid",
      backup: "Backup Load",
      inverter: "Inverter_Grid",
      onGrid: "On-Grid Load",
    }[phase[1]];
    const line = {A: "L1", B: "L2", C: "L3"}[phase[3]];
    return {
      subgroup: `${prefix}${line}`,
      alias: phase[2] === "ActivePower" ? "Power" : phase[2],
    };
  }
  const batteryLimits = field.match(/^bmsBat([12])(Charge|Discharge)LimitCurrent$/);
  if (batteryLimits) {
    return {
      subgroup: "",
      alias: batteryLimits[2] === "Charge" ? "CCL" : "DCL",
    };
  }
  const batteryCells = field.match(/^bmsBat([12])(Max|Min)(VoltageCell|TemperatureCell)$/);
  if (batteryCells) {
    return {
      subgroup: "",
      alias: `${batteryCells[2]}. ${batteryCells[3] === "VoltageCell" ? "Cell Voltage" : "Temperature"}`,
    };
  }
  const batteryPair = field.match(/^(?:bat[12]|bmsBat[12])(Voltage|Current)$/);
  if (batteryPair) return {subgroup: "", alias: batteryPair[1]};
  return {subgroup: "", alias: ""};
}

function clusterKeyForField(field) {
  const electrical = field.match(/^((?:bat[12]|bmsBat[12]))(?:Voltage|Current)$/);
  if (electrical) return `${electrical[1]}:electrical`;
  const limits = field.match(/^((?:bmsBat[12]))(?:Charge|Discharge)LimitCurrent$/);
  if (limits) return `${limits[1]}:limits`;
  const temperature = field.match(/^((?:bmsBat[12]))(?:Max|Min)TemperatureCell$/);
  if (temperature) return `${temperature[1]}:temperature`;
  const cellVoltage = field.match(/^((?:bmsBat[12]))(?:Max|Min)VoltageCell$/);
  if (cellVoltage) return `${cellVoltage[1]}:cell-voltage`;
  if (/^gridTiedInverterActivePower[ABC]$/.test(field)) return "grid-tied:phases";
  if (/^onGridActivePower[ABC]$/.test(field)) return "grid-load:phases";
  return "";
}

function metricForField(field) {
  const group = groupForField(field);
  const groupMeta = GROUP_META[group] || GROUP_META.status;
  const palette = groupMeta.colors;
  const fallbackColor = palette[hash(field) % palette.length];
  const onlineMeta = trendFieldMeta(field);
  const nested = onlineMeta || subgroupForField(field);
  const label = labelForField(field);
  const subgroup = nested.subgroup || "";
  return {
    field,
    label,
    menuLabel: onlineMeta ? (onlineMeta.alias || onlineMeta.name) : label,
    onlineName: onlineMeta?.name || label,
    unit: onlineMeta?.unit ?? unitForField(field),
    group,
    groupTitle: groupMeta.title,
    subgroup,
    cluster: subgroup || clusterKeyForField(field),
    alias: nested.alias || label,
    color: onlineMeta?.color || `var(${fallbackColor})`,
  };
}

function groupMetrics(metrics) {
  const groups = new Map(GROUP_ORDER.map(id => [id, []]));
  for (const metric of metrics) {
    if (!groups.has(metric.group)) groups.set(metric.group, []);
    groups.get(metric.group).push(metric);
  }
  return [...groups.entries()]
    .filter(([, items]) => items.length)
    .map(([id, items]) => ({
      id,
      ...(GROUP_META[id] || GROUP_META.status),
      items: (() => {
        const order = GROUP_FIELD_ORDER[id] || [];
        const position = new Map(order.map((field, index) => [field, index]));
        return items
          .map((item, index) => ({item, index}))
          .sort((left, right) => {
            const leftOrder = position.get(left.item.field);
            const rightOrder = position.get(right.item.field);
            if (leftOrder === undefined && rightOrder === undefined) return left.index - right.index;
            if (leftOrder === undefined) return 1;
            if (rightOrder === undefined) return -1;
            return leftOrder - rightOrder;
          })
          .map(entry => entry.item);
      })(),
      entries: (() => {
        const order = GROUP_FIELD_ORDER[id] || [];
        const position = new Map(order.map((field, index) => [field, index]));
        const sorted = items
          .map((item, index) => ({item, index}))
          .sort((left, right) => {
            const leftOrder = position.get(left.item.field);
            const rightOrder = position.get(right.item.field);
            if (leftOrder === undefined && rightOrder === undefined) return left.index - right.index;
            if (leftOrder === undefined) return 1;
            if (rightOrder === undefined) return -1;
            return leftOrder - rightOrder;
          })
          .map(entry => entry.item);
        const entries = [];
        for (const item of sorted) {
          if (!item.cluster) {
            entries.push({cluster: "", label: "", items: [item]});
            continue;
          }
          const previous = entries.at(-1);
          if (previous?.cluster === item.cluster) previous.items.push(item);
          else entries.push({cluster: item.cluster, label: item.subgroup, items: [item]});
        }
        return entries;
      })(),
    }));
}

function balancedReadoutRows(groups, columnCount) {
  const rows = groups.flatMap(group =>
    group.items.map(metric => ({group, metric}))
  );
  if (columnCount <= 1) return [rows];
  const segmentHeight = (start, end) => {
    let groupsInRange = 0;
    for (let index = start; index < end; index += 1) {
      if (index === start || rows[index].group.id !== rows[index - 1].group.id) {
        groupsInRange += 1;
      }
    }
    return end - start + groupsInRange * 2;
  };
  let best = null;
  const visit = (start, remaining, chunks) => {
    if (remaining === 1) {
      const next = [...chunks, [start, rows.length]];
      const totals = next.map(([from, to]) => segmentHeight(from, to));
      const score = Math.max(...totals) + (Math.max(...totals) - Math.min(...totals)) * .1;
      if (!best || score < best.score) best = {score, chunks: next};
      return;
    }
    const endLimit = rows.length - remaining + 1;
    for (let end = start + 1; end <= endLimit; end += 1) {
      visit(end, remaining - 1, [...chunks, [start, end]]);
    }
  };
  visit(0, columnCount, []);
  return (best?.chunks || [[0, rows.length]])
    .map(([start, end]) => rows.slice(start, end));
}

function batteryPairKey(metric) {
  const field = String(metric.field || "").toLowerCase().replace(/[^a-z0-9]/g, "");
  const label = [
    metric.onlineName,
    metric.menuLabel,
    metric.label,
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
  if (
    /(?:charge|discharge)limitcurrent/.test(field) ||
    /\b(?:ccl|dcl)\b/.test(label) ||
    /(?:charge|discharge) current limit/.test(label)
  ) {
    return "battery-current-limit";
  }
  if (
    /(?:max|min)(?:voltagecell|cellvoltage)/.test(field) ||
    /(?:max|min)\.? cell/.test(label)
  ) {
    return "battery-cell-voltage";
  }
  if (
    /(?:max|min)(?:temperaturecell|celltemperature)/.test(field) ||
    /(?:max|min)\.? temp/.test(label)
  ) {
    return "battery-cell-temperature";
  }
  if (
    /(?:totalcharge|totaldischarge|totalcharged|totaldischarged)/.test(field) ||
    /total (?:charge|discharge|charged|discharged)/.test(label)
  ) {
    return "battery-total-energy";
  }
  const electrical = /(?:voltage|current)/.test(field) &&
    !/(?:limit|max|min|difference)/.test(field) ||
    /(?:^|\s)(?:battery )?(?:voltage|current)$/.test(label) &&
    !/(?:difference|max|min)/.test(label);
  if (electrical) return "battery-electrical";
  return "";
}

function batteryMetricRows(metrics) {
  const rows = [];
  for (let index = 0; index < metrics.length; index += 1) {
    const metric = metrics[index];
    const next = metrics[index + 1];
    const pairKey = batteryPairKey(metric);
    if (pairKey && pairKey === batteryPairKey(next)) {
      rows.push({kind: "pair", items: [metric, next]});
      index += 1;
    } else {
      rows.push({kind: "single", items: [metric]});
    }
  }
  return rows;
}

function metricColumnsFor(count, grouped = false) {
  if (grouped) return 1;
  return Math.max(1, Math.min(4, Number(count) || 1));
}

function stubSeriesFor(deviceType, range, fields) {
  const count = 49;
  const start = wallDateToTimestamp(range.start, "UTC");
  const end = wallDateToTimestamp(range.end, "UTC");
  const times = Array.from({length: count}, (_, index) =>
    Math.round(start + ((end - start) * index) / (count - 1))
  );
  const definitions = STUB_FIELDS[deviceType] || STUB_FIELDS.inverter;
  const metrics = definitions
    .filter(([field]) => !fields || fields.includes(field))
    .map(([field, label, unit, group]) => {
      const groupMeta = GROUP_META[group] || GROUP_META.status;
      return {
        field,
        label,
        unit,
        group,
        groupTitle: groupMeta.title,
        color: trendFieldMeta(field)?.color || `var(${groupMeta.colors[0]})`,
      };
    });
  const series = metrics
    .filter(metric => metric.field !== "errorFault")
    .map((metric, seriesIndex) => {
    const seed = hash(`${deviceType}:${metric.field}`);
    const values = times.map((_, index) => {
      const daylight = Math.max(0, Math.sin(((index - 10) / 24) * Math.PI * 2));
      const jitter = ((seed >> (index % 16)) & 7) / 100;
      const wave = 1.2 + daylight * 5.8 + jitter * 2;
      if (metric.field === "soc") return rounded(68 + daylight * 12 + jitter * 3, 1);
      if (metric.field === "soh") return rounded(97.5 + daylight * .6 + jitter * .2, 1);
      if (metric.field === "maxVoltage") return rounded(3.245 + daylight * .034 + jitter * .002, 3);
      if (metric.field === "minVoltage") return rounded(3.212 + daylight * .031 + jitter * .002, 3);
      if (metric.field === "diffVoltage") return rounded(18 + daylight * 11 + jitter * 4, 1);
      if (metric.field === "chargeCurrentLimit" || metric.field === "dischargeCurrentLimit") {
        return rounded(105 + daylight * 70 + jitter * 8, 1);
      }
      if (metric.field === "current") return rounded(18 + daylight * 21 + jitter * 3, 1);
      if (metric.field === "voltage") return rounded(690 + daylight * 38 + jitter * 3, 1);
      if (metric.field === "power") return rounded(wave * 1000, 0);
      if (metric.field === "maxTemperature") return rounded(27 + daylight * 11 + jitter * 2, 1);
      if (metric.field === "minTemperature") return rounded(22 + daylight * 8 + jitter * 2, 1);
      if (metric.field === "totalCharge" || metric.field === "totalDischarge") {
        return rounded(2360 + index * 4.4 + jitter * 3, 1);
      }
      if (metric.field === "currentPower" || metric.field === "targetPower" ||
        metric.field === "solarPower" || metric.field === "gridPower") {
        return rounded(wave * 260, 0);
      }
      if (metric.field === "targetTemp") return rounded(46 + daylight * 9 + jitter * 2, 1);
      if (metric.field === "maxTemp") return rounded(52 + daylight * 13 + jitter * 2, 1);
      if (metric.field === "currentTemp") return rounded(39 + daylight * 15 + jitter * 2, 1);
      if (metric.field === "voltageL1") return rounded(228 + daylight * 4 + jitter, 1);
      if (metric.field === "currentL1") return rounded(3.4 + daylight * 3.8 + jitter, 1);
      if (metric.field === "temperature" || metric.field === "target" || metric.field === "return") {
        return rounded(34 + daylight * 18 + jitter * 3, 1);
      }
      return rounded(wave * (1 - seriesIndex * .08), 1);
    });
      return {...metric, values};
    });
  const stubClusters = [{
    id: "stub-cluster-1",
    bcuSn: "stub-cluster-1",
    name: "Cluster #1",
    batterys: [
      {id: "stub-battery-1", bmuSn: "stub-battery-1", name: "Bat #1"},
      {id: "stub-battery-2", bmuSn: "stub-battery-2", name: "Bat #2"},
      {id: "stub-battery-3", bmuSn: "stub-battery-3", name: "Bat #3"},
      {id: "stub-battery-4", bmuSn: "stub-battery-4", name: "Bat #4"},
    ],
  }, {
    id: "stub-cluster-2",
    bcuSn: "stub-cluster-2",
    name: "Cluster #2",
    batterys: [
      {id: "stub-battery-5", bmuSn: "stub-battery-5", name: "Bat #1"},
      {id: "stub-battery-6", bmuSn: "stub-battery-6", name: "Bat #2"},
    ],
  }];
  const conditions = [{
    id: `stub:${deviceType}`,
    subSysId: `stub:${deviceType}`,
    name: deviceType === "bms" ? "iStorage-G3" : deviceType === "heater" ? "iHeater" : "iHybrid",
    deviceType,
    clusters: deviceType === "bms" ? stubClusters : [],
  }];
  if (deviceType === "bms") {
    conditions.push({
      id: "stub:bms:cell",
      subSysId: "stub:bms",
      name: "iStorage-G3 (Cell)",
      deviceType: 2,
      clusters: stubClusters,
    });
  }
  return {
    conditions: Object.freeze(conditions),
    activeTrendId: conditions[0].id,
    activeSubSysId: `stub:${deviceType}`,
    legendOptions: Object.freeze(definitions.map(([field, name, unit]) => ({
      field,
      legendId: field,
      defaultShow: field !== "errorFault",
      name,
      unit,
    }))),
    defaultFieldIds: Object.freeze(
      STUB_DEFAULT_FIELDS[deviceType] ||
      definitions
        .map(([field]) => field)
        .filter(field => field !== "errorFault"),
    ),
    times: Object.freeze(times),
    series: Object.freeze(series),
    timezone: "UTC",
  };
}

function stubCellData(range, settings = {}) {
  const count = 49;
  const start = wallDateToTimestamp(range.start, "UTC");
  const end = wallDateToTimestamp(range.end, "UTC");
  const times = Array.from({length: count}, (_, index) =>
    Math.round(start + ((end - start) * index) / (count - 1))
  );
  const bmuSns = Array.isArray(settings.bmuSns)
    ? settings.bmuSns
    : ["stub-battery-1"];
  const datasets = bmuSns.map((bmuSn, batteryIndex) => {
    const batteryNo = batteryIndex + 1;
    const series = Array.from({length: 24}, (_, cellIndex) => {
      return {
        field: `battery${batteryNo}_cell${cellIndex + 1}`,
        kind: "cell-voltage",
        label: `Cell #${cellIndex + 1}`,
        unit: "V",
        values: times.map((_, pointIndex) =>
          rounded(
            3.245 +
            batteryIndex * .004 +
            cellIndex * .00012 +
            Math.sin((pointIndex + cellIndex) / 9) * .003,
            3,
          )
        ),
        points: [],
      };
    });
    series.push(
      {
        field: `battery${batteryNo}_voltage`,
        kind: "module-voltage",
        label: "Module voltage",
        unit: "V",
        values: times.map((_, index) => rounded(51.2 + Math.sin(index / 5) * .3, 2)),
        points: [],
      },
      {
        field: `battery${batteryNo}_moduleBalance`,
        kind: "module-balance",
        label: "Module balance",
        unit: "",
        values: times.map((_, index) => index % 19 === 0 ? 1 : 0),
        points: [],
      },
      {
        field: `battery${batteryNo}_soc`,
        kind: "cluster-soc",
        label: "Cluster SOC",
        unit: "%",
        values: times.map((_, index) => rounded(76 + Math.sin(index / 8) * 1.2, 1)),
        points: [],
      },
    );
    const latestByKind = Object.fromEntries(
      series.map(item => [item.kind, item.values.at(-1)]),
    );
    return {id: `stub-cell-${batteryNo}`, sn: bmuSn, series, latestByKind};
  });
  const cellBalanceData = {
    times,
    datasets: datasets.map((dataset, batteryIndex) => ({
      ...dataset,
      series: dataset.series
        .filter(item => item.kind === "cell-voltage")
        .map((item, cellIndex) => {
          const values = times.map((_, pointIndex) =>
            Math.sin((pointIndex + batteryIndex * 3 + cellIndex) / 7) > .84 ? 1 : 0
          );
          const points = values.map((value, pointIndex) => {
            if (value !== 1) {
              return {
                timestamp: times[pointIndex],
                value,
                metadata: {cellNo: item.label},
              };
            }
            let startIndex = pointIndex;
            while (startIndex > 0 && values[startIndex - 1] === 1) startIndex -= 1;
            let endIndex = pointIndex;
            while (endIndex < values.length - 1 && values[endIndex + 1] === 1) {
              endIndex += 1;
            }
            return {
              timestamp: times[pointIndex],
              value,
              metadata: {
                cellNo: item.label,
                startTime: times[startIndex],
                endTime: endIndex < times.length - 1 ? times[endIndex + 1] : null,
              },
            };
          });
          return {
            ...item,
            kind: "balance-status",
            unit: "",
            values,
            points,
          };
        }),
    })),
  };
  return {
    times,
    datasets,
    cellBalanceData,
    cellMode: true,
    cellSettings: {
      bmuSns,
      categories: settings.categories?.length
        ? [...settings.categories]
        : [...DEFAULT_CELL_CATEGORIES],
    },
  };
}

function yForScaleValue(value, scale) {
  const raw = (Number(value) - scale.min) / Math.max(.0001, scale.span);
  const normalized = (scale.center ?? .5) +
    (raw - .5) * (scale.amplitude ?? 1);
  return PLOT_HEIGHT - clamp(normalized, 0, 1) * PLOT_HEIGHT;
}

function pathForSeries(series, maxPoints) {
  const scale = series._scale || scaleForValues(series.values);
  return createSampledSmoothPath(series.values, {
    width: PLOT_WIDTH,
    height: PLOT_HEIGHT,
    maxPoints,
    mapY: value => yForScaleValue(value, scale),
  });
}

function scaleForValues(values) {
  let min = Infinity;
  let max = -Infinity;
  let count = 0;
  for (const raw of values || []) {
    const value = finite(raw);
    if (value === null) continue;
    min = Math.min(min, value);
    max = Math.max(max, value);
    count += 1;
  }
  if (!count) {
    return {
      min:0,
      span:1,
      center:.5,
      amplitude:1,
      hasData:false,
    };
  }
  if (Math.abs(max - min) < .0001) {
    const padding = Math.max(Math.abs(max) * .08, 1);
    min -= padding;
    max += padding;
  } else {
    const padding = (max - min) * .08;
    min -= padding;
    max += padding;
  }
  return {
    min,
    span: Math.max(.0001, max - min),
    center: .5,
    amplitude: 1,
    hasData: true,
  };
}

function scaleForValueCollections(collections) {
  let min = Infinity;
  let max = -Infinity;
  let count = 0;
  for (const values of collections) {
    for (const raw of values || []) {
      const value = finite(raw);
      if (value === null) continue;
      min = Math.min(min, value);
      max = Math.max(max, value);
      count += 1;
    }
  }
  if (!count) return scaleForValues([]);
  if (Math.abs(max - min) < .0001) {
    const padding = Math.max(Math.abs(max) * .08, 1);
    min -= padding;
    max += padding;
  } else {
    const padding = (max - min) * .08;
    min -= padding;
    max += padding;
  }
  return {
    min,
    span:Math.max(.0001, max - min),
    center:.5,
    amplitude:1,
    hasData:true,
  };
}

function curvesNearlyOverlap(leftValues, rightValues, scale) {
  let overlap = 0;
  let close = 0;
  let totalDelta = 0;
  const length = Math.min(leftValues.length, rightValues.length);
  const step = Math.max(1, Math.floor(length / 160));
  for (let index = 0; index < length; index += step) {
    const left = finite(leftValues[index]);
    const right = finite(rightValues[index]);
    if (left === null || right === null) continue;
    const leftNormalized = (left - scale.min) / Math.max(.0001, scale.span);
    const rightNormalized = (right - scale.min) / Math.max(.0001, scale.span);
    const delta = Math.abs(leftNormalized - rightNormalized);
    overlap += 1;
    totalDelta += delta;
    if (delta <= .035) close += 1;
  }
  return overlap >= 2 &&
    (close / overlap >= .55 || totalDelta / overlap <= .025);
}

export function layoutTrendSeries(series, keyForSeries) {
  const groups = new Map();
  for (const item of series) {
    const key = String(keyForSeries(item) || "default");
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(item);
  }
  const byItem = new Map();
  for (const [key, items] of groups) {
    const scale = scaleForValueCollections(items.map(item => item.values));
    let collides = false;
    for (let leftIndex = 0; leftIndex < items.length && !collides; leftIndex += 1) {
      for (
        let rightIndex = leftIndex + 1;
        rightIndex < items.length;
        rightIndex += 1
      ) {
        if (curvesNearlyOverlap(
          items[leftIndex].values,
          items[rightIndex].values,
          scale,
        )) {
          collides = true;
          break;
        }
      }
    }
    const count = items.length;
    const laneSpan = count <= 2
      ? .36
      : count <= 6
        ? .58
        : count <= 12
          ? .46
          : .34;
    const laneHeight = collides ? laneSpan / count : 0;
    items.forEach((item, index) => {
      const center = collides
        ? .5 - laneSpan / 2 + laneHeight * (index + .5)
        : .5;
      byItem.set(item, {
        ...item,
        _scale: {
          ...scale,
          center,
          amplitude: collides ? Math.max(.008, laneHeight * .78) : 1,
          group: key,
          layered: collides,
        },
      });
    });
  }
  return series.map(item => byItem.get(item));
}

export function hasMultipleTrendClusters(condition) {
  const deviceType = condition?.deviceType;
  const isBattery = deviceType === 0 || deviceType === "bms";
  return isBattery && (condition?.clusters?.length || 0) > 1;
}

function setType(node, style) {
  applyTypeStyle(node, style);
  return node;
}

function actionButton(className, label) {
  const button = text("button", `${className} wd-control-state`);
  button.type = "button";
  button.setAttribute("aria-label", label);
  return button;
}

export function createEnergyTrend({
  deviceType,
  initialSubSysId = null,
  live = false,
  loadLive = null,
  gateway = null,
  now = new Date(),
  timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
  glass,
  registerPanel,
  close,
  toggle,
  toast,
} = {}) {
  const section = text("section", "plant-overview-trend");
  section.setAttribute("aria-label", "Energy trend");
  section.dataset.trendState = "loading";
  const accessibleTitle = text("h2", "plants-detail-a11y", "Energy trend");
  const head = text("div", "plant-overview-section-head");
  const legend = text("div", "plant-overview-trend-legend");
  legend.setAttribute("aria-label", "Visible trend parameters");
  legend.hidden = true;

  const actions = text("div", "plant-overview-chart-actions plant-overview-trend-actions");
  const systemSelect = createSelectControl({
    label: "Trend system",
    value: "",
    options: [],
    placeholder: "System",
    variant: "compact",
    className: "plant-overview-trend-system",
    chevronIcon: assetURL("disclosure.svg"),
    chevronClassName: "plant-overview-trend-system-chevron",
    chevronRotate: false,
    align: "start",
    menuWidth: field => Math.max(field.offsetWidth, 200),
    registerPanel,
    close,
    toggle,
    onChange: value => changeTrendSystem(value),
  });
  systemSelect.element.hidden = true;
  const systemControlSlot = text("div", "plant-overview-trend-system-slot");
  systemControlSlot.hidden = true;

  const previousButton = actionButton(
    "plant-overview-trend-nav is-previous",
    "Previous trend period",
  );
  previousButton.append(
    createMaskedIcon(
      opaqueMaskURL("date-arrow-left.svg"),
      "plant-overview-trend-nav-icon",
    ),
  );

  const periodButton = actionButton(
    "plant-overview-period-button",
    "Select Energy trend period",
  );
  periodButton.setAttribute("aria-haspopup", "dialog");
  periodButton.append(
    createMaskedIcon(assetURL("asset-68.svg"), "plant-overview-period-icon"),
    text("span", "plant-overview-date-label", "Today", "14/14 medium"),
  );

  const nextButton = actionButton(
    "plant-overview-trend-nav is-next",
    "Next trend period",
  );
  nextButton.append(
    createMaskedIcon(
      opaqueMaskURL("date-arrow-right.svg"),
      "plant-overview-trend-nav-icon",
    ),
  );

  const metricsButton = actionButton(
    "plant-overview-trend-metrics-button",
    "Choose trend metrics",
  );
  metricsButton.setAttribute("aria-haspopup", "dialog");
  metricsButton.append(
    createMaskedIcon(
      assetURL("plants/trend/line-chart.svg"),
      "plant-overview-trend-metrics-icon",
    ),
    text("span", "plant-overview-trend-metrics-label", "Metrics", "14/14 medium"),
    createMaskedIcon(
      assetURL("disclosure.svg"),
      "plant-overview-trend-metrics-chevron",
    ),
  );

  const resetButton = actionButton(
    "plant-overview-trend-reset",
    "Reset Energy trend zoom",
  );
  resetButton.append(text("span", "wd-control-label", "Reset", "14/14 medium"));
  resetButton.hidden = true;

  const exportButton = actionButton(
    "plant-overview-trend-export",
    "Export Energy trend data",
  );
  exportButton.append(
    createMaskedIcon(
      assetURL("plants/trend/download.svg"),
      "plant-overview-trend-action-icon",
    ),
  );
  exportButton.disabled = true;

  const fullscreenButton = actionButton(
    "plant-overview-trend-fullscreen",
    "Open Energy trend fullscreen",
  );
  const fullscreenIcon = createMaskedIcon(
    assetURL("plants/trend/fullscreen.svg"),
    "plant-overview-trend-action-icon",
  );
  fullscreenButton.append(fullscreenIcon);

  const leadingActions = text("div", "plant-overview-trend-leading-actions");
  const trailingActions = text("div", "plant-overview-trend-trailing-actions");
  leadingActions.append(systemControlSlot, metricsButton);
  trailingActions.append(
    previousButton,
    periodButton,
    nextButton,
    resetButton,
    exportButton,
    fullscreenButton,
  );
  actions.append(leadingActions, trailingActions);
  head.append(actions);

  const tagBar = text("div", "plant-overview-trend-tags");
  const tagLabel = text("span", "plant-overview-trend-tags-label", "Tags", "Footnote/Emphasized");
  const tagList = text("div", "plant-overview-trend-tag-list");
  tagList.setAttribute("role", "list");
  const tagActions = text("div", "plant-overview-trend-tag-actions");
  const addTagButton = actionButton(
    "plant-overview-trend-tag-add",
    "Add a trend tag",
  );
  addTagButton.append(
    createMaskedIcon(
      assetURL("plants/plus.svg"),
      "plant-overview-trend-tag-add-icon",
    ),
  );
  addTagButton.disabled = true;
  tagActions.append(tagList, addTagButton);
  tagBar.append(tagLabel, tagActions);

  const chart = text("div", "plant-overview-chart");
  const cellBalancePanel = text("section", "plant-overview-cell-balance");
  cellBalancePanel.hidden = true;
  cellBalancePanel.setAttribute("aria-label", "Cell balance status");
  const cellBalancePlot = text("div", "plant-overview-cell-balance-plot");
  const cellBalanceReadout = text(
    "div",
    "plant-overview-cell-balance-readout wd-glass--surface wd-glass-popup wd-glass--static",
  );
  cellBalanceReadout.hidden = true;
  const cellBalanceReadoutBody = text("div", "plant-overview-cell-balance-readout-body");
  cellBalanceReadout.append(cellBalanceReadoutBody);
  cellBalancePlot.append(cellBalanceReadout);
  cellBalancePanel.append(cellBalancePlot);
  const faultTrack = text("section", "plant-overview-trend-faults");
  faultTrack.hidden = true;
  const faultTrackBody = text("div", "plant-overview-trend-fault-track");
  faultTrackBody.setAttribute("role", "list");
  faultTrack.append(faultTrackBody);
  const plot = text("div", "plant-overview-trend-plot");
  const statePanel = text("div", "plant-overview-trend-state");
  statePanel.hidden = true;
  const stateTitle = text("p", "plant-overview-trend-state-title", "", "Footnote/Emphasized");
  const stateCopy = text("p", "plant-overview-trend-state-copy", "", "Caption1/Regular");
  const retryButton = createStandardButton({
    label: "Retry",
    variant: "neutral",
    className: "plant-overview-trend-retry",
  });
  retryButton.hidden = true;
  statePanel.append(stateTitle, stateCopy, retryButton);
  plot.append(statePanel);
  const axis = text("div", "plant-overview-trend-axis");
  const zoomBar = text("div", "plant-overview-trend-zoom");
  zoomBar.setAttribute("role", "group");
  zoomBar.setAttribute("aria-label", "Timeline zoom range");
  const zoomTrack = text("div", "plant-overview-trend-zoom-track");
  const zoomWindow = text("span", "plant-overview-trend-zoom-window");
  const zoomStart = text("button", "plant-overview-trend-zoom-handle is-start");
  const zoomEnd = text("button", "plant-overview-trend-zoom-handle is-end");
  const zoomTooltip = text(
    "span",
    "plant-overview-trend-zoom-tooltip wd-glass--surface wd-glass-popup",
  );
  const zoomTooltipText = text("span", "plant-overview-trend-zoom-tooltip-text");
  zoomTooltip.setAttribute("role", "tooltip");
  zoomTooltip.setAttribute("aria-hidden", "true");
  zoomTooltip.append(zoomTooltipText);
  zoomStart.type = "button";
  zoomEnd.type = "button";
  zoomStart.setAttribute("role", "slider");
  zoomEnd.setAttribute("role", "slider");
  zoomStart.setAttribute("aria-orientation", "horizontal");
  zoomEnd.setAttribute("aria-orientation", "horizontal");
  zoomStart.setAttribute("aria-label", "Zoom range start");
  zoomEnd.setAttribute("aria-label", "Zoom range end");
  zoomStart.dataset.zoomHandle = "start";
  zoomEnd.dataset.zoomHandle = "end";
  zoomTrack.append(zoomWindow, zoomStart, zoomEnd, zoomTooltip);
  zoomBar.append(zoomTrack);
  const realtimeCellPanel = text(
    "aside",
    "plant-overview-trend-realtime-cell wd-glass--surface wd-glass-popup wd-glass--static",
  );
  realtimeCellPanel.hidden = true;
  realtimeCellPanel.setAttribute("aria-label", "Latest cell readings");
  const realtimeCellPanelBody = text("div", "plant-overview-trend-realtime-cell-body");
  realtimeCellPanel.append(realtimeCellPanelBody);
  chart.append(
    cellBalancePanel,
    faultTrack,
    plot,
    zoomBar,
    axis,
    realtimeCellPanel,
  );
  const splitHost = text("div", "plant-overview-trend-split");
  splitHost.hidden = true;
  section.append(accessibleTitle, head, tagBar, chart, splitHost);
  if (glass) {
    glass.addSurface({host: cellBalanceReadout, radius: 12, interactive: false});
    glass.addSurface({host: realtimeCellPanel, radius: 16, interactive: false});
  }

  let baseRange = initialRange(now, timezone);
  let zoomRange = null;
  let activeSubSysId = "";
  let preferredSubSysId = String(initialSubSysId || "");
  let activeTrendId = "";
  let activeSystemClusterId = "";
  let conditions = [];
  let systemSwitch = null;
  let systemSwitchSignature = "";
  let metricLabelMotion = null;
  let cellSettings = null;
  let cellClusterId = "";
  let currentCellData = null;
  let currentCellBalanceData = null;
  let legendOptions = [];
  let selectedFields = null;
  let currentTimes = [];
  let currentSeries = [];
  let requestToken = 0;
  let metricsScroll = null;
  let initialSkeleton = null;
  let loadingHintTimer = 0;
  let destroyed = false;
  let selectedIndex = null;
  let pinnedIndex = null;
  let readoutUpdateFrame = 0;
  let pendingReadoutUpdate = null;
  let cellBalanceReadoutFrame = 0;
  let pendingCellBalanceReadout = null;
  let hovered = false;
  let zoomWindowState = {start: 0, end: 1};
  let tags = [];
  let activeTagId = "";
  let fieldsBeforeTag;
  let tagScopeKey = "";
  let tagsLoaded = false;
  let tagRequestToken = 0;
  let tagWritePending = false;
  const tagSurfaces = [];
  const tagResizeAnimations = new WeakMap();
  let defaultFields = [];
  let stateActionKind = "";
  let currentFaults = [];
  let currentReplacements = [];
  let auxiliaryToken = 0;
  let pollTimer = 0;
  let fullscreen = false;
  let fullscreenPlaceholder = null;
  let fullscreenPreviousFocus = null;
  let fullscreenAnimation = null;
  let fullscreenExitSnapshot = null;
  let fullscreenTransitioning = false;
  let fullscreenMotionTimer = 0;
  let splitGroups = [];
  let readoutSurface = null;
  let readoutCloseSurface = null;
  const metricBySeries = new WeakMap();
  const splitBigState = new Map();
  const hoverDisposers = [];
  const splitReadoutSurfaces = [];
  const interactionController = new AbortController();
  let axisResizeObserver = null;
  let axisRenderFrame = 0;
  const bindHoverPanel = createHoverPanelBinder({
    registerPanel,
    closePanels: close,
    addDisposer: disposer => hoverDisposers.push(disposer),
  });

  function updatePeriodLabel() {
    const hasZoom = zoomWindowState.end - zoomWindowState.start < .999;
    const label = zoomRange
      ? "Zoomed range"
      : formatRangeLabel(baseRange, now, timezone);
    const labelNode = periodButton.querySelector(".plant-overview-date-label");
    if (labelNode) labelNode.textContent = label;
    const wallNow = wallDate(now.getTime(), timezone);
    nextButton.disabled = Boolean(baseRange.isRealtime) ||
      (!hasZoom && calendarDay(baseRange.end) >= calendarDay(wallNow));
    previousButton.disabled = false;
    resetButton.hidden = !hasZoom;
    updateZoomSlider();
    syncPolling();
  }

  function changeTrendSystem(value) {
    if (!value || value === activeTrendId) return;
    const nextCondition = conditions.find(condition => condition.id === value);
    activeTrendId = String(value);
    activeSubSysId = String(nextCondition?.subSysId || "");
    activeSystemClusterId = "";
    cellClusterId = "";
    cellSettings = nextCondition?.deviceType === 2
      ? defaultCellSettings(nextCondition)
      : null;
    currentCellData = null;
    currentCellBalanceData = null;
    selectedFields = null;
    activeTagId = "";
    tagsLoaded = false;
    renderTags();
    zoomRange = null;
    zoomWindowState = {start: 0, end: 1};
    void reload({initial: false});
  }

  function changeTrendCluster(value) {
    const next = value ? String(value) : "";
    if (next === activeSystemClusterId) return;
    activeSystemClusterId = next;
    decorateClusterTrigger(activeTrendCondition(), true);
    void reload({initial: false});
  }

  function openClusterMenu(anchor, condition) {
    if (!hasMultipleTrendClusters(condition)) return null;
    const clusters = condition.clusters;
    const panel = text("div", "popover popover--menu plant-overview-trend-cluster-menu");
    const list = menuList();
    const options = [
      {id: "", label: "System"},
      ...clusters.map(cluster => ({id: cluster.id, label: cluster.name})),
    ];
    for (const option of options) {
      const row = menuRow(option.label, {
        checked: option.id === activeSystemClusterId,
      });
      row.setAttribute("role", "menuitemradio");
      row.setAttribute(
        "aria-checked",
        String(option.id === activeSystemClusterId),
      );
      row.dataset.scope = option.id ? "cluster" : "system";
      row.dataset.clusterId = option.id;
      row.addEventListener("click", () => {
        changeTrendCluster(option.id);
        close?.(true);
      });
      list.append(row);
    }
    mountMenu(panel, {
      label: "Choose battery system or cluster",
      children: [list],
    });
    registerPanel(panel, anchor, {
      label: "Choose battery system or cluster",
      radius: 30,
      width: Math.min(240, Math.max(200, innerWidth - 48)),
      align: "start",
    });
    return panel;
  }

  function decorateClusterTrigger(condition, visible) {
    if (!systemSwitch) return;
    const systemCondition = conditions.find(item => item.deviceType !== 2);
    const button = [...systemSwitch.element.querySelectorAll(".wd-segmented-control-option")]
      .find(item => item.dataset.value === systemCondition?.id);
    if (!button) return;
    button.querySelector(".plant-overview-trend-system-caret")?.remove();
    button.classList.toggle("has-cluster-menu", visible);
    button.setAttribute("aria-haspopup", visible ? "menu" : "false");
    const selectedCluster = (condition?.clusters || [])
      .find(cluster => cluster.id === activeSystemClusterId);
    const label = button.querySelector(".wd-control-label");
    if (label) {
      label.textContent = visible ? selectedCluster?.name || "System" : "System";
    }
    if (!visible) return;
    button.append(createMaskedIcon(
      assetURL("disclosure.svg"),
      "plant-overview-trend-system-caret",
    ));
    if (button.dataset.clusterMenuBound === "true") return;
    button.dataset.clusterMenuBound = "true";
    button.addEventListener("click", () => {
      const current = conditions.find(item => item.deviceType !== 2);
      if (current) toggle?.(button, () => openClusterMenu(button, current));
    });
  }

  function syncClusterOptions(condition) {
    const clusters = condition?.clusters || [];
    const visible = hasMultipleTrendClusters(condition);
    if (!visible) {
      activeSystemClusterId = "";
      decorateClusterTrigger(condition, false);
      return;
    }
    if (!clusters.some(cluster => cluster.id === activeSystemClusterId)) {
      activeSystemClusterId = "";
    }
    decorateClusterTrigger(condition, true);
  }

  function syncSystemOptions(nextConditions, activeId) {
    conditions = [...nextConditions];
    activeTrendId = String(activeId || conditions[0]?.id || "");
    const activeCondition = conditions.find(condition =>
      condition.id === activeTrendId
    ) || conditions[0] || null;
    activeSubSysId = String(activeCondition?.subSysId || "");
    const options = conditions.map(condition => ({
      value: condition.id,
      label: condition.name,
      description: condition.deviceType === 3
        ? "Inverter"
        : condition.deviceType === 0
          ? "Battery"
          : condition.deviceType === 2
            ? "Cell chart"
          : "Device",
    }));
    systemSelect.setOptions(options, {
      value: activeTrendId,
      notify: false,
    });
    const hasCellCondition = conditions.some(condition => condition.deviceType === 2);
    const useSwitch = options.length === 2 && hasCellCondition;
    const signature = useSwitch
      ? options.map(option => option.value).join("|")
      : "select";
    if (useSwitch) {
      systemSelect.element.hidden = true;
      if (systemSwitch && systemSwitchSignature === signature) {
        systemSwitch.setValue(activeTrendId, {animate: true, notify: false});
      } else {
        systemSwitch?.destroy();
        systemSwitchSignature = signature;
        systemSwitch = createSegmentedControl({
          items: conditions.map(condition => ({
            id: condition.id,
            label: condition.deviceType === 2 ? "Cell" : "System",
          })),
          value: activeTrendId,
          label: "Trend system",
          className: "plant-overview-trend-system-switch",
          glass,
          radius: 18,
          onChange: changeTrendSystem,
        });
        systemControlSlot.replaceChildren(systemSwitch.element);
      }
    } else {
      systemSwitch?.destroy();
      systemSwitch = null;
      systemSwitchSignature = "";
      systemSelect.element.hidden = options.length <= 1;
      systemControlSlot.replaceChildren(
        options.length > 1 ? systemSelect.element : document.createComment("system control"),
      );
    }
    systemControlSlot.hidden = options.length <= 1;
    syncClusterOptions(activeCondition);
    if (activeCondition?.deviceType === 2) renderTags();
    else void loadTags({
      preserveDom: tagsLoaded &&
        tagScopeKey === `${trendType()}:${activeSubSysId}`,
    });
  }

  function activeTrendCondition() {
    return conditions.find(condition => condition.id === activeTrendId) ||
      conditions[0] ||
      null;
  }

  function isCellMode() {
    return Number(activeTrendCondition()?.deviceType) === 2;
  }

  function defaultCellSettings(condition = activeTrendCondition()) {
    const clusters = condition?.clusters || [];
    const cluster = clusters.find(item => item.id === cellClusterId) ||
      clusters[0] ||
      null;
    cellClusterId = cluster?.id || "";
    return {
      categories: [...DEFAULT_CELL_CATEGORIES],
      bmuSns: cluster?.batterys?.[0]?.bmuSn
        ? [cluster.batterys[0].bmuSn]
        : [],
    };
  }

  function updateMetricsLabel() {
    const label = metricsButton.querySelector(".plant-overview-trend-metrics-label");
    if (!label) return;
    const count = isCellMode()
      ? (cellSettings?.categories?.length || 0)
      : (selectedFields?.length || 0);
    const nextLabel = isCellMode() ? "Cells" : "Metrics";
    const changed = label.textContent !== nextLabel;
    const previousWidth = metricsButton.getBoundingClientRect().width;
    label.textContent = nextLabel;
    if (changed && !reducedMotion() && previousWidth > 0) {
      const nextWidth = metricsButton.getBoundingClientRect().width;
      metricLabelMotion?.cancel();
      metricLabelMotion = metricsButton.animate(
        [{width:`${previousWidth}px`}, {width:`${nextWidth}px`}],
        {
          duration: motionDuration("--wd-motion-content-grow"),
          easing: motionEasing("--wd-ease-content-grow"),
        },
      );
      label.animate(
        [
          {opacity:.35, transform:"translateY(1.5px)"},
          {opacity:1, transform:"translateY(0)"},
        ],
        {
          duration: motionDuration("--wd-motion-content-grow"),
          easing: motionEasing("--wd-ease-content-grow"),
        },
      );
      metricLabelMotion.finished.catch(() => {}).finally(() => {
        if (metricLabelMotion?.playState !== "running") metricLabelMotion = null;
      });
    }
    metricsButton.dataset.count = String(count);
  }

  function trendType() {
    return DEVICE_TYPE_TO_TREND[deviceType] ?? 3;
  }

  function legendByField(field) {
    return legendOptions.find(option =>
      (option.field || option.serverPropertyName) === field
    ) || null;
  }

  function fieldForLegendId(legendId) {
    const option = legendOptions.find(item =>
      (item.legendId || item.field) === legendId
    );
    return option?.field || String(legendId || "");
  }

  function metricForLegendOption(option) {
    const field = option.field || option.serverPropertyName;
    const metric = metricForField(field);
    const frontendMeta = trendFieldMeta(field);
    const legendName = String(option.name || "").trim();
    const displayName = frontendMeta?.name || legendName || metric.onlineName;
    const namedMetric = {
      ...metric,
      menuLabel: (FLAT_TREND_DEVICES.has(deviceType) && legendName)
        ? displayName
        : metric.menuLabel,
      onlineName: displayName,
      unit: frontendMeta
        ? frontendMeta.unit
        : option.unit !== undefined && option.unit !== null
          ? String(option.unit)
          : metric.unit,
    };
    const groupName = String(option.groupName || "").toLocaleLowerCase("en");
    const serverGroup = GROUP_ID_BY_NAME[option.groupName];
    if (serverGroup) {
      return {
        ...namedMetric,
        group: serverGroup,
        groupTitle: GROUP_META[serverGroup].title,
      };
    }
    if (groupName.includes("battery #2")) {
      return {...namedMetric, group:"battery2", groupTitle:"Battery #2"};
    }
    if (groupName.includes("battery #1")) {
      return {...namedMetric, group:"battery1", groupTitle:"Battery #1"};
    }
    return namedMetric;
  }

  function metricGroupTitle(groupId, fallback) {
    if (groupId !== "battery1" && groupId !== "battery2") return fallback;
    const tsdType = Number(activeTrendCondition()?.tsdType);
    return trendBatteryGroupTitle(groupId, tsdType) || fallback;
  }

  function legendIdsForFields(fields = []) {
    return [...fields]
      .map(field => legendByField(field)?.legendId || field)
      .filter(Boolean);
  }

  function readStubTags() {
    try {
      const parsed = JSON.parse(
        globalThis.localStorage?.getItem(STUB_TAG_STORAGE_KEY) || "{}",
      );
      return Array.isArray(parsed?.[trendType()]) ? parsed[trendType()] : [];
    } catch {
      return [];
    }
  }

  function writeStubTags(nextTags) {
    try {
      const current = JSON.parse(
        globalThis.localStorage?.getItem(STUB_TAG_STORAGE_KEY) || "{}",
      );
      current[trendType()] = nextTags;
      globalThis.localStorage?.setItem(
        STUB_TAG_STORAGE_KEY,
        JSON.stringify(current),
      );
    } catch {
      // Preview-only storage can be unavailable in strict private contexts.
    }
  }

  function normalizeTag(tag = {}) {
    const legendIds = Array.isArray(tag.legendIdList)
      ? tag.legendIdList
      : Array.isArray(tag.legendIds)
        ? tag.legendIds
        : Array.isArray(tag.legendVoList)
          ? tag.legendVoList.map(legend => legend.legendId)
          : [];
    return {
      ...tag,
      id: String(tag.tagId || tag.id || ""),
      tagId: String(tag.tagId || tag.id || ""),
      name: String(tag.tagName || tag.name || ""),
      type: finite(tag.type) ?? trendType(),
      legendIds: legendIds.map(String).filter(Boolean),
      legendIdList: legendIds.map(String).filter(Boolean),
    };
  }

  async function loadTags({force = false, preserveDom = false} = {}) {
    const scopeKey = `${trendType()}:${activeSubSysId}`;
    if (!force && tagsLoaded && tagScopeKey === scopeKey) {
      if (!preserveDom) renderTags();
      return;
    }
    const token = ++tagRequestToken;
    addTagButton.disabled = !legendOptions.length;
    if (!legendOptions.length) {
      tags = [];
      renderTags();
      return;
    }
    try {
      const rows = live && gateway?.listTags
        ? await gateway.listTags(trendType())
        : readStubTags();
      if (destroyed || token !== tagRequestToken) return;
      tags = (Array.isArray(rows) ? rows : []).map(normalizeTag);
      tagScopeKey = scopeKey;
      tagsLoaded = true;
      if (activeTagId && !tags.some(tag => tag.id === activeTagId)) {
        activeTagId = "";
      }
    } catch {
      if (destroyed || token !== tagRequestToken) return;
      tags = [];
      tagScopeKey = scopeKey;
      tagsLoaded = true;
    }
    if (!preserveDom) renderTags();
  }

  function createTagEditButton(tag) {
    const edit = actionButton(
      "plant-overview-trend-tag-edit",
      `Edit trend tag ${tag.name}`,
    );
    edit.append(
      createMaskedIcon(
        opaqueMaskURL("settings.svg"),
        "plant-overview-trend-tag-edit-icon",
      ),
    );
    edit.addEventListener("click", event => {
      event.stopPropagation();
      openTagDialog(tag);
    });
    return edit;
  }

  function renderTags() {
    if (isCellMode()) {
      for (const host of tagSurfaces.splice(0)) glass?.removeSurface(host);
      tagList.replaceChildren();
      tagBar.hidden = true;
      addTagButton.hidden = true;
      return;
    }
    const previousGeometry = new Map(
      [...tagList.querySelectorAll(":scope>.plant-overview-trend-tag-item")]
        .map(item => [item.dataset.tagId, item.getBoundingClientRect()])
        .filter(([, rect]) => rect.width > 0)
    );
    for (const host of tagSurfaces.splice(0)) glass?.removeSurface(host);
    tagList.replaceChildren();
    tagBar.hidden = false;
    addTagButton.hidden = false;
    for (const tag of tags) {
      const item = text("div", "plant-overview-trend-tag-item wd-glass--no-scale");
      item.setAttribute("role", "listitem");
      item.dataset.tagId = tag.id;
      const active = tag.id === activeTagId;
      item.classList.toggle("is-active", active);
      item.classList.toggle("wd-button--gray-solid", active);
      const select = text(
        "button",
        "plant-overview-trend-tag-select",
        tag.name,
        "Footnote/Medium",
      );
      select.type = "button";
      select.setAttribute("aria-pressed", String(tag.id === activeTagId));
      select.setAttribute("aria-label", `Apply trend tag ${tag.name}`);
      item.append(select);
      if (tag.id === activeTagId) item.append(createTagEditButton(tag));
      item.addEventListener("click", event => {
        if (event.target.closest(".plant-overview-trend-tag-edit")) return;
        selectTag(tag);
      });
      tagList.append(item);
      if (glass) {
        glass.addSurface({host: item, radius: 14});
        tagSurfaces.push(item);
      }
    }
    if (!reducedMotion()) {
      const duration = motionDuration("--wd-motion-content-grow");
      const easing = motionEasing("--wd-ease-content-grow");
      for (const item of tagList.querySelectorAll(":scope>.plant-overview-trend-tag-item")) {
        const previous = previousGeometry.get(item.dataset.tagId);
        const next = item.getBoundingClientRect();
        if (!previous || Math.abs(previous.width - next.width) < .5) continue;
        item.dataset.tagResizing = "true";
        tagResizeAnimations.get(item)?.cancel();
        const animation = item.animate(
          [{width:`${previous.width}px`}, {width:`${next.width}px`}],
          {duration, easing},
        );
        tagResizeAnimations.set(item, animation);
        animation.finished.catch(() => {}).finally(() => {
          if (tagResizeAnimations.get(item)!==animation) return;
          tagResizeAnimations.delete(item);
          if (item.isConnected) delete item.dataset.tagResizing;
        });
      }
    }
    addTagButton.disabled = tagWritePending || !legendOptions.length;
  }

  function updateTagSelection() {
    const items = [...tagList.querySelectorAll(":scope>.plant-overview-trend-tag-item")];
    const previousWidths = new Map(
      items.map(item => [item, item.getBoundingClientRect().width])
    );
    for (const item of items) {
      const tag = tags.find(candidate => candidate.id === item.dataset.tagId);
      if (!tag) continue;
      const active = tag.id === activeTagId;
      item.classList.toggle("is-active", active);
      item.classList.toggle("wd-button--gray-solid", active);
      const select = item.querySelector(".plant-overview-trend-tag-select");
      select?.setAttribute("aria-pressed", String(active));
      item.querySelector(":scope>.plant-overview-trend-tag-edit")?.remove();
      if (active) item.append(createTagEditButton(tag));
    }
    if (reducedMotion()) return;
    const duration = motionDuration("--wd-motion-content-grow");
    const easing = motionEasing("--wd-ease-content-grow");
    for (const item of items) {
      const previous = previousWidths.get(item);
      const pending = tagResizeAnimations.get(item);
      if (pending) {
        pending.cancel();
        tagResizeAnimations.delete(item);
        delete item.dataset.tagResizing;
      }
      const next = item.getBoundingClientRect().width;
      if (!Number.isFinite(previous) || Math.abs(previous - next) < .5) continue;
      item.dataset.tagResizing = "true";
      const animation = item.animate(
        [{width:`${previous}px`}, {width:`${next}px`}],
        {duration, easing},
      );
      tagResizeAnimations.set(item, animation);
      animation.finished.catch(() => {}).finally(() => {
        if (tagResizeAnimations.get(item)!==animation) return;
        tagResizeAnimations.delete(item);
        if (item.isConnected) delete item.dataset.tagResizing;
      });
    }
  }

  function selectTag(tag, {toggle = true} = {}) {
    if (toggle && tag.id === activeTagId) {
      activeTagId = "";
      selectedFields = fieldsBeforeTag;
      fieldsBeforeTag = undefined;
      updateTagSelection();
      updateMetricsLabel();
      void reload({initial: false});
      return;
    }
    const fields = tag.legendIds
      .map(fieldForLegendId)
      .filter(field => legendOptions.some(option =>
        (option.field || option.serverPropertyName) === field
      ));
    if (!activeTagId) {
      fieldsBeforeTag = selectedFields === null ? null : [...selectedFields];
    }
    activeTagId = tag.id;
    selectedFields = fields;
    updateTagSelection();
    updateMetricsLabel();
    void reload({initial: false});
  }

  function createTagSelectionRow(metric, selectedFieldsSet, onChange) {
    const row = text("button", "plant-trend-metric-row plant-trend-tag-option");
    row.type = "button";
    row.dataset.field = metric.field;
    row.setAttribute("role", "menuitemcheckbox");
    row.setAttribute("aria-checked", String(selectedFieldsSet.has(metric.field)));
    row.setAttribute(
      "aria-label",
      `${metric.label}${metric.unit ? `, ${metric.unit}` : ""}`,
    );
    row.append(
      text(
        "span",
        "plant-trend-metric-label",
        metric.menuLabel,
        "Footnote/Medium",
      ),
    );
    row.title = `${metric.label}${metric.unit ? ` (${metric.unit})` : ""}`;
    const sync = () => {
      const selected = selectedFieldsSet.has(metric.field);
      row.classList.toggle("is-selected", selected);
      row.setAttribute("aria-checked", String(selected));
    };
    row.addEventListener("click", () => {
      if (selectedFieldsSet.has(metric.field)) selectedFieldsSet.delete(metric.field);
      else selectedFieldsSet.add(metric.field);
      sync();
      onChange?.();
    });
    sync();
    return row;
  }

  function openTagDialog(tag = null) {
    if (tagWritePending) return;
    const editing = Boolean(tag?.id);
    const selectedFieldsSet = new Set(
      tag
        ? tag.legendIds.map(fieldForLegendId)
        : selectedFields || [],
    );
    const content = text("div", "plant-trend-tag-dialog");
    const dialogBody = text("div", "plant-trend-tag-body");
    const nameField = text("label", "account-dialog-field plant-trend-tag-field");
    const nameSurface = text(
      "div",
      "wd-edit-field wd-edit-field--adaptive account-dialog-input",
    );
    const nameCaption = text("span", "plant-trend-tag-field-label", "Tag name", "Caption1/Emphasized");
    const nameInput = text("input", "plant-trend-tag-name");
    nameInput.type = "text";
    nameInput.maxLength = 120;
    nameInput.autocomplete = "off";
    nameInput.value = tag?.name || "";
    nameInput.placeholder = "Tag name";
    nameInput.setAttribute("aria-label", "Tag name");
    nameInput.required = true;
    nameSurface.append(nameInput);

    const error = text("p", "plant-trend-tag-error", "", "Caption1/Regular");
    error.hidden = true;
    error.setAttribute("role", "alert");
    const choiceTitle = text(
      "h3",
      "plant-trend-tag-choice-title",
      "Choose data",
      "Footnote/Emphasized",
    );
    const choicesHost = text("div", "plant-trend-tag-choices-host");
    const choicesViewport = text("div", "plant-trend-tag-choices");
    const choicesBody = text("div", "plant-trend-tag-choices-body");
    const selectedCount = text(
      "span",
      "plant-trend-tag-selected-count",
      "",
      "Caption1/Regular",
    );
    const updateCount = () => {
      selectedCount.textContent = `${selectedFieldsSet.size} selected`;
    };
    const metricOptions = legendOptions
      .map(option => ({
        ...option,
        field: option.field || option.serverPropertyName,
      }))
      .filter(option => option.field);
    if (trendType() === 3) {
      const metrics = metricOptions
        .filter(option => trendLegendVisible(option, activeTrendCondition()))
        .map(option => metricForLegendOption(option));
      for (const group of groupMetrics(metrics)) {
        const card = text("section", "plant-trend-group plant-trend-tag-group");
        card.dataset.group = group.id;
        card.style.setProperty(
          "--plant-trend-group-label-width",
          `${group.labelWidth || 64}px`,
        );
        const head = text("div", "plant-trend-group-head");
        head.append(
          createMaskedIcon(assetURL(group.icon), "plant-trend-group-icon"),
          text(
            "h3",
            "plant-trend-group-title",
            metricGroupTitle(group.id, group.title),
            "Footnote/Emphasized",
          ),
        );
        const body = text("div", "plant-trend-group-body");
        for (const entry of group.entries) {
          if (!entry.cluster) {
            body.append(createTagSelectionRow(
              entry.items[0],
              selectedFieldsSet,
              updateCount,
            ));
            continue;
          }
          const cluster = text("div", "plant-trend-metric-cluster");
          cluster.dataset.subgroup = entry.cluster;
          if (entry.label) {
            cluster.append(text(
              "span",
              "plant-trend-metric-cluster-label",
              entry.label,
              "Caption2/Emphasized",
            ));
          }
          for (const metric of entry.items) {
            cluster.append(createTagSelectionRow(
              metric,
              selectedFieldsSet,
              updateCount,
            ));
          }
          body.append(cluster);
        }
        card.append(head, body);
        choicesBody.append(card);
      }
    } else {
      const selectAll = text("button", "plant-trend-tag-select-all", "", "Footnote/Medium");
      selectAll.type = "button";
      const syncSelectAll = () => {
        const allSelected = metricOptions.length > 0 &&
          metricOptions.every(option => selectedFieldsSet.has(option.field));
        selectAll.textContent = allSelected ? "Clear all" : "Select all";
        selectAll.setAttribute("aria-pressed", String(allSelected));
      };
      selectAll.addEventListener("click", () => {
        const allSelected = metricOptions.length > 0 &&
          metricOptions.every(option => selectedFieldsSet.has(option.field));
        for (const option of metricOptions) {
          if (allSelected) selectedFieldsSet.delete(option.field);
          else selectedFieldsSet.add(option.field);
        }
        for (const row of choicesBody.querySelectorAll(".plant-trend-tag-option")) {
          row.setAttribute(
            "aria-checked",
            String(selectedFieldsSet.has(row.dataset.field)),
          );
          row.classList.toggle(
            "is-selected",
            selectedFieldsSet.has(row.dataset.field),
          );
        }
        syncSelectAll();
        updateCount();
      });
      const chipList = text("div", "plant-trend-tag-choice-chips");
      for (const option of metricOptions) {
        chipList.append(createTagSelectionRow(
          metricForLegendOption(option),
          selectedFieldsSet,
          () => {
            syncSelectAll();
            updateCount();
          },
        ));
      }
      choicesBody.append(selectAll, chipList);
      syncSelectAll();
    }
    updateCount();
    choicesViewport.append(choicesBody);
    choicesHost.append(choicesViewport);
    const actionsRow = text("div", "wd-dialog-actions plant-trend-tag-actions");
    const deleteButton = editing
      ? createStandardButton({
        label: "Delete",
        variant: "danger-solid",
        className: "plant-trend-tag-delete",
      })
      : null;
    const cancelButton = createStandardButton({label: "Cancel"});
    const saveButton = createStandardButton({
      label: editing ? "Save" : "Add",
      variant: "primary",
    });
    actionsRow.append(cancelButton, saveButton);
    dialogBody.append(
      nameField,
      error,
      text("div", "plant-trend-tag-choice-head"),
      choiceTitle,
      selectedCount,
      choicesHost,
    );
    nameField.prepend(nameCaption);
    nameField.append(nameSurface);
    dialogBody.querySelector(".plant-trend-tag-choice-head")?.append(
      choiceTitle,
      selectedCount,
    );
    content.append(dialogBody, actionsRow);

    let choicesScroll = null;
    const modal = createModalDialog({
      glass,
      title: editing ? "Edit tag" : "Add tag",
      className: "plant-trend-tag-modal",
      autoFocus: false,
      titleIcon: createDialogTitleIcon(
        editing
          ? assetURL("plants/devices/actions/rename.svg")
          : assetURL("plants/plus.svg"),
        {className:"plant-trend-tag-title-icon"},
      ),
      content,
      onClose: () => {
        choicesScroll?.destroy();
        choicesScroll = null;
      },
    });
    if (deleteButton) {
      const header = modal.dialog.querySelector(".plants-device-dialog-head");
      const closeButton = header?.querySelector(".plants-device-dialog-close");
      const headerActions = text("div", "plant-trend-tag-header-actions");
      headerActions.append(deleteButton);
      if (closeButton) headerActions.append(closeButton);
      header?.append(headerActions);
    }
    choicesScroll = createScrollFeedback({
      host: choicesHost,
      viewport: choicesViewport,
      content: choicesBody,
      visibility: "hover",
      railGutter: 4,
    });
    const fitChoicesToCardRows = () => {
      const cards = [...choicesBody.querySelectorAll(".plant-trend-tag-group")];
      if (!cards.length) return;
      const rows = new Map();
      for (const card of cards) {
        const top = card.offsetTop;
        rows.set(top, Math.max(rows.get(top) || 0, top + card.offsetHeight));
      }
      const rowBottoms = [...rows.entries()]
        .sort((left, right) => left[0] - right[0])
        .slice(0, 2)
        .map(([, bottom]) => bottom);
      const height = Math.min(424, Math.max(24, rowBottoms.at(-1) || 0));
      choicesHost.style.maxHeight = `${height}px`;
      choicesViewport.style.maxHeight = `${height}px`;
      choicesScroll.sync();
    };
    requestAnimationFrame(() => requestAnimationFrame(fitChoicesToCardRows));
    modal.registerSurface(cancelButton, 18);
    modal.registerSurface(saveButton, 18);
    if (deleteButton) modal.registerSurface(deleteButton, 18);

    const showError = message => {
      error.textContent = message;
      error.hidden = false;
      nameSurface.classList.add("is-invalid");
      nameInput.setAttribute("aria-invalid", "true");
    };
    const clearError = () => {
      error.hidden = true;
      nameSurface.classList.remove("is-invalid");
      nameInput.setAttribute("aria-invalid", "false");
    };
    nameInput.addEventListener("input", clearError);
    nameInput.addEventListener("keydown", event => {
      if (event.key === "Enter") {
        event.preventDefault();
        saveButton.click();
      }
    });
    cancelButton.addEventListener("click", () => modal.close());
    deleteButton?.addEventListener("click", () => {
      createConfirmDialog({
        glass,
        title: "Delete tag?",
        description: `“${tag.name}” will be removed from this device type.`,
        confirmLabel: "Delete",
        confirmVariant: "danger-solid",
        onConfirm: async () => {
          tagWritePending = true;
          renderTags();
          try {
            if (live && gateway?.deleteTag) await gateway.deleteTag(tag.id);
            else writeStubTags(readStubTags().filter(item => item.id !== tag.id));
            const restoredActiveTag = activeTagId === tag.id;
            if (restoredActiveTag) {
              activeTagId = "";
              if (fieldsBeforeTag !== undefined) {
                selectedFields = fieldsBeforeTag;
              }
              fieldsBeforeTag = undefined;
            }
            modal.close();
            await loadTags({force: true});
            if (restoredActiveTag) {
              updateMetricsLabel();
              await reload({initial: false});
            }
            toast?.("Tag deleted");
          } catch (requestError) {
            showError(requestError?.message || "The tag could not be deleted.");
          } finally {
            tagWritePending = false;
            renderTags();
          }
        },
      });
    });
    saveButton.addEventListener("click", async () => {
      if (tagWritePending) return;
      const name = nameInput.value.trim();
      if (!name) {
        showError("Enter a tag name.");
        nameInput.focus();
        return;
      }
      if (tags.some(item =>
        item.id !== tag?.id &&
        item.name.trim().toLocaleLowerCase() === name.toLocaleLowerCase()
      )) {
        showError("A tag with this name already exists.");
        nameInput.focus();
        return;
      }
      if (!selectedFieldsSet.size) {
        showError("Choose at least one data item.");
        return;
      }
      clearError();
      tagWritePending = true;
      saveButton.disabled = true;
      saveButton.setAttribute("aria-busy", "true");
      const legendIdList = legendIdsForFields([...selectedFieldsSet]);
      const payload = {
        tagName: name,
        type: trendType(),
        legendIdList,
      };
      try {
        let savedTag;
        if (live && gateway) {
          savedTag = editing
            ? await gateway.updateTag({tagId: tag.id, ...payload})
            : await gateway.createTag(payload);
        } else {
          const stubTags = readStubTags().map(normalizeTag);
          const nextTag = normalizeTag({
            tagId: tag?.id || `preview-${Date.now()}`,
            ...payload,
          });
          const next = editing
            ? stubTags.map(item => item.id === tag.id ? nextTag : item)
            : [...stubTags, nextTag];
          writeStubTags(next);
          savedTag = nextTag;
        }
        modal.close();
        await loadTags({force: true});
        const resolved = tags.find(item =>
          item.id === (savedTag?.tagId || savedTag?.id || tag?.id)
        ) || tags.find(item => item.name === name);
        if (resolved) selectTag(resolved, {toggle: false});
        toast?.(editing ? "Tag updated" : "Tag added");
      } catch (requestError) {
        showError(requestError?.message || "The tag could not be saved.");
      } finally {
        tagWritePending = false;
        if (saveButton.isConnected) {
          saveButton.disabled = false;
          saveButton.removeAttribute("aria-busy");
        }
        renderTags();
      }
    });
  }

  function syncPolling() {
    window.clearTimeout(pollTimer);
    pollTimer = 0;
    if (
      destroyed ||
      !baseRange.isRealtime ||
      zoomRange ||
      document.hidden
    ) return;
    pollTimer = window.setTimeout(() => {
      pollTimer = 0;
      void reload({initial: false, background: true});
    }, REALTIME_POLL_INTERVAL);
  }

  function hideState() {
    window.clearTimeout(loadingHintTimer);
    loadingHintTimer = 0;
    statePanel.hidden = true;
    setStateAction("");
    plot.classList.remove("is-unavailable");
  }

  function setStateAction(action = "") {
    stateActionKind = action;
    retryButton.hidden = !action;
    if (!action) return;
    const label = action === "reset" ? "Reset" : "Retry";
    retryButton.querySelector(".wd-control-label").textContent = label;
    retryButton.setAttribute("aria-label", label);
    retryButton.title = label;
  }

  function showState(title, copy, {action = "", kind = "empty"} = {}) {
    window.clearTimeout(loadingHintTimer);
    loadingHintTimer = 0;
    stateTitle.textContent = title;
    stateCopy.textContent = copy;
    setStateAction(action);
    statePanel.hidden = false;
    plot.classList.add("is-unavailable");
    section.dataset.trendState = kind;
  }

  function scheduleLoadingHint() {
    window.clearTimeout(loadingHintTimer);
    loadingHintTimer = window.setTimeout(() => {
      loadingHintTimer = 0;
      if (destroyed || section.dataset.trendState !== "loading") return;
      showState(
        "Loading Energy trend",
        "Fetching time series and fault context.",
        {kind: "loading"},
      );
    }, 700);
  }

  function cellBatteryMetadata(condition = activeTrendCondition()) {
    const cluster = condition?.clusters?.find(item => item.id === cellClusterId) ||
      condition?.clusters?.[0] ||
      null;
    return new Map(
      (cluster?.batterys || []).map((battery, index) => [
        battery.bmuSn,
        {
          ...battery,
          color: `var(${CELL_BATTERY_COLORS[index % CELL_BATTERY_COLORS.length]})`,
        },
      ]),
    );
  }

  function cellSeriesFromData(data = currentCellData) {
    if (!data || !cellSettings) return [];
    const batteries = cellBatteryMetadata();
    const selectedBatteries = new Set(cellSettings.bmuSns || []);
    const selectedCategories = new Set(cellSettings.categories || []);
    return data.datasets
      .filter(dataset => selectedBatteries.has(dataset.sn))
      .flatMap((dataset) => {
        const battery = batteries.get(dataset.sn);
        const batteryName = battery?.name || dataset.sn;
        return dataset.series
          .filter(series => selectedCategories.has(series.kind))
          .map((series) => {
            const label = series.kind === "cell-voltage"
              ? `${batteryName} · ${series.label}`
              : `${batteryName} · ${series.label}`;
            const color = series.kind === "cluster-soc"
              ? "var(--plant-overview-ink-tertiary)"
              : series.kind === "module-balance"
                ? "var(--wd-accent-green)"
                : battery?.color || "var(--wd-accent-orange)";
            return {
              ...series,
              batterySn: dataset.sn,
              batteryName,
              meta: {
                field: series.field,
                label,
                menuLabel: label,
                onlineName: label,
                unit: series.unit,
                group: dataset.sn,
                groupTitle: batteryName,
                color,
                kind: series.kind,
              },
            };
          })
          .sort((left, right) => {
            if (left.kind !== right.kind) {
              return CELL_CATEGORY_OPTIONS.findIndex(option => option.id === left.kind) -
                CELL_CATEGORY_OPTIONS.findIndex(option => option.id === right.kind);
            }
            const leftCell = Number(left.label.match(/\d+/)?.[0] || 0);
            const rightCell = Number(right.label.match(/\d+/)?.[0] || 0);
            return leftCell - rightCell;
          });
      });
  }

  function scaleCellSeries(series) {
    return layoutTrendSeries(
      series,
      item => item.kind || item.unit || metricForSeries(item).unit || "default",
    );
  }

  function renderCellBalance() {
    const active = isCellMode() &&
      (cellSettings?.categories || []).includes("balance-status") &&
      Boolean(currentCellBalanceData?.datasets?.length);
    cellBalancePanel.hidden = !active;
    chart.classList.toggle("has-cell-balance", active);
    if (!active) {
      cellBalanceReadout.hidden = true;
      cellBalancePlot.replaceChildren();
      return;
    }
    const times = currentCellBalanceData.times || [];
    const height = 48;
    const svg = svgNode("svg", {
      viewBox: `0 0 ${PLOT_WIDTH} ${height}`,
      preserveAspectRatio: "none",
      role: "img",
      "aria-label": "Cell balance history",
    });
    const xFor = index => times.length <= 1
      ? PLOT_WIDTH / 2
      : (index / (times.length - 1)) * PLOT_WIDTH;
    const selectedBatteries = new Set(cellSettings?.bmuSns || []);
    const datasets = currentCellBalanceData.datasets
      .filter(dataset => selectedBatteries.has(dataset.sn));
    const batteries = cellBatteryMetadata();
    const rowGap = 4;
    const top = 5;
    const rowHeight = Math.max(
      5,
      Math.min(12, (height - top * 2 - rowGap * Math.max(0, datasets.length - 1)) /
        Math.max(1, datasets.length)),
    );
    datasets.forEach((dataset, datasetIndex) => {
      const series = dataset.series.filter(item => item.kind === "balance-status");
      if (!series.length) return;
      const battery = batteries.get(dataset.sn);
      const batteryName = battery?.name || dataset.sn;
      const color = battery?.color || "var(--wd-accent-orange)";
      const capacity = Math.max(1, times.length);
      const segmentStep = PLOT_WIDTH / Math.max(1, capacity - 1);
      const rowY = top + datasetIndex * (rowHeight + rowGap);
      let start = -1;
      const flush = endIndex => {
        if (start < 0) return;
        const end = Math.max(start, endIndex);
        const x = xFor(start);
        const width = Math.max(2, xFor(end) - x);
        const segmentX = clamp(x - segmentStep * .12, 0, PLOT_WIDTH - 2);
        const segmentWidth = Math.min(
          PLOT_WIDTH - segmentX,
          Math.max(2, width + segmentStep * .24),
        );
        const activeCells = series
          .filter(item => finite(item.values[start]) === 1)
          .map(item => item.label);
        const segment = svgNode("rect", {
          x: segmentX,
          y: rowY,
          width: segmentWidth,
          height: rowHeight,
          rx: Math.min(2, rowHeight / 2),
          class: "plant-overview-cell-balance-segment",
          style: `--trend-series-color:${color}`,
          "data-bmu-sn": dataset.sn,
        });
        const title = svgNode("title");
        title.textContent = `${batteryName}: ${activeCells.slice(0, 4).join(", ")}${
          activeCells.length > 4 ? ` +${activeCells.length - 4}` : ""
        }`;
        segment.append(title);
        svg.append(segment);
        start = -1;
      };
      for (let index = 0; index < times.length; index += 1) {
        const balancing = series.some(item => finite(item.values[index]) === 1);
        if (balancing && start < 0) start = index;
        if (!balancing && start >= 0) flush(index);
      }
      if (start >= 0) flush(times.length - 1);
    });
    if (!svg.childElementCount) {
      cellBalancePlot.replaceChildren();
      return;
    }
    cellBalanceReadout.hidden = true;
    cellBalancePlot.replaceChildren(svg, cellBalanceReadout);
    cellBalancePlot.dataset.pointCount = String(times.length);
  }

  function renderRealtimeCellPanel() {
    const visible = isCellMode() &&
      baseRange.isRealtime &&
      Boolean(currentCellData?.datasets?.length) &&
      Boolean(currentTimes.length);
    realtimeCellPanel.hidden = !visible;
    if (!visible) {
      realtimeCellPanelBody.replaceChildren();
      return;
    }
    const index = currentTimes.length - 1;
    const timestamp = currentTimes[index];
    const selected = new Set(cellSettings?.bmuSns || []);
    const header = text("header", "plant-overview-trend-realtime-cell-head");
    header.append(
      text(
        "time",
        "plant-overview-trend-realtime-cell-time",
        formatTimestamp(timestamp, timezone, {seconds: true}),
        "Caption2/Emphasized",
      ),
      text("span", "plant-overview-trend-realtime-cell-kicker", "Live", "Caption2/Emphasized"),
    );
    const modules = text("div", "plant-overview-trend-realtime-cell-modules");
    for (const dataset of currentCellData.datasets) {
      if (!selected.has(dataset.sn)) continue;
      const battery = cellBatteryMetadata().get(dataset.sn);
      const batteryName = battery?.name || dataset.sn;
      const cellSeries = dataset.series.filter(item => item.kind === "cell-voltage");
      const moduleVoltage = dataset.series.find(item => item.kind === "module-voltage")
        ?.values[index];
      const moduleBalance = dataset.series.find(item => item.kind === "module-balance")
        ?.values[index];
      const card = text("section", "plant-overview-trend-realtime-cell-module");
      const head = text("div", "plant-overview-trend-realtime-cell-module-head");
      const swatch = text("span", "plant-overview-trend-realtime-cell-swatch");
      swatch.style.setProperty(
        "background",
        battery?.color || "var(--wd-accent-orange)",
      );
      head.append(
        swatch,
        text("strong", "plant-overview-trend-realtime-cell-module-name", batteryName),
        text(
          "span",
          "plant-overview-trend-realtime-cell-module-meta",
          [
            moduleVoltage === null || moduleVoltage === undefined
              ? ""
              : `${Number(moduleVoltage).toFixed(1)} V`,
            moduleBalance === null || moduleBalance === undefined
              ? ""
              : Number(moduleBalance) ? "Balancing" : "Idle",
          ].filter(Boolean).join(" · "),
        ),
      );
      const grid = text("div", "plant-overview-trend-realtime-cell-grid");
      for (const item of cellSeries) {
        const value = item.values[index];
        if (value === null || value === undefined) continue;
        const reading = text("span", "plant-overview-trend-realtime-cell-reading");
        reading.append(
          text("span", "plant-overview-trend-realtime-cell-index", item.label),
          text(
            "span",
            "plant-overview-trend-realtime-cell-value",
            `${Number(value).toFixed(3)} V`,
          ),
        );
        grid.append(reading);
      }
      card.append(head, grid);
      modules.append(card);
    }
    realtimeCellPanelBody.replaceChildren(header, modules);
  }

  function hideCellBalanceReadout() {
    cancelAnimationFrame(cellBalanceReadoutFrame);
    cellBalanceReadoutFrame = 0;
    pendingCellBalanceReadout = null;
    cellBalanceReadout.hidden = true;
    cellBalanceReadoutBody.replaceChildren();
  }

  function scheduleCellBalanceReadout(index, pointerX = null, anchorTop = null) {
    pendingCellBalanceReadout = {index, pointerX, anchorTop};
    if (cellBalanceReadoutFrame) return;
    cellBalanceReadoutFrame = requestAnimationFrame(() => {
      cellBalanceReadoutFrame = 0;
      const pending = pendingCellBalanceReadout;
      pendingCellBalanceReadout = null;
      if (!pending || destroyed) return;
      updateCellBalanceReadout(
        pending.index,
        pending.pointerX,
        pending.anchorTop,
      );
    });
  }

  function updateCellBalanceReadout(index, pointerX = null, anchorTop = null) {
    const times = currentCellBalanceData?.times || [];
    if (!times.length) {
      hideCellBalanceReadout();
      return;
    }
    const safeIndex = clamp(index, 0, times.length - 1);
    const series = cellSeriesFromData(currentCellBalanceData);
    const active = series.filter(item => finite(item.values[safeIndex]) === 1);
    if (!active.length) {
      hideCellBalanceReadout();
      return;
    }
    const title = text("div", "plant-overview-cell-balance-readout-title-row");
    const titleIcon = createMaskedIcon(
      assetURL("cell-balance.svg"),
      "plant-overview-cell-balance-readout-icon",
    );
    title.append(
      titleIcon,
      text(
        "strong",
        "plant-overview-cell-balance-readout-title",
        "Balance Function",
        "Caption1/Emphasized",
      ),
    );
    const table = text("div", "plant-overview-cell-balance-readout-table");
    table.setAttribute("role", "table");
    const selectedBatteryCount = new Set(active.map(item => item.batterySn)).size;
    for (const item of active) {
      const point = item.points?.find(entry => entry.timestamp === times[safeIndex]);
      const metadata = point?.metadata || {};
      const cellLabel = selectedBatteryCount > 1
        ? `${item.batteryName} · ${metadata.cellNo || item.label}`
        : metadata.cellNo || item.label;
      const row = text("div", "plant-overview-cell-balance-readout-table-row");
      row.setAttribute("role", "row");
      row.dataset.bmuSn = item.batterySn;
      row.dataset.cell = cellLabel;
      const cell = text(
        "span",
        "plant-overview-cell-balance-readout-cell",
        cellLabel,
        "Caption2/Emphasized",
      );
      const startLabel = metadata.startTime
        ? formatTimestamp(metadata.startTime, timezone)
        : "--";
      let endLabel = "--";
      if (metadata.endTime) {
        const fullEnd = formatTimestamp(metadata.endTime, timezone);
        endLabel = startLabel !== "--" &&
          fullEnd.slice(0, 10) === startLabel.slice(0, 10)
          ? formatTimestamp(metadata.endTime, timezone, {clock: true})
          : fullEnd;
      }
      const range = text(
        "span",
        "plant-overview-cell-balance-readout-range",
        `${startLabel} – ${endLabel}`,
        "Caption2/Regular",
      );
      cell.setAttribute("role", "cell");
      range.setAttribute("role", "cell");
      row.append(
        cell,
        range,
      );
      table.append(row);
    }
    cellBalanceReadoutBody.replaceChildren(title, table);
    cellBalanceReadout.hidden = false;
    cellBalanceReadout.style.visibility = "hidden";
    const percent = times.length <= 1 ? 50 : (safeIndex / (times.length - 1)) * 100;
    const plotWidth = Math.max(1, cellBalancePlot.clientWidth);
    const readoutWidth = Math.min(cellBalanceReadout.offsetWidth, plotWidth - 16);
    const anchorX = (pointerX ?? percent / 100 * plotWidth);
    const left = Math.max(
      8,
      Math.min(anchorX - readoutWidth / 2, plotWidth - readoutWidth - 8),
    );
    cellBalanceReadout.style.left = `${left}px`;
    const plotTop = cellBalancePlot.getBoundingClientRect().top;
    const segmentTop = Number.isFinite(anchorTop)
      ? anchorTop
      : plotTop;
    const safeBottom = segmentTop - 8;
    cellBalanceReadout.style.top = `${
      safeBottom - plotTop - cellBalanceReadout.offsetHeight
    }px`;
    cellBalanceReadout.style.bottom = "auto";
    cellBalanceReadout.style.visibility = "visible";
    if (pointerX !== null) {
      cellBalanceReadout.style.setProperty("--cell-balance-pointer-x", `${pointerX}px`);
    }
  }

  function scaleGroupForSeries(series) {
    const unit = String(metricForSeries(series).unit || "").trim().toLocaleLowerCase("en");
    if (unit === "v") return "voltage-v";
    if (unit === "mv") return "voltage-mv";
    if (unit === "a") return "current-a";
    if (unit === "kw") return "power-kw";
    if (unit === "w") return "power-w";
    if (unit === "kwh") return "energy-kwh";
    if (unit === "hz") return "frequency-hz";
    if (unit === "°c" || unit === "℃") return "temperature-c";
    if (unit === "%") return "percent";
    return `unit-${unit || "default"}`;
  }

  function metricForSeries(series) {
    if (series.meta) return series.meta;
    const cached = metricBySeries.get(series);
    if (cached) return cached;
    const legend = legendByField(series.field);
    const fallback = legend
      ? metricForLegendOption(legend)
      : metricForField(series.field);
    const metric = {
      ...fallback,
      label: series.label || fallback.label,
      unit: series.unit ?? fallback.unit,
      group: series.group || fallback.group,
      groupTitle: series.groupTitle || fallback.groupTitle,
      color: series.color || fallback.color,
    };
    metricBySeries.set(series, metric);
    return metric;
  }

  function renderLegend() {
    legend.replaceChildren();
    const selected = selectedFields || currentSeries.map(series => series.field);
    for (const field of selected) {
      const series = currentSeries.find(item => item.field === field);
      const metric = series ? metricForSeries(series) : metricForField(field);
      const item = text("span", "plant-overview-trend-legend-item");
      item.dataset.field = field;
      const swatch = text("span", "plant-overview-trend-legend-dot");
      swatch.style.setProperty("--trend-series-color", metric.color);
      item.append(
        swatch,
        text("span", "plant-overview-trend-legend-label", metric.label, "Caption1/Regular"),
      );
      legend.append(item);
    }
  }

  function renderAxis() {
    axis.replaceChildren();
    const query = currentQueryRange();
    const duration = query.endTime - query.startTime;
    const clock = duration <= 26 * 60 * 60 * 1000;
    const availableWidth = Math.max(
      1,
      axis.clientWidth || plot.clientWidth || innerWidth - 64,
    );
    const minimumGap = clock ? 118 : 176;
    const maximumTicks = clock ? 6 : 5;
    const count = clamp(
      Math.floor(availableWidth / minimumGap) + 1,
      2,
      maximumTicks,
    );
    axis.dataset.labelCount = String(count);
    axis.dataset.minimumGap = String(minimumGap);
    if (!currentTimes.length) return;
    for (let index = 0; index < count; index += 1) {
      const position = count === 1 ? 0 : index / (count - 1);
      const timestamp = index === 0
        ? query.startTime
        : index === count - 1
          ? query.endTime
          : Math.round(query.startTime + duration * position);
      const label = text(
        "span",
        "plant-overview-trend-axis-label",
        formatTimestamp(timestamp, timezone, {
          clock,
          seconds: clock || index === 0 || index === count - 1,
        }),
        "Caption2/Regular",
      );
      label.style.left = `${position * 100}%`;
      axis.append(label);
    }
  }

  function baseEpochRange() {
    return {
      startTime: wallDateToTimestamp(baseRange.start, timezone),
      endTime: wallDateToTimestamp(baseRange.end, timezone),
    };
  }

  function updateZoomSlider() {
    const start = clamp(zoomWindowState.start, 0, 1);
    const end = clamp(zoomWindowState.end, start, 1);
    zoomWindow.style.left = `${start * 100}%`;
    zoomWindow.style.width = `${Math.max(1.5, (end - start) * 100)}%`;
    zoomStart.style.left = `${start * 100}%`;
    zoomEnd.style.left = `${end * 100}%`;
    zoomStart.dataset.value = String(Math.round(start * 1000) / 10);
    zoomEnd.dataset.value = String(Math.round(end * 1000) / 10);
    zoomStart.setAttribute("aria-valuemin", "0");
    zoomStart.setAttribute("aria-valuemax", String(Math.round((end - .02) * 100)));
    zoomStart.setAttribute("aria-valuenow", String(Math.round(start * 100)));
    zoomStart.setAttribute("aria-valuetext", zoomHandleValueText(zoomStart));
    zoomEnd.setAttribute("aria-valuemin", String(Math.round((start + .02) * 100)));
    zoomEnd.setAttribute("aria-valuemax", "100");
    zoomEnd.setAttribute("aria-valuenow", String(Math.round(end * 100)));
    zoomEnd.setAttribute("aria-valuetext", zoomHandleValueText(zoomEnd));
    if (zoomBar.dataset.activeHandle) {
      const active = zoomBar.dataset.activeHandle === "start" ? zoomStart : zoomEnd;
      updateZoomTooltip(active);
    }
  }

  function zoomHandlePercent(handle) {
    return handle === zoomStart
      ? zoomWindowState.start
      : zoomWindowState.end;
  }

  function zoomTimestampAt(percent) {
    const base = baseEpochRange();
    return Math.round(
      base.startTime +
      Math.max(0, Math.min(1, percent)) * (base.endTime - base.startTime),
    );
  }

  function zoomHandleValueText(handle) {
    const timestamp = zoomTimestampAt(zoomHandlePercent(handle));
    const base = baseEpochRange();
    const clock = base.endTime - base.startTime <= 26 * 60 * 60 * 1000;
    return `${handle === zoomStart ? "Start" : "End"} ${formatTimestamp(
      timestamp,
      timezone,
      {clock, seconds: true},
    )}`;
  }

  function updateZoomTooltip(handle) {
    const percent = zoomHandlePercent(handle) * 100;
    zoomTooltipText.textContent = zoomHandleValueText(handle);
    zoomTooltip.classList.add("is-visible");
    zoomTooltip.setAttribute("aria-hidden", "false");
    zoomBar.dataset.activeHandle = handle === zoomStart ? "start" : "end";
    const rect = zoomTrack.getBoundingClientRect();
    const halfWidth = Math.max(34, zoomTooltip.getBoundingClientRect().width / 2);
    const x = rect.left + rect.width * percent / 100;
    const left = clamp(x - rect.left, halfWidth, Math.max(halfWidth, rect.width - halfWidth));
    zoomTooltip.style.left = `${left}px`;
  }

  function hideZoomTooltip() {
    if (zoomDrag?.pointerId) return;
    delete zoomBar.dataset.activeHandle;
    zoomTooltip.classList.remove("is-visible");
    zoomTooltip.setAttribute("aria-hidden", "true");
  }

  function setZoomFromWindow({reload: shouldReload = false} = {}) {
    const hasZoom = zoomWindowState.end - zoomWindowState.start < .999;
    if (hasZoom) {
      const base = baseEpochRange();
      const duration = base.endTime - base.startTime;
      zoomRange = {
        startTime: Math.round(base.startTime + duration * zoomWindowState.start),
        endTime: Math.round(base.startTime + duration * zoomWindowState.end),
      };
    } else {
      zoomRange = null;
      zoomWindowState = {start: 0, end: 1};
    }
    updatePeriodLabel();
    if (shouldReload) void reload({initial: false});
  }

  function updateReadout(index, pointerX = null) {
    if (!currentTimes.length) return;
    selectedIndex = clamp(index, 0, currentTimes.length - 1);
    const timestamp = currentTimes[selectedIndex];
    const readout = plot.querySelector(".plant-overview-trend-readout");
    const readoutBody = readout?.querySelector(":scope>.plant-overview-trend-readout-body");
    const crosshair = plot.querySelector(".plant-overview-trend-crosshair");
    const dots = plot.querySelector(".plant-overview-trend-dots");
    if (!readout || !readoutBody || !crosshair || !dots) return;
    const x = currentTimes.length <= 1
      ? 50
      : (selectedIndex / (currentTimes.length - 1)) * 100;
    crosshair.removeAttribute("hidden");
    crosshair.setAttribute("x1", String((x / 100) * PLOT_WIDTH));
    crosshair.setAttribute("x2", String((x / 100) * PLOT_WIDTH));
    dots.replaceChildren();
    const plotWidth = Math.max(1, plot.clientWidth);
    const plotHeight = Math.max(1, plot.clientHeight);
    const dotRadiusX = 3.2 * PLOT_WIDTH / plotWidth;
    const dotRadiusY = 3.2 * (PLOT_HEIGHT + 2) / plotHeight;
    const details = [];
    for (const series of currentSeries) {
      const value = finite(series.values[selectedIndex]);
      if (value === null) continue;
      const metric = metricForSeries(series);
      const scale = series._scale || scaleForValues(series.values);
      const y = yForScaleValue(value, scale);
      const dot = svgNode("ellipse", {
        class: "plant-overview-trend-dot",
        cx: (x / 100) * PLOT_WIDTH,
        cy: y,
        rx: dotRadiusX,
        ry: dotRadiusY,
        style: `--trend-series-color:${metric.color}`,
      });
      dots.append(dot);
      details.push({
        item: series,
        metric,
        value,
        deviceNo: series.deviceNumbers?.[selectedIndex] || null,
      });
    }
    if (!details.length) {
      hideReadout();
      return;
    }
    const header = text(
      "time",
      "plant-overview-trend-readout-time",
      formatTimestamp(timestamp, timezone, {seconds: true}),
      "Caption1/Emphasized",
    );
    header.dateTime = new Date(timestamp).toISOString();
    const list = text("div", "plant-overview-trend-readout-list");
    const detailByField = new Map(
      details.map(detail => [detail.metric.field, detail]),
    );
    const cellMode = isCellMode();
    const flatMetrics = FLAT_TREND_DEVICES.has(deviceType) && !cellMode;
    list.classList.toggle("is-flat", flatMetrics);
    list.classList.toggle("is-cell", cellMode);
    const availableHeight = Math.min(760, window.innerHeight - 32);
    readout.style.maxHeight = `${availableHeight}px`;
    const createRow = metric => {
      const detail = detailByField.get(metric.field);
      const row = text("div", "plant-overview-trend-readout-row");
      row.dataset.field = metric.field;
      const icon = text("span", "plant-overview-trend-tooltip-icon");
      const swatch = text("span", "plant-overview-trend-tooltip-dot");
      swatch.style.setProperty("background", metric.color);
      swatch.style.setProperty("--trend-series-color", metric.color);
      icon.append(swatch);
      row.append(
        icon,
        text(
          "span",
          "plant-overview-trend-readout-label",
          metric.onlineName || metric.label,
        ),
        text(
          "strong",
          "plant-overview-trend-readout-value",
          formatValue(detail?.value, metric.unit, detail?.deviceNo),
          "Caption1/Emphasized",
        ),
      );
      return row;
    };
    if (cellMode) {
      const selectedCategories = new Set(cellSettings?.categories || []);
      const selectedBatteries = new Set(cellSettings?.bmuSns || []);
      const batteries = cellBatteryMetadata();
      const selectedDatasets = (currentCellData?.datasets || [])
        .filter(dataset => selectedBatteries.has(dataset.sn));
      const clusterSoc = selectedDatasets
        .map(dataset => dataset.series.find(item => item.kind === "cluster-soc"))
        .map(item => finite(item?.values?.[selectedIndex]))
        .find(value => value !== null) ?? null;
      const summary = text("div", "plant-overview-trend-readout-cell-soc");
      summary.append(
        text(
          "span",
          "plant-overview-trend-readout-cell-soc-label",
          "Cluster SOC",
          "Caption1/Regular",
        ),
        text(
          "strong",
          "plant-overview-trend-readout-cell-soc-value",
          clusterSoc === null ? "--" : `${clusterSoc.toFixed(1)}%`,
          "Caption1/Emphasized",
        ),
      );
      const modules = text("div", "plant-overview-trend-readout-cell-modules");
      modules.style.setProperty(
        "--plant-overview-cell-module-count",
        String(Math.max(1, selectedDatasets.length)),
      );
      let renderedModules = 0;
      for (const dataset of selectedDatasets) {
        const battery = batteries.get(dataset.sn);
        const batteryName = battery?.name || dataset.sn;
        const moduleVoltageSeries = dataset.series.find(item =>
          item.kind === "module-voltage"
        );
        const moduleBalanceSeries = dataset.series.find(item =>
          item.kind === "module-balance"
        );
        const moduleVoltage = finite(moduleVoltageSeries?.values?.[selectedIndex]);
        const moduleBalance = finite(moduleBalanceSeries?.values?.[selectedIndex]);
        const cellSeries = selectedCategories.has("cell-voltage")
          ? dataset.series
            .filter(item => item.kind === "cell-voltage")
            .sort((left, right) =>
              Number(left.label.match(/\d+/)?.[0] || 0) -
              Number(right.label.match(/\d+/)?.[0] || 0)
            )
          : [];
        if (!cellSeries.length && moduleVoltage === null) continue;
        const card = text("section", "plant-overview-trend-readout-cell-module");
        card.dataset.bmuSn = dataset.sn;
        const cardHead = text("header", "plant-overview-trend-readout-cell-module-head");
        const swatch = text("span", "plant-overview-trend-readout-cell-module-dot");
        swatch.style.setProperty(
          "--trend-series-color",
          battery?.color || "var(--wd-accent-orange)",
        );
        cardHead.append(
          swatch,
          text(
            "strong",
            "plant-overview-trend-readout-cell-module-name",
            batteryName,
            "Caption1/Emphasized",
          ),
        );
        const moduleVoltageRow = text(
          "div",
          "plant-overview-trend-readout-cell-module-summary",
        );
        moduleVoltageRow.append(
          text(
            "span",
            "plant-overview-trend-readout-cell-module-summary-label",
            "Module Voltage",
            "Caption1/Regular",
          ),
          text(
            "strong",
            "plant-overview-trend-readout-cell-module-summary-value",
            moduleVoltage === null ? "--" : `${moduleVoltage.toFixed(1)} V`,
            "Caption1/Emphasized",
          ),
        );
        card.append(cardHead, moduleVoltageRow);
        if (selectedCategories.has("module-balance") && moduleBalance !== null) {
          const moduleBalanceRow = text(
            "div",
            "plant-overview-trend-readout-cell-module-summary",
          );
          moduleBalanceRow.classList.add("is-balance");
          moduleBalanceRow.append(
            text(
              "span",
              "plant-overview-trend-readout-cell-module-summary-label",
              "Module balance",
              "Caption1/Regular",
            ),
            text(
              "strong",
              "plant-overview-trend-readout-cell-module-summary-value",
              moduleBalance ? "On" : "Off",
              "Caption1/Emphasized",
            ),
          );
          card.append(moduleBalanceRow);
        }
        if (cellSeries.length) {
          const grid = text("div", "plant-overview-trend-readout-cell-grid");
          const balanceDataset = currentCellBalanceData?.datasets
            ?.find(item => item.sn === dataset.sn);
          for (const item of cellSeries) {
            const cellNumber = item.label.match(/\d+/)?.[0] || item.label;
            const value = finite(item.values[selectedIndex]);
            const point = item.points?.find(entry => entry.timestamp === timestamp);
            const balanceSeries = balanceDataset?.series.find(series => {
              const metadata = series.points?.find(entry =>
                entry.timestamp === timestamp
              )?.metadata;
              const seriesNumber = `${metadata?.cellNo || ""} ${series.label}`
                .match(/\d+/)?.[0];
              return seriesNumber === cellNumber;
            });
            const isBalancing = Boolean(point?.metadata?.isBalance) ||
              finite(balanceSeries?.values?.[selectedIndex]) === 1;
            const reading = text("div", "plant-overview-trend-readout-cell");
            reading.dataset.cell = `Cell #${cellNumber}`;
            reading.classList.toggle("is-balancing", isBalancing);
            reading.append(
              text(
                "span",
                "plant-overview-trend-readout-cell-label",
                `Cell #${cellNumber}`,
                "Caption2/Regular",
              ),
              text(
                "strong",
                "plant-overview-trend-readout-cell-value",
                value === null ? "--" : `${value.toFixed(3)} V`,
                "Caption2/Emphasized",
              ),
            );
            grid.append(reading);
          }
          card.append(grid);
        }
        modules.append(card);
        renderedModules += 1;
      }
      if (!renderedModules) {
        hideReadout();
        return;
      }
      readout.dataset.cellModuleCount = String(renderedModules);
      list.classList.add("is-cell-modules");
      list.append(summary, modules);
    } else if (flatMetrics) {
      const legendPosition = new Map(
        legendOptions.map((option, index) => [
          option.field || option.serverPropertyName,
          index,
        ]),
      );
      details.sort((left, right) =>
        (legendPosition.get(left.metric.field) ?? Number.MAX_SAFE_INTEGER) -
        (legendPosition.get(right.metric.field) ?? Number.MAX_SAFE_INTEGER)
      );
      const column = text("div", "plant-overview-trend-readout-column is-flat");
      column.append(...details.map(detail => createRow(detail.metric)));
      list.append(column);
    } else {
      const groupedDetails = groupMetrics(details.map(detail => detail.metric));
      const maxColumns = fullscreen
        ? 3
        : window.innerWidth >= 1100
          ? 4
          : window.innerWidth >= 760
            ? 3
            : window.innerWidth >= 520
              ? 2
              : 1;
      const preferredColumns = details.length <= 6
        ? 1
        : details.length <= 14
          ? 2
          : details.length <= 30
            ? 3
            : 4;
      const columns = Math.min(maxColumns, preferredColumns, groupedDetails.length);
      const groupedColumns = balancedReadoutRows(groupedDetails, columns);
      for (const rowColumn of groupedColumns) {
        const column = text("div", "plant-overview-trend-readout-column");
        const flushGroup = (group, metrics) => {
          if (!group || !metrics.length) return;
          const groupElement = text("section", "plant-overview-trend-readout-group");
          groupElement.dataset.group = group.id;
          const groupHead = text("div", "plant-overview-trend-readout-group-head");
          groupHead.append(
            createMaskedIcon(
              assetURL(group.icon),
              "plant-overview-trend-readout-group-icon",
            ),
            text(
              "span",
              "plant-overview-trend-readout-group-title",
              metricGroupTitle(group.id, group.title),
            ),
          );
          const groupBody = text("div", "plant-overview-trend-readout-group-body");
          groupBody.append(...metrics.map(createRow));
          groupElement.append(groupHead, groupBody);
          column.append(groupElement);
        };
        let activeGroup = null;
        let activeMetrics = [];
        for (const {group, metric} of rowColumn) {
          if (activeGroup?.id !== group.id) {
            flushGroup(activeGroup, activeMetrics);
            activeGroup = group;
            activeMetrics = [];
          }
          activeMetrics.push(metric);
        }
        flushGroup(activeGroup, activeMetrics);
        list.append(column);
      }
    }
    releaseReadoutCloseSurface();
    readoutBody.replaceChildren(header, list);
    readout.classList.toggle("is-flat", flatMetrics);
    readout.classList.toggle("is-cell", cellMode);
    readout.classList.toggle("is-cell-modules", cellMode);
    readout.classList.toggle("is-pinned", pinnedIndex !== null);
    if (pinnedIndex !== null) {
      const closeReadout = actionButton(
        "plant-overview-trend-readout-close",
        "Close trend details",
      );
      closeReadout.append(
        createMaskedIcon(
          assetURL("tab-close.svg"),
          "plant-overview-trend-readout-close-icon",
        ),
      );
      closeReadout.addEventListener("click", event => {
        event.stopPropagation();
        pinnedIndex = null;
        hideReadout();
      });
      readoutBody.append(closeReadout);
      if (glass) {
        glass.addSurface({host: closeReadout, radius: 10});
        readoutCloseSurface = closeReadout;
      }
    }
    readout.hidden = false;
    const normalizedX = pointerX === null ? x : pointerX;
    const plotRect = plot.getBoundingClientRect();
    const pointerLeft = normalizedX / 100 * plotRect.width;
    const crosshairLeft = x / 100 * plotRect.width;
    const maxLeft = Math.max(0, plotRect.width - readout.offsetWidth);
    const readoutHeight = readout.getBoundingClientRect().height;
    if (fullscreen) {
      const gap = 12;
      const canPlaceRight = crosshairLeft + gap + readout.offsetWidth <= plotRect.width;
      const canPlaceLeft = crosshairLeft - gap - readout.offsetWidth >= 0;
      const preferRight = readoutPrefersRight(details, index);
      const placeRight = preferRight
        ? canPlaceRight || !canPlaceLeft
        : canPlaceLeft
          ? false
          : true;
      const left = placeRight
        ? crosshairLeft + gap
        : crosshairLeft - gap - readout.offsetWidth;
      readout.style.left = `${Math.max(0, Math.min(left, maxLeft))}px`;
      const top = Math.max(8, (plotRect.height - readoutHeight) / 2);
      readout.style.top = `${top}px`;
    } else {
      const left = Math.max(0, Math.min(pointerLeft - readout.offsetWidth / 2, maxLeft));
      readout.style.left = `${left}px`;
      let top = -readoutHeight - 12;
      if (plotRect.top + top < 12) {
        top = 10;
      }
      if (plotRect.top + top + readoutHeight > window.innerHeight - 12) {
        top = window.innerHeight - 12 - plotRect.top - readoutHeight;
      }
      readout.style.top = `${top}px`;
    }
    crosshair.dataset.index = String(selectedIndex);
    syncSplitReadouts(selectedIndex, x);
  }

  function scheduleReadoutUpdate(index, pointerX = null) {
    if (!currentTimes.length || pinnedIndex !== null) return;
    pendingReadoutUpdate = {index, pointerX};
    if (readoutUpdateFrame) return;
    readoutUpdateFrame = requestAnimationFrame(() => {
      readoutUpdateFrame = 0;
      const pending = pendingReadoutUpdate;
      pendingReadoutUpdate = null;
      if (
        !pending ||
        destroyed ||
        pinnedIndex !== null ||
        section.dataset.trendState !== "ready"
      ) return;
      updateReadout(pending.index, pending.pointerX);
    });
  }

  function hideReadout() {
    cancelAnimationFrame(readoutUpdateFrame);
    readoutUpdateFrame = 0;
    pendingReadoutUpdate = null;
    releaseReadoutCloseSurface();
    const readout = plot.querySelector(".plant-overview-trend-readout");
    const crosshair = plot.querySelector(".plant-overview-trend-crosshair");
    const dots = plot.querySelector(".plant-overview-trend-dots");
    if (readout) readout.hidden = true;
    if (crosshair) crosshair.setAttribute("hidden", "");
    if (dots) dots.replaceChildren();
    selectedIndex = null;
    hovered = false;
    hideSplitReadouts();
  }

  function hideSplitReadouts() {
    for (const readout of splitHost.querySelectorAll(".plant-trend-split-readout")) {
      readout.hidden = true;
    }
    for (const crosshair of splitHost.querySelectorAll(".plant-trend-split-crosshair")) {
      crosshair.setAttribute("hidden", "");
      crosshair.removeAttribute("data-index");
    }
    for (const dots of splitHost.querySelectorAll(".plant-trend-split-dots")) {
      dots.replaceChildren();
    }
  }

  function readoutPrefersRight(details, index) {
    let rising = 0;
    let falling = 0;
    for (const {item} of details) {
      const previous = finite(item.values[index - 1]);
      const next = finite(item.values[index + 1]);
      if (previous === null || next === null || next === previous) continue;
      if (next > previous) rising += 1;
      else falling += 1;
    }
    return falling >= rising;
  }

  function ensureSplitReadoutSurface(readout) {
    if (
      !glass ||
      !readout?.isConnected ||
      readout.querySelector(":scope>.wd-glass-material")
    ) return;
    glass.addSurface({host: readout, radius: 12, interactive: false});
    if (!splitReadoutSurfaces.includes(readout)) splitReadoutSurfaces.push(readout);
  }

  function syncSplitReadouts(index, pointerPercent) {
    if (!splitHost || splitHost.hidden || !currentTimes.length) return;
    const time = currentTimes[index];
    for (const card of splitHost.querySelectorAll(".plant-trend-split-card")) {
      const groupId = card.dataset.group;
      const body = card.querySelector(".plant-trend-split-body");
      const svg = body?.querySelector(".plant-trend-split-svg");
      const crosshair = body?.querySelector(".plant-trend-split-crosshair");
      const dots = body?.querySelector(".plant-trend-split-dots");
      const readout = body?.querySelector(".plant-trend-split-readout");
      const readoutBody = readout?.querySelector(":scope>.plant-trend-split-readout-body");
      if (!body || !svg || !crosshair || !dots || !readout || !readoutBody) continue;
      ensureSplitReadoutSurface(readout);
      const series = currentSeries.filter(item =>
        metricForSeries(item).group === groupId
      );
      const details = [];
      for (const item of series) {
        const value = finite(item.values[index]);
        if (value === null) continue;
        details.push({
          item,
          metric: metricForSeries(item),
          value,
          deviceNo: item.deviceNumbers?.[index] || null,
        });
      }
      if (!details.length) {
        crosshair.setAttribute("hidden", "");
        dots.replaceChildren();
        readout.hidden = true;
        continue;
      }
      const svgRect = svg.getBoundingClientRect();
      const x = clamp(pointerPercent, 0, 100);
      crosshair.removeAttribute("hidden");
      crosshair.setAttribute("x1", String((x / 100) * PLOT_WIDTH));
      crosshair.setAttribute("x2", String((x / 100) * PLOT_WIDTH));
      crosshair.dataset.index = String(index);
      dots.replaceChildren();
      const dotRadiusX = 3.2 * PLOT_WIDTH / Math.max(1, svgRect.width);
      const dotRadiusY = 3.2 * (PLOT_HEIGHT + 2) / Math.max(1, svgRect.height);
      for (const {item, metric, value} of details) {
        const scale = item._scale || scaleForValues(item.values);
        const y = yForScaleValue(value, scale);
        dots.append(svgNode("ellipse", {
          class: "plant-overview-trend-dot",
          cx: (x / 100) * PLOT_WIDTH,
          cy: y,
          rx: dotRadiusX,
          ry: dotRadiusY,
          style: `--trend-series-color:${metric.color}`,
        }));
      }
      const header = text(
        "time",
        "plant-trend-split-readout-time",
        formatTimestamp(time, timezone, {seconds: true}),
        "Caption2/Emphasized",
      );
      header.dateTime = new Date(time).toISOString();
      const list = text("div", "plant-trend-split-readout-list");
      list.style.setProperty(
        "--plant-trend-split-readout-columns",
        details.length > 6 ? "2" : "1",
      );
      for (const {metric, value, deviceNo} of details) {
        const row = text("div", "plant-trend-split-readout-row");
        const swatch = text("span", "plant-trend-split-readout-dot");
        swatch.style.setProperty("background", metric.color);
        row.append(
          swatch,
          text(
            "span",
            "plant-trend-split-readout-label",
            metric.onlineName || metric.label,
            "Caption2/Regular",
          ),
          text(
            "strong",
            "plant-trend-split-readout-value",
            formatValue(value, metric.unit, deviceNo),
            "Caption2/Emphasized",
          ),
        );
        list.append(row);
      }
      readoutBody.replaceChildren(header, list);
      readout.dataset.compact = String(details.length === 1);
      readout.hidden = false;
      const bodyRect = body.getBoundingClientRect();
      const maxLeft = Math.max(8, bodyRect.width - readout.offsetWidth - 8);
      const crosshairLeft = svgRect.left - bodyRect.left + x / 100 * svgRect.width;
      const gap = details.length === 1 ? 6 : 10;
      const canPlaceRight = crosshairLeft + gap + readout.offsetWidth <= bodyRect.width;
      const canPlaceLeft = crosshairLeft - gap - readout.offsetWidth >= 0;
      const preferRight = readoutPrefersRight(details, index);
      const readoutOnRight = preferRight
        ? canPlaceRight || !canPlaceLeft
        : canPlaceLeft
          ? false
          : true;
      readout.style.left = `${
        readoutOnRight
          ? Math.min(maxLeft, crosshairLeft + gap)
          : Math.max(0, crosshairLeft - gap - readout.offsetWidth)
      }px`;
      readout.style.top = `${Math.max(
        8,
        (bodyRect.height - readout.offsetHeight) / 2,
      )}px`;
    }
  }

  function disposeHoverPanels() {
    while (hoverDisposers.length) hoverDisposers.pop()();
  }

  function tooltipRow(label, value) {
    const row = text("div", "plant-trend-event-tooltip-row");
    row.append(
      text("span", "plant-trend-event-tooltip-label", label, "Caption2/Regular"),
      text("strong", "plant-trend-event-tooltip-value", value, "Caption1/Regular"),
    );
    return row;
  }

  function dismissReadoutForEventTooltip() {
    pinnedIndex = null;
    hideReadout();
  }

  function faultPlacements() {
    const query = currentQueryRange();
    const visible = currentFaults
      .filter(fault => {
        const endedAt = fault.endedAt ?? query.endTime;
        return endedAt >= query.startTime && fault.startedAt <= query.endTime;
      })
      .sort((left, right) =>
        left.startedAt - right.startedAt ||
        (right.endedAt ?? query.endTime) - (left.endedAt ?? query.endTime)
      );
    const laneEnds = [];
    const placed = visible.map(fault => {
      const startTime = Math.max(query.startTime, fault.startedAt);
      const endTime = Math.min(query.endTime, fault.endedAt ?? query.endTime);
      let lane = laneEnds.findIndex(lastEnd => lastEnd <= startTime);
      if (lane < 0) lane = laneEnds.length;
      // A zero-duration event still needs a visible hit target and must not
      // share a lane with another event at the exact same instant.
      laneEnds[lane] = Math.max(endTime, startTime + 1);
      return {...fault, _lane: lane, _startTime: startTime, _endTime: endTime};
    });
    return {
      query,
      placed,
      laneCount: Math.max(1, laneEnds.length),
    };
  }

  function faultLaneGeometry(laneCount) {
    const trackHeight = 28;
    const padding = 4;
    const available = trackHeight - padding * 2;
    const lanes = Math.max(1, laneCount);
    const laneStep = available / lanes;
    const gap = lanes === 1 ? 0 : Math.min(2, laneStep * .2);
    const barHeight = Math.max(1.5, Math.min(14, laneStep - gap));
    return {
      trackHeight,
      laneCenter: lane => padding + (lane + .5) * laneStep,
      laneTop: lane => padding + (lane + .5) * laneStep - barHeight / 2,
      barHeight,
    };
  }

  function renderFaultTrack() {
    faultTrackBody.replaceChildren();
    const enabled = selectedFields?.includes("errorFault");
    if (!enabled) {
      faultTrack.hidden = true;
      section.classList.remove("has-fault-track");
      return;
    }
    const {query, placed, laneCount} = faultPlacements();
    const duration = Math.max(1, query.endTime - query.startTime);
    const hasVisibleFaults = placed.length > 0;
    faultTrack.hidden = !hasVisibleFaults;
    section.classList.toggle("has-fault-track", hasVisibleFaults);
    if (!hasVisibleFaults) return;
    const {trackHeight, laneCenter, laneTop, barHeight} = faultLaneGeometry(laneCount);
    faultTrack.style.setProperty("--fault-track-height", `${trackHeight}px`);
    faultTrackBody.style.height = `${trackHeight}px`;
    for (let lane = 0; lane < laneCount; lane += 1) {
      const guide = text("span", "plant-overview-trend-fault-guide");
      guide.style.top = `${laneCenter(lane)}px`;
      faultTrackBody.append(guide);
    }
    for (const fault of placed) {
      const start = clamp((fault._startTime - query.startTime) / duration, 0, 1);
      const end = clamp(
        (fault._endTime - query.startTime) / duration,
        start,
        1,
      );
      const marker = text(
        "button",
        `plant-overview-trend-fault-event${fault.type === 3 ? " is-fault" : " is-warning"}`,
      );
      marker.type = "button";
      marker.setAttribute("role", "listitem");
      marker.setAttribute(
        "aria-label",
        `${fault.name}${fault.code ? `, code ${fault.code}` : ""}, ${formatTimestamp(fault.startedAt, timezone)}`,
      );
      marker.style.left = `${start * 100}%`;
      marker.style.width = `${Math.max(.7, (end - start) * 100)}%`;
      marker.style.setProperty("--fault-lane-top", `${laneTop(fault._lane)}px`);
      marker.style.setProperty("--fault-bar-height", `${barHeight}px`);
      marker.style.borderRadius = `${Math.min(7, barHeight / 2)}px`;
      marker.dataset.lane = String(fault._lane);
      bindHoverPanel(
        marker,
        fault.name,
        "Fault details",
        292,
        {
          align: "center",
          registerOptions: {placement: "above"},
          panelClassName: "plant-trend-event-tooltip-panel",
          renderContent: () => {
            dismissReadoutForEventTooltip();
            const panel = text("div", "plant-trend-event-tooltip");
            const title = text(
              "div",
              "plant-trend-event-tooltip-title",
              fault.code ? `${fault.name} · ${fault.code}` : fault.name,
              "Footnote/Emphasized",
            );
            panel.append(
              title,
              tooltipRow("Started", formatTimestamp(fault.startedAt, timezone)),
              tooltipRow(
                "Ended",
                fault.endedAt === null
                  ? "Not ended"
                  : formatTimestamp(fault.endedAt, timezone),
              ),
            );
            if (fault.deviceName || fault.serialNumber) {
              panel.append(tooltipRow(
                "Device",
                [fault.deviceName, fault.serialNumber]
                  .filter(Boolean)
                  .join(" · "),
              ));
            }
            return panel;
          },
        },
      );
      faultTrackBody.append(marker);
    }
  }

  function renderReplacementMarkers() {
    plot.querySelector(".plant-overview-trend-replacements")?.remove();
    const query = currentQueryRange();
    const duration = Math.max(1, query.endTime - query.startTime);
    const visible = currentReplacements.filter(record =>
      record.effectiveTime >= query.startTime &&
      record.effectiveTime <= query.endTime
    );
    if (!visible.length) return;
    const layer = text("div", "plant-overview-trend-replacements");
    layer.setAttribute("aria-label", "Device replacement markers");
    for (const record of visible) {
      const progress = clamp(
        (record.effectiveTime - query.startTime) / duration,
        0,
        1,
      );
      const marker = text("button", "plant-overview-trend-replacement");
      marker.type = "button";
      marker.style.left = `${progress * 100}%`;
      marker.setAttribute(
        "aria-label",
        `Device replaced at ${formatTimestamp(record.effectiveTime, timezone)}`,
      );
      const image = document.createElement("img");
      image.src = assetURL("plants/trend/replacement-marker.png");
      image.alt = "";
      image.setAttribute("aria-hidden", "true");
      marker.append(image, text("span", "plant-overview-trend-replacement-line"));
      bindHoverPanel(
        marker,
        "Device replacement",
        "Replacement details",
        292,
        {
          align: "center",
          registerOptions: {placement: "above"},
          panelClassName: "plant-trend-event-tooltip-panel",
          renderContent: () => {
            dismissReadoutForEventTooltip();
            const panel = text("div", "plant-trend-event-tooltip");
            panel.append(
              text(
                "div",
                "plant-trend-event-tooltip-title",
                "Device replacement",
                "Footnote/Emphasized",
              ),
              tooltipRow("Date", formatTimestamp(record.effectiveTime, timezone)),
              tooltipRow("Old SN", record.oldProductSn || "--"),
              tooltipRow("New SN", record.newProductSn || "--"),
              tooltipRow("Operator", record.operatorEmail || "--"),
            );
            return panel;
          },
        },
      );
      layer.append(marker);
    }
    plot.append(layer);
  }

  function renderAuxiliaryLayers() {
    disposeHoverPanels();
    renderFaultTrack();
    if (plot.querySelector(".plant-overview-trend-svg")) {
      renderReplacementMarkers();
    }
  }

  function releaseReadoutSurface() {
    if (!readoutSurface) return;
    glass?.removeSurface(readoutSurface);
    readoutSurface = null;
  }

  function releaseReadoutCloseSurface() {
    if (!readoutCloseSurface) return;
    glass?.removeSurface(readoutCloseSurface);
    readoutCloseSurface = null;
  }

  function displayPointLimit(width = plot.clientWidth) {
    return Math.round(clamp((width || PLOT_WIDTH) * 1.1, 96, 1200));
  }

  function renderChart({animate = true} = {}) {
    hideState();
    releaseReadoutCloseSurface();
    releaseReadoutSurface();
    plot.dataset.pointCount = String(currentTimes.length);
    plot.dataset.renderedPointCount = "0";
    plot.dataset.renderSampling = "none";
    plot.replaceChildren(statePanel);
    renderLegend();
    renderAuxiliaryLayers();
    renderCellBalance();
    renderRealtimeCellPanel();
    if (!currentTimes.length || !currentSeries.length) {
      const cellMode = isCellMode();
      showState(
        cellMode ? "No cell data" : "No trend data",
        cellMode
          ? "Select a module and at least one cell data option."
          : selectedFields?.length
            ? "No readings were returned for this range."
            : "Choose at least one metric to display the trend.",
        {action: "reset", kind: "empty"},
      );
      renderAxis();
      renderSplitCharts();
      return;
    }
    currentSeries = isCellMode()
      ? scaleCellSeries(currentSeries)
      : layoutTrendSeries(currentSeries, scaleGroupForSeries);
    const visibleSeries = currentSeries.filter(series =>
      series._scale?.hasData !== false
    );
    if (!visibleSeries.length) {
      const cellMode = isCellMode();
      showState(
        cellMode ? "No cell data" : "No trend data",
        cellMode
          ? "The selected cells contain no readings for this range."
          : "The selected metrics contain no readings for this range.",
        {action: "reset", kind: "empty"},
      );
      renderAxis();
      renderSplitCharts();
      return;
    }
    currentSeries = visibleSeries;
    const maxPathPoints = displayPointLimit();
    plot.dataset.renderSampling = currentTimes.length > maxPathPoints
      ? "adaptive"
      : "full";
    let renderedPointCount = 0;
    const svg = svgNode("svg", {
      class: "plant-overview-trend-svg",
      viewBox: `0 0 ${PLOT_WIDTH} ${PLOT_HEIGHT + 2}`,
      preserveAspectRatio: "none",
      role: "img",
      "aria-label": `Energy trend for ${conditions.find(
        condition => condition.subSysId === activeSubSysId,
      )?.name || deviceType}`,
    });
    const grid = svgNode("path", {
      class: "plant-overview-chart-grid",
      d: [0, 1, 2, 3, 4]
        .map(index => {
          const y = (index / 4) * PLOT_HEIGHT;
          return `M0 ${y.toFixed(2)}H${PLOT_WIDTH}`;
        })
        .join(""),
    });
    svg.append(grid);
    const lines = svgNode("g", {class: "plant-overview-trend-lines"});
    for (const series of currentSeries) {
      const metric = metricForSeries(series);
      const sampled = pathForSeries(series, maxPathPoints);
      renderedPointCount = Math.max(renderedPointCount, sampled.renderedPointCount);
      const path = svgNode("path", {
        class: "plant-overview-chart-line is-data",
        d: sampled.path,
        "data-series": series.field,
        "data-label": metric.label,
        "data-source-point-count": String(sampled.sourcePointCount),
        "data-rendered-point-count": String(sampled.renderedPointCount),
        "data-scale-group": series._scale.group,
        "data-scale-layered": String(Boolean(series._scale.layered)),
        "data-scale-min": String(series._scale.min),
        "data-scale-span": String(series._scale.span),
        "data-scale-center": String(series._scale.center),
        "data-scale-amplitude": String(series._scale.amplitude),
        style: `--trend-series-color:${metric.color}`,
      });
      path.setAttribute("vector-effect", "non-scaling-stroke");
      lines.append(path);
    }
    plot.dataset.renderedPointCount = String(renderedPointCount);
    const crosshair = svgNode("line", {
      class: "plant-overview-trend-crosshair",
      x1: 0,
      x2: 0,
      y1: 0,
      y2: PLOT_HEIGHT,
      hidden: "",
    });
    const dots = svgNode("g", {class: "plant-overview-trend-dots"});
    svg.append(lines, crosshair, dots);
    const selection = text("div", "plant-overview-trend-selection");
    selection.hidden = true;
    const readout = text(
      "div",
      "plant-overview-trend-readout wd-glass--surface wd-glass-popup wd-glass--static",
    );
    readout.hidden = true;
    readout.append(text("div", "plant-overview-trend-readout-body"));
    plot.append(svg, selection, readout);
    if (glass) {
      glass.addSurface({host: readout, radius: 18, interactive: false});
      readoutSurface = readout;
    }
    renderAuxiliaryLayers();
    renderAxis();
    renderSplitCharts();
    const lineNodes = [...lines.children];
    plot.dataset.lineAnimationMode = "none";
    if (animate && !reducedMotion()) {
      const keyframes = [
        {clipPath: "inset(-3px 100% -3px -3px)"},
        {clipPath: "inset(-3px -3px -3px -3px)"},
      ];
      const duration = motionDuration("--wd-motion-chart");
      const easing = motionEasing("--wd-ease-chart");
      if (lineNodes.length > 24) {
        lines.animate(keyframes, {duration, easing, fill: "backwards"});
        plot.dataset.lineAnimationMode = "group";
      } else {
        const maxDelay = motionDuration("--wd-motion-panel");
        const stagger = lineNodes.length > 1
          ? Math.min(
            motionDuration("--wd-motion-stagger") * .45,
            maxDelay / (lineNodes.length - 1),
          )
          : 0;
        for (const [index, path] of lineNodes.entries()) {
          path.animate(keyframes, {
            duration,
            delay: index * stagger,
            easing,
            fill: "backwards",
          });
        }
        plot.dataset.lineAnimationMode = "staggered";
      }
    }
    section.dataset.trendState = "ready";
  }

  function scheduleReload(delay = 0) {
    window.clearTimeout(scheduleReload.timer);
    scheduleReload.timer = window.setTimeout(() => {
      void reload({initial: false});
    }, delay);
  }

  function currentQueryRange() {
    if (zoomRange) return zoomRange;
    return {
      startTime: wallDateToTimestamp(baseRange.start, timezone),
      endTime: wallDateToTimestamp(baseRange.end, timezone),
    };
  }

  async function resolveData({fieldList} = {}) {
    const chartFields = Array.isArray(fieldList)
      ? fieldList.filter(field => field !== "errorFault")
      : fieldList;
    if (!live || !loadLive) {
      if (isCellMode()) {
        const settings = cellSettings || defaultCellSettings();
        const cellData = stubCellData(baseRange, settings);
        return {
          conditions,
          activeTrendId,
          activeSubSysId,
          cellMode: true,
          cellData,
          cellBalanceData: cellData.cellBalanceData || null,
          cellSettings: cellData.cellSettings,
          legendOptions: [],
          defaultFieldIds: [],
          times: cellData.times,
          series: [],
        };
      }
      const generated = stubSeriesFor(
        deviceType,
        baseRange,
        Array.isArray(chartFields) ? chartFields : selectedFields,
      );
      return generated;
    }
    const queryRange = currentQueryRange();
    return loadLive({
      deviceType,
      trendType: DEVICE_TYPE_TO_TREND[deviceType],
      trendId: activeTrendId || undefined,
      subSysId: preferredSubSysId || activeSubSysId || undefined,
      bcuSn: !isCellMode() ? activeSystemClusterId || undefined : undefined,
      startTime: queryRange.startTime,
      endTime: queryRange.endTime,
      fieldList: chartFields,
      cellSettings,
      cellClusterId: isCellMode() ? cellClusterId || undefined : undefined,
    });
  }

  async function loadAuxiliary({render = true} = {}) {
    const token = ++auxiliaryToken;
    const query = currentQueryRange();
    if (isCellMode() || (!activeSubSysId && live)) {
      currentFaults = [];
      currentReplacements = [];
      if (render) renderAuxiliaryLayers();
      return;
    }
    try {
      if (live && gateway) {
        const [faults, replacements] = await Promise.allSettled([
          gateway.listFaults?.({
            subSysId: activeSubSysId,
            startTime: query.startTime,
            endTime: query.endTime,
          }),
          gateway.listReplacements?.({
            subSysId: activeSubSysId,
            startTime: query.startTime,
            endTime: query.endTime,
            status: 1,
          }),
        ]);
        if (destroyed || token !== auxiliaryToken) return;
        currentFaults = faults.status === "fulfilled" && Array.isArray(faults.value)
          ? faults.value
          : [];
        currentReplacements = replacements.status === "fulfilled" &&
          Array.isArray(replacements.value)
          ? replacements.value
          : [];
      } else {
        const duration = Math.max(1, query.endTime - query.startTime);
        currentFaults = [
          {
            id: "preview-grid-relay",
            name: "Grid relay phase-S close fault",
            code: "9121",
            type: 3,
            startedAt: Math.round(query.startTime + duration * .31),
            endedAt: null,
            deviceName: "iHybrid",
            serialNumber: "P02-INV-01",
          },
          {
            id: "preview-battery-temperature",
            name: "Battery temperature warning",
            code: "3268",
            type: 2,
            startedAt: Math.round(query.startTime + duration * .7),
            endedAt: Math.round(query.startTime + duration * .78),
            deviceName: "iStorage",
            serialNumber: "P02-BAT-02",
          },
        ];
        currentReplacements = [{
          id: "preview-replacement",
          effectiveTime: Math.round(query.startTime + duration * .54),
          oldProductSn: "OLD-P02-INV",
          newProductSn: "NEW-P02-INV",
          operatorEmail: "service@example.com",
        }];
        await Promise.resolve();
      }
      if (destroyed || token !== auxiliaryToken) return;
      if (render) renderAuxiliaryLayers();
    } catch {
      if (destroyed || token !== auxiliaryToken) return;
      currentFaults = [];
      currentReplacements = [];
      if (render) renderAuxiliaryLayers();
    }
  }

  async function reload({initial = false, background = false} = {}) {
    window.clearTimeout(scheduleReload.timer);
    scheduleReload.timer = 0;
    const token = ++requestToken;
    pinnedIndex = null;
    hideReadout();
    if (initial) {
      section.dataset.trendState = "loading";
      scheduleLoadingHint();
      if (!initialSkeleton) {
        initialSkeleton = createSkeleton({
          host: plot,
          profile: "chart",
          delay: 140,
        });
      }
    } else if (section.dataset.trendState !== "ready") {
      section.dataset.trendState = "loading";
      scheduleLoadingHint();
    }
    section.setAttribute("aria-busy", "true");
    if (!background) plot.classList.add("is-loading");
    const backgroundAuxiliaryRequest = background &&
      activeSubSysId &&
      !isCellMode()
      ? loadAuxiliary({render:false})
      : null;
    try {
      const result = await resolveData({
        fieldList: selectedFields === null ? undefined : [...selectedFields],
      });
      if (destroyed || token !== requestToken) return;
      const nextConditions = result?.conditions || [];
      syncSystemOptions(nextConditions, result?.activeTrendId || activeTrendId);
      const auxiliaryRequest = backgroundAuxiliaryRequest ||
        loadAuxiliary({render:false});
      if (result?.timezone) timezone = result.timezone;
      const nextCellMode = Boolean(result?.cellMode);
      section.dataset.trendMode = nextCellMode ? "cells" : "metrics";
      if (nextCellMode) {
        currentCellData = result?.cellData || null;
        currentCellBalanceData = result?.cellBalanceData || null;
        const requestedCategories = result?.cellSettings?.categories || [];
        const requestedBatteries = result?.cellSettings?.bmuSns || [];
        cellSettings = {
          categories: requestedCategories.length
            ? [...requestedCategories]
            : [...DEFAULT_CELL_CATEGORIES],
          bmuSns: [...requestedBatteries],
        };
        const activeCondition = activeTrendCondition();
        cellClusterId = activeCondition?.clusters?.find(cluster =>
          cluster.batterys.some(battery =>
            cellSettings.bmuSns.includes(battery.bmuSn)
          )
        )?.id || activeCondition?.clusters?.[0]?.id || "";
        legendOptions = [];
        defaultFields = [];
        selectedFields = [];
        currentTimes = currentCellData?.times || [];
        currentSeries = cellSeriesFromData(currentCellData);
        renderTags();
      } else {
        currentCellData = null;
        currentCellBalanceData = null;
        cellSettings = null;
        legendOptions = result?.legendOptions || [];
        void loadTags({
          preserveDom: tagsLoaded &&
            tagScopeKey === `${trendType()}:${activeSubSysId}`,
        });
        const defaults = result?.defaultFieldIds || legendOptions
          .filter(option => option.defaultShow)
          .map(option => option.field);
        const available = new Set(legendOptions.map(option => option.field));
        defaultFields = available.size
          ? defaults.filter(field => available.has(field))
          : [...defaults];
        if (selectedFields === null) {
          selectedFields = [...defaultFields];
        }
        if (available.size) {
          selectedFields = selectedFields.filter(field => available.has(field));
        }
        currentTimes = result?.times || [];
        const selectedFieldSet = new Set(selectedFields || []);
        currentSeries = (result?.series || []).filter(series =>
          selectedFieldSet.has(series.field)
        );
      }
      updateMetricsLabel();
      updatePeriodLabel();
      await waitForAtMost(
        auxiliaryRequest,
        background ? 320 : AUXILIARY_SETTLE_TIMEOUT,
      );
      if (destroyed || token !== requestToken) return;
      initialSkeleton?.settle();
      renderChart({animate: !background});
      exportButton.disabled = !currentTimes.length;
    } catch (error) {
      if (destroyed || token !== requestToken) return;
      initialSkeleton?.settle(true);
      currentTimes = [];
      currentSeries = [];
      currentFaults = [];
      currentReplacements = [];
      currentCellData = null;
      currentCellBalanceData = null;
      releaseReadoutCloseSurface();
      releaseReadoutSurface();
      plot.replaceChildren(statePanel);
      showState(
        "Trend data unavailable",
        error?.message || "The data service could not be reached.",
        {action: "retry", kind: "error"},
      );
      renderAuxiliaryLayers();
      renderCellBalance();
      renderRealtimeCellPanel();
      renderSplitCharts();
      renderAxis();
      exportButton.disabled = true;
    } finally {
      if (token === requestToken) {
        section.removeAttribute("aria-busy");
        plot.classList.remove("is-loading");
        syncPolling();
      }
    }
  }

  function resetToDefaultView() {
    pinnedIndex = null;
    hideReadout();
    baseRange = initialRange(now, timezone);
    zoomRange = null;
    zoomWindowState = {start: 0, end: 1};
    activeTagId = "";
    fieldsBeforeTag = undefined;
    if (isCellMode()) {
      cellClusterId = "";
      cellSettings = defaultCellSettings();
      currentCellBalanceData = null;
      selectedFields = [];
    } else {
      selectedFields = defaultFields.length ? [...defaultFields] : null;
    }
    renderTags();
    updateMetricsLabel();
    updatePeriodLabel();
    void reload({initial: false});
  }

  function metricPanel(anchor, {groupId = null, label = "Trend metrics"} = {}) {
    if (!legendOptions.length) {
      toast?.("Trend metrics are still loading");
      return null;
    }
    const flatMetrics = FLAT_TREND_DEVICES.has(deviceType);
    const panel = text("div", "popover popover--menu plant-trend-menu");
    panel.classList.toggle("is-flat", flatMetrics);
    panel.classList.toggle("is-battery-flat", deviceType === "bms");
    const body = text("div", "plant-trend-menu-body");
    const viewport = text("div", "plant-trend-menu-viewport");
    const content = text("div", "plant-trend-menu-content");
    content.classList.toggle("is-flat", flatMetrics);
    content.classList.toggle("is-battery-flat", deviceType === "bms");
    content.classList.toggle("is-grouped", Boolean(groupId));
    const metrics = legendOptions
      .filter(option => trendLegendVisible(option, activeTrendCondition()))
      .map(option => metricForLegendOption(option))
      .filter(metric => !groupId || metric.group === groupId);
    const metricGroups = flatMetrics ? [] : groupMetrics(metrics);
    content.style.setProperty(
      "--plant-trend-columns",
      String(flatMetrics ? 1 : metricColumnsFor(metricGroups.length, Boolean(groupId))),
    );
    const rowByField = new Map();
    const updateRow = (row, field) => {
      const selected = selectedFields?.includes(field) || false;
      row.setAttribute("aria-checked", String(selected));
      row.classList.toggle("is-selected", selected);
    };
    const syncRows = () => {
      for (const [field, rows] of rowByField) {
        for (const row of rows) updateRow(row, field);
      }
      updateMetricsLabel();
    };
    const makeMetricRow = (metric, {compact = false} = {}) => {
      const row = text(
        "button",
        `plant-trend-metric-row${compact ? " is-compact" : ""}`,
      );
      row.type = "button";
      row.dataset.field = metric.field;
      row.setAttribute("role", "menuitemcheckbox");
      row.setAttribute(
        "aria-label",
        `${metric.label}${metric.unit ? `, ${metric.unit}` : ""}`,
      );
      row.title = `${metric.label}${metric.unit ? ` (${metric.unit})` : ""}`;
      row.append(
        text(
          "span",
          "plant-trend-metric-label",
          metric.menuLabel,
          "Footnote/Medium",
        ),
      );
      updateRow(row, metric.field);
      row.addEventListener("click", () => {
        const next = new Set(selectedFields || []);
        if (next.has(metric.field)) next.delete(metric.field);
        else next.add(metric.field);
        activeTagId = "";
        renderTags();
        selectedFields = [...next];
        syncRows();
        scheduleReload(180);
      });
      if (!rowByField.has(metric.field)) rowByField.set(metric.field, []);
      rowByField.get(metric.field).push(row);
      return row;
    };
    if (flatMetrics) {
      const flatList = text("div", "plant-trend-flat-list");
      const flatRows = deviceType === "bms"
        ? batteryMetricRows(metrics)
        : metrics.map(metric => ({kind: "single", items: [metric]}));
      for (const row of flatRows) {
        const rowHost = text(
          "div",
          `plant-trend-flat-row is-${row.kind}`,
        );
        rowHost.dataset.rowKind = row.kind;
        rowHost.append(...row.items.map(metric => makeMetricRow(metric)));
        flatList.append(rowHost);
      }
      content.append(flatList);
    } else {
      for (const group of metricGroups) {
        const card = text("section", "plant-trend-group");
        card.dataset.group = group.id;
        card.style.setProperty(
          "--plant-trend-group-label-width",
          `${group.labelWidth || 64}px`,
        );
        const groupHead = text("div", "plant-trend-group-head");
        const splitAction = actionButton(
          "plant-trend-group-split",
          `Open ${group.title} as a separate chart`,
        );
        splitAction.append(
          createMaskedIcon(
            assetURL("plants/trend/split-chart.svg"),
            "plant-trend-group-split-icon",
          ),
        );
        if (!groupId) {
          splitAction.addEventListener("click", () => {
            openSplitChart(group.id);
            close?.(true);
          });
        } else {
          splitAction.hidden = true;
        }
        groupHead.append(
          createMaskedIcon(assetURL(group.icon), "plant-trend-group-icon"),
          text(
            "h3",
            "plant-trend-group-title",
            metricGroupTitle(group.id, group.title),
            "Footnote/Emphasized",
          ),
          splitAction,
        );
        const groupBody = text("div", "plant-trend-group-body");
        for (const entry of group.entries) {
          if (!entry.cluster) {
            groupBody.append(makeMetricRow(entry.items[0]));
            continue;
          }
          const cluster = text("div", "plant-trend-metric-cluster");
          cluster.dataset.subgroup = entry.cluster;
          if (entry.label) {
            cluster.append(
              text(
                "span",
                "plant-trend-metric-cluster-label",
                entry.label,
                "Caption2/Emphasized",
              ),
            );
          }
          for (const metric of entry.items) {
            cluster.append(makeMetricRow(metric, {compact: true}));
          }
          groupBody.append(cluster);
        }
        card.append(groupHead, groupBody);
        content.append(card);
      }
    }
    const actionsRow = text("div", "plant-trend-menu-actions");
    const groupFields = new Set(metrics.map(metric => metric.field));
    const clearAction = createStandardButton({
      label: "Clear",
      variant: "neutral",
      className: "plant-trend-menu-action",
    });
    clearAction.addEventListener("click", () => {
      activeTagId = "";
      renderTags();
      selectedFields = (selectedFields || []).filter(field => !groupFields.has(field));
      syncRows();
      scheduleReload(180);
    });
    const allAction = createStandardButton({
      label: "Select all",
      variant: "neutral",
      className: "plant-trend-menu-action",
    });
    allAction.addEventListener("click", () => {
      activeTagId = "";
      renderTags();
      selectedFields = [
        ...new Set([...(selectedFields || []), ...rowByField.keys()]),
      ];
      syncRows();
      scheduleReload(180);
    });
    actionsRow.append(clearAction, allAction);
    const actionSurfaces = [clearAction, allAction];
    if (glass) {
      for (const host of actionSurfaces) glass.addSurface({host, radius: 18});
    }
    viewport.append(content);
    body.append(viewport);
    mountMenu(panel, {
      label,
      children: [body, actionsRow],
    });
    metricsScroll?.destroy();
    metricsScroll = createScrollFeedback({
      host: body,
      viewport,
      content,
      visibility: "hover",
      elastic: true,
    });
    panel._onClose = () => {
      if (glass) {
        for (const host of actionSurfaces.splice(0)) glass.removeSurface(host);
      }
      metricsScroll?.destroy();
      metricsScroll = null;
    };
    registerPanel(panel, anchor, {
      label,
      radius: 30,
      width: flatMetrics
        ? Math.min(340, Math.max(280, innerWidth - 48))
        : groupId
        ? Math.min(500, Math.max(320, innerWidth - 48))
        : Math.min(1150, Math.max(388, innerWidth - 120)),
      align: "start",
      offsetX: -30,
    });
    requestAnimationFrame(() => metricsScroll?.sync());
    return panel;
  }

  function cellPanel(anchor) {
    const condition = activeTrendCondition();
    if (!condition || !cellSettings) {
      toast?.("Cell chart is still loading");
      return null;
    }
    const panel = text("div", "popover popover--menu plant-trend-menu plant-trend-cell-menu");
    const body = text("div", "plant-trend-cell-menu-body");
    const categories = new Set(cellSettings.categories || []);
    const selectedBatteries = new Set(cellSettings.bmuSns || []);
    const categoryRows = new Map();
    const applyCategories = () => {
      cellSettings = {
        ...cellSettings,
        categories: [...categories],
      };
      if (categories.has("balance-status") && !currentCellBalanceData) {
        void reload({initial: false});
        return;
      }
      currentSeries = cellSeriesFromData(currentCellData);
      updateMetricsLabel();
      renderChart();
    };
    const categoryTitle = text(
      "h3",
      "plant-trend-cell-menu-title",
      "Data",
      "Footnote/Emphasized",
    );
    const categoryList = text("div", "plant-trend-flat-list plant-trend-cell-category-list");
    for (const option of CELL_CATEGORY_OPTIONS) {
      const row = text(
        "button",
        "plant-trend-metric-row plant-trend-cell-category-row",
      );
      row.type = "button";
      row.dataset.category = option.id;
      row.setAttribute("role", "menuitemcheckbox");
      row.setAttribute("aria-checked", String(categories.has(option.id)));
      row.classList.toggle("is-selected", categories.has(option.id));
      row.append(text(
        "span",
        "plant-trend-metric-label",
        `${option.label}${option.unit ? ` [${option.unit}]` : ""}`,
        "Footnote/Medium",
      ));
      categoryRows.set(option.id, row);
      row.addEventListener("click", () => {
        if (categories.has(option.id)) categories.delete(option.id);
        else categories.add(option.id);
        row.setAttribute("aria-checked", String(categories.has(option.id)));
        row.classList.toggle("is-selected", categories.has(option.id));
        applyCategories();
      });
      categoryList.append(row);
    }

    const clusters = condition.clusters || [];
    const clusterSection = clusters.length > 1
      ? text("div", "plant-trend-cell-menu-section")
      : null;
    if (clusterSection) {
      clusterSection.append(text(
        "h3",
        "plant-trend-cell-menu-title",
        "Cluster",
        "Footnote/Emphasized",
      ));
      const clusterList = text("div", "plant-trend-cell-cluster-list");
      for (const cluster of clusters) {
        const button = text(
          "button",
          "plant-trend-cell-cluster-option",
          cluster.name,
          "Footnote/Medium",
        );
        button.type = "button";
        button.classList.toggle("is-selected", cluster.id === cellClusterId);
        button.setAttribute("aria-pressed", String(cluster.id === cellClusterId));
        button.addEventListener("click", () => {
          cellClusterId = cluster.id;
          cellSettings = defaultCellSettings(condition);
          currentCellBalanceData = null;
          close?.(true);
          void reload({initial: false});
        });
        clusterList.append(button);
      }
      clusterSection.append(clusterList);
    }

    const cluster = clusters.find(item => item.id === cellClusterId) || clusters[0];
    const modules = cluster?.batterys || [];
    const moduleSection = text("div", "plant-trend-cell-menu-section");
    moduleSection.append(text(
      "h3",
      "plant-trend-cell-menu-title",
      `Modules · max 3`,
      "Footnote/Emphasized",
    ));
    const moduleList = text("div", "plant-trend-cell-module-list");
    const moduleButtons = new Map();
    const syncModuleButtons = () => {
      for (const [bmuSn, button] of moduleButtons) {
        const selected = selectedBatteries.has(bmuSn);
        button.classList.toggle("is-selected", selected);
        button.setAttribute("aria-checked", String(selected));
      }
    };
    for (const battery of modules) {
      const button = text(
        "button",
        "plant-trend-metric-row plant-trend-cell-module-option",
      );
      button.type = "button";
      button.dataset.bmuSn = battery.bmuSn;
      button.setAttribute("role", "menuitemcheckbox");
      button.setAttribute(
        "aria-checked",
        String(selectedBatteries.has(battery.bmuSn)),
      );
      button.append(text(
        "span",
        "plant-trend-metric-label",
        battery.name,
        "Footnote/Medium",
      ));
      button.classList.toggle("is-selected", selectedBatteries.has(battery.bmuSn));
      button.addEventListener("click", () => {
        if (selectedBatteries.has(battery.bmuSn)) {
          selectedBatteries.delete(battery.bmuSn);
        } else {
          selectedBatteries.add(battery.bmuSn);
          while (selectedBatteries.size > 3) {
            selectedBatteries.delete([...selectedBatteries][0]);
          }
        }
        cellSettings = {
          ...cellSettings,
          bmuSns: [...selectedBatteries],
        };
        syncModuleButtons();
        void reload({initial: false});
      });
      moduleButtons.set(battery.bmuSn, button);
      moduleList.append(button);
    }
    syncModuleButtons();
    moduleSection.append(moduleList);

    if (clusterSection) body.append(clusterSection);
    body.append(
      categoryTitle,
      categoryList,
      moduleSection,
    );
    mountMenu(panel, {
      label: "Cell chart data",
      children: [body],
    });
    registerPanel(panel, anchor, {
      label: "Cell chart data",
      radius: 30,
      width: Math.min(380, Math.max(300, innerWidth - 48)),
      align: "start",
      offsetX: -30,
    });
    return panel;
  }

  function splitChartButton(className, label, icon) {
    const button = actionButton(className, label);
    button.append(
      createMaskedIcon(
        assetURL(icon),
        "plant-trend-split-action-icon",
      ),
    );
    return button;
  }

  function openSplitChart(groupId) {
    if (!fullscreen) setFullscreen(true);
    if (!splitGroups.includes(groupId)) splitGroups = [...splitGroups, groupId];
    renderSplitCharts();
    requestAnimationFrame(() => {
      const card = splitHost.querySelector(`[data-group="${groupId}"]`);
      card?.scrollIntoView({block: "nearest", behavior: reducedMotion() ? "auto" : "smooth"});
      card?.querySelector(".plant-trend-split-title")?.focus?.({preventScroll:true});
    });
  }

  function renderSplitCharts() {
    for (const host of splitReadoutSurfaces.splice(0)) glass?.removeSurface(host);
    splitHost.replaceChildren();
    splitHost.dataset.count = String(splitGroups.length);
    splitHost.style.setProperty(
      "--plant-split-columns",
      splitGroups.length <= 1 ? "1" : "2",
    );
    splitHost.hidden = splitGroups.length === 0;
    section.classList.toggle("has-split-charts", splitGroups.length > 0);
    section.closest(".plant-overview-canvas")
      ?.classList.toggle("has-trend-split", splitGroups.length > 0);
    if (!splitGroups.length) return;
    for (const groupId of splitGroups) {
      const meta = GROUP_META[groupId] || GROUP_META.status;
      const fields = (selectedFields || []).filter(field =>
        metricForField(field).group === groupId
      );
      const card = text("article", "plant-trend-split-card");
      card.dataset.group = groupId;
      card.draggable = true;
      card.classList.toggle("is-big", Boolean(splitBigState.get(groupId)));
      const head = text("header", "plant-trend-split-head");
      const drag = text("button", "plant-trend-split-drag", "", "Caption2/Regular");
      drag.type = "button";
      drag.setAttribute("aria-label", `Reorder ${meta.title} chart`);
      drag.append(
        createMaskedIcon(
          assetURL("plants/trend/drag.svg"),
          "plant-trend-split-action-icon",
        ),
      );
      const title = text("button", "plant-trend-split-title");
      title.type = "button";
      title.setAttribute("aria-haspopup", "dialog");
      title.setAttribute("aria-label", `${meta.title} chart metrics`);
      title.append(
        text("span", "plant-trend-split-title-label", meta.title, "Footnote/Emphasized"),
        createMaskedIcon(
          assetURL("disclosure.svg"),
          "plant-trend-split-title-icon",
        ),
      );
      title.addEventListener("click", () => {
        toggle(title, () => metricPanel(title, {
          groupId,
          label: `${meta.title} metrics`,
        }));
      });
      const controls = text("div", "plant-trend-split-controls");
      const big = splitChartButton(
        "plant-trend-split-action is-size",
        `${splitBigState.get(groupId) ? "Restore" : "Enlarge"} ${meta.title} chart`,
        splitBigState.get(groupId)
          ? "plants/trend/collapse.svg"
          : "plants/trend/expand.svg",
      );
      big.addEventListener("click", () => {
        splitBigState.set(groupId, !splitBigState.get(groupId));
        renderSplitCharts();
      });
      const remove = splitChartButton(
        "plant-trend-split-action is-remove",
        `Close ${meta.title} chart`,
        "plants/trend/remove.svg",
      );
      remove.addEventListener("click", () => {
        splitGroups = splitGroups.filter(id => id !== groupId);
        splitBigState.delete(groupId);
        renderSplitCharts();
      });
      controls.append(big, remove);
      head.append(drag, title, controls);
      const body = text("div", "plant-trend-split-body");
      let splitReadout = null;
      const series = currentSeries.filter(item =>
        fields.includes(item.field)
      );
      if (!currentTimes.length || !series.length) {
        body.append(text(
          "p",
          "plant-trend-split-empty",
          "Choose data in this group to draw the chart.",
          "Caption1/Regular",
        ));
      } else {
        const svg = svgNode("svg", {
          class: "plant-trend-split-svg",
          viewBox: `0 0 ${PLOT_WIDTH} ${PLOT_HEIGHT + 2}`,
          preserveAspectRatio: "none",
          role: "img",
          "aria-label": `${meta.title} trend chart`,
        });
        const grid = svgNode("path", {
          class: "plant-overview-chart-grid",
          d: [0, 1, 2, 3, 4]
            .map(index => {
              const y = (index / 4) * PLOT_HEIGHT;
              return `M0 ${y.toFixed(2)}H${PLOT_WIDTH}`;
            })
            .join(""),
        });
        svg.append(grid);
        for (const item of series) {
          const metric = metricForSeries(item);
          const scale = item._scale || scaleForValues(item.values);
          const sampled = pathForSeries(
            {...item, _scale:scale},
            displayPointLimit(),
          );
          const path = svgNode("path", {
            class: "plant-overview-chart-line is-data",
            d: sampled.path,
            "data-series": item.field,
            "data-source-point-count": String(sampled.sourcePointCount),
            "data-rendered-point-count": String(sampled.renderedPointCount),
            "data-scale-group": scale.group,
            "data-scale-layered": String(Boolean(scale.layered)),
            style: `--trend-series-color:${metric.color}`,
          });
          path.setAttribute("vector-effect", "non-scaling-stroke");
          svg.append(path);
        }
        const crosshair = svgNode("line", {
          class: "plant-trend-split-crosshair",
          x1: 0,
          x2: 0,
          y1: 0,
          y2: PLOT_HEIGHT,
        });
        crosshair.setAttribute("hidden", "");
        const dots = svgNode("g", {class: "plant-trend-split-dots"});
        svg.append(crosshair, dots);
        splitReadout = text(
          "div",
          "plant-trend-split-readout wd-glass--surface wd-glass-popup wd-glass--static",
        );
        splitReadout.hidden = true;
        splitReadout.append(text("div", "plant-trend-split-readout-body"));
        body.tabIndex = 0;
        body.setAttribute("role", "group");
        body.setAttribute("aria-label", `${meta.title} trend chart. Use arrow keys to inspect values.`);
        body.append(svg, splitReadout);
      }
      if (groupId === "status" && fields.includes("errorFault")) {
        const {query, placed, laneCount} = faultPlacements();
        if (placed.length) {
          const {trackHeight, laneTop, barHeight} = faultLaneGeometry(laneCount);
          const duration = Math.max(1, query.endTime - query.startTime);
          const faultLayer = text("div", "plant-trend-split-faults");
          faultLayer.style.height = `${trackHeight}px`;
          for (const fault of placed) {
            const start = clamp((fault._startTime - query.startTime) / duration, 0, 1);
            const end = clamp(
              (fault._endTime - query.startTime) / duration,
              start,
              1,
            );
            const marker = text(
              "span",
              `plant-overview-trend-fault-event is-static${fault.type === 3 ? " is-fault" : " is-warning"}`,
            );
            marker.style.left = `${start * 100}%`;
            marker.style.width = `${Math.max(.7, (end - start) * 100)}%`;
            marker.style.setProperty("--fault-lane-top", `${laneTop(fault._lane)}px`);
            marker.style.setProperty("--fault-bar-height", `${barHeight}px`);
            marker.style.borderRadius = `${Math.min(7, barHeight / 2)}px`;
            marker.dataset.lane = String(fault._lane);
            faultLayer.append(marker);
          }
          body.append(faultLayer);
        }
      }
      card.append(head, body);
      card.addEventListener("dragstart", event => {
        event.dataTransfer?.setData("text/plain", groupId);
        if (event.dataTransfer) event.dataTransfer.effectAllowed = "move";
        card.classList.add("is-dragging");
      });
      card.addEventListener("dragend", () => {
        card.classList.remove("is-dragging");
      });
      card.addEventListener("dragover", event => {
        if (!event.dataTransfer?.types.includes("text/plain")) return;
        event.preventDefault();
        event.dataTransfer.dropEffect = "move";
      });
      card.addEventListener("drop", event => {
        event.preventDefault();
        const sourceId = event.dataTransfer?.getData("text/plain");
        if (!sourceId || sourceId === groupId) return;
        const next = splitGroups.filter(id => id !== sourceId);
        const targetIndex = next.indexOf(groupId);
        next.splice(Math.max(0, targetIndex), 0, sourceId);
        splitGroups = next;
        renderSplitCharts();
      });
      drag.addEventListener("keydown", event => {
        if (!event.altKey || !["ArrowLeft", "ArrowRight"].includes(event.key)) return;
        event.preventDefault();
        const index = splitGroups.indexOf(groupId);
        const nextIndex = clamp(
          index + (event.key === "ArrowLeft" ? -1 : 1),
          0,
          splitGroups.length - 1,
        );
        if (nextIndex === index) return;
        const next = [...splitGroups];
        next.splice(index, 1);
        next.splice(nextIndex, 0, groupId);
        splitGroups = next;
        renderSplitCharts();
        requestAnimationFrame(() => {
          splitHost.querySelector(`[data-group="${groupId}"] .plant-trend-split-drag`)
            ?.focus({preventScroll:true});
        });
      });
      splitHost.append(card);
      ensureSplitReadoutSurface(splitReadout);
    }
  }

  function openPeriodPicker() {
    const wallNow = wallDate(now.getTime(), timezone);
    createDatePicker({
      trigger: periodButton,
      glass,
      registerPanel,
      close,
      range: baseRange,
      presets: TREND_PRESETS,
      commitPreset: true,
      maxDate: new Date(wallNow.getTime()),
      resolvePreset: label => buildTrendPreset(label, wallNow),
      now: {
        year: wallNow.getFullYear(),
        month: wallNow.getMonth(),
        day: wallNow.getDate(),
        hour: wallNow.getHours(),
        minute: wallNow.getMinutes(),
      },
      onApply(range) {
        baseRange = cloneRange(range);
        zoomRange = null;
        zoomWindowState = {start: 0, end: 1};
        pinnedIndex = null;
        hideReadout();
        updatePeriodLabel();
        void reload({initial: false});
      },
    });
  }

  function downloadBlob(data, filename) {
    if (!(data instanceof Blob)) {
      throw new Error("The export service did not return a file.");
    }
    const url = URL.createObjectURL(data);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = filename || "energy-trend.xlsx";
    anchor.rel = "noopener";
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function csvForCurrentData() {
    const fields = currentSeries.map(series => series.field);
    const labels = fields.map(field => metricForField(field).label);
    const units = fields.map(field => metricForField(field).unit);
    const escape = value => `"${String(value ?? "").replaceAll('"', '""')}"`;
    const lines = [
      ["Time", ...labels.map((label, index) =>
        units[index] ? `${label} (${units[index]})` : label
      )].map(escape).join(","),
    ];
    currentTimes.forEach((timestamp, index) => {
      lines.push([
        formatTimestamp(timestamp, timezone),
        ...currentSeries.map(series => finite(series.values[index]) ?? ""),
      ].map(escape).join(","));
    });
    return new Blob(["\ufeff", lines.join("\r\n")], {
      type: "text/csv;charset=utf-8",
    });
  }

  async function exportTrend() {
    if (exportButton.getAttribute("aria-busy") === "true") return;
    if (!currentTimes.length) {
      toast?.("There is no trend data to export");
      return;
    }
    const query = currentQueryRange();
    const type = trendType();
    const fieldList = (selectedFields || [])
      .filter(field => field !== "errorFault");
    exportButton.setAttribute("aria-busy", "true");
    exportButton.disabled = true;
    try {
      if (live && gateway?.download) {
        const payload = isCellMode()
          ? {
            downloadType: "BATTERY_MODULE",
            startTime: query.startTime,
            endTime: query.endTime,
            bmuSns: [...(cellSettings?.bmuSns || [])],
          }
          : type === 1
          ? {
            downloadType: "WATTMATE",
            startTime: query.startTime,
            endTime: query.endTime,
            subSysId: activeSubSysId,
          }
          : type === 0
            ? {
              downloadType: "BATTERY",
              startTime: query.startTime,
              endTime: query.endTime,
              subSysId: activeSubSysId,
              ...(activeSystemClusterId ? {bcuSn: activeSystemClusterId} : {}),
            }
            : {
              downloadType: "INVERTER",
              startTime: query.startTime,
              endTime: query.endTime,
              subSysId: activeSubSysId,
              fieldList,
            };
        const response = await gateway.download(payload);
        downloadBlob(
          response?.data,
          response?.filename || `energy-trend-${type}.xlsx`,
        );
        toast?.("Energy trend data exported");
      } else {
        downloadBlob(csvForCurrentData(), "energy-trend-preview.csv");
        toast?.("Preview trend data exported");
      }
    } catch (error) {
      toast?.(error?.message || "Energy trend data could not be exported");
    } finally {
      if (exportButton.isConnected) {
        exportButton.removeAttribute("aria-busy");
        exportButton.disabled = currentTimes.length === 0;
      }
    }
  }

  function replaceActionIcon(host, file) {
    const nextIcon = createMaskedIcon(
      assetURL(file),
      "plant-overview-trend-action-icon",
    );
    const currentIcon = host.querySelector(".plant-overview-trend-action-icon");
    if (currentIcon) currentIcon.replaceWith(nextIcon);
    else host.append(nextIcon);
  }

  function startFullscreenEnterMotion() {
    if (reducedMotion() || typeof section.animate !== "function") return null;
    window.clearTimeout(fullscreenMotionTimer);
    fullscreenMotionTimer = 0;
    fullscreenAnimation?.cancel();
    const duration = Math.min(
      240,
      Math.max(160, motionDuration("--wd-motion-panel-exit")),
    );
    const animation = section.animate(
      [
        {filter:"blur(7px)", transform:"scale(.992)"},
        {filter:"blur(0px)", transform:"scale(1)"},
      ],
      {
        duration,
        easing: motionEasing("--wd-ease-panel"),
        fill: "both",
      },
    );
    fullscreenAnimation = animation;
    section.dataset.fullscreenMotion = "enter";
    return animation;
  }

  function createFullscreenPlaceholder() {
    const placeholder = document.createElement("div");
    const sectionStyle = getComputedStyle(section);
    placeholder.className = "plant-overview-trend-fullscreen-placeholder";
    placeholder.setAttribute("aria-hidden", "true");
    placeholder.style.gridColumn = sectionStyle.gridColumn;
    placeholder.style.gridRow = sectionStyle.gridRow;
    return placeholder;
  }

  function startFullscreenExitMotion() {
    if (
      reducedMotion() ||
      typeof section.animate !== "function"
    ) return null;
    const snapshot = section.cloneNode(true);
    snapshot.classList.add("is-fullscreen-exit-snapshot");
    snapshot.removeAttribute("tabindex");
    snapshot.querySelectorAll("[id]").forEach(node => node.removeAttribute("id"));
    snapshot.setAttribute("aria-hidden", "true");
    snapshot.inert = true;
    document.body.append(snapshot);
    const duration = Math.min(
      160,
      Math.max(120, motionDuration("--wd-motion-panel-exit") * .65),
    );
    const animation = snapshot.animate(
      [
        {opacity:1, offset:0},
        {opacity:1, offset:.12},
        {opacity:0, offset:1},
      ],
      {
        duration,
        easing: "linear",
        fill: "both",
      },
    );
    window.clearTimeout(fullscreenMotionTimer);
    fullscreenMotionTimer = window.setTimeout(() => {
      if (fullscreenAnimation !== animation) return;
      fullscreenExitSnapshot?.remove();
      fullscreenExitSnapshot = null;
      fullscreenAnimation = null;
      fullscreenTransitioning = false;
      delete section.dataset.fullscreenMotion;
      animation.cancel();
      const restore = fullscreenPreviousFocus;
      fullscreenPreviousFocus = null;
      if (restore instanceof HTMLElement && restore.isConnected) {
        restore.focus({preventScroll:true});
      }
    }, duration + 96);
    fullscreenExitSnapshot = snapshot;
    fullscreenAnimation = animation;
    section.dataset.fullscreenMotion = "exit";
    return animation;
  }

  function finishFullscreenMotion(animation) {
    if (fullscreenAnimation !== animation) return;
    window.clearTimeout(fullscreenMotionTimer);
    fullscreenMotionTimer = 0;
    fullscreenAnimation = null;
    fullscreenExitSnapshot?.remove();
    fullscreenExitSnapshot = null;
    fullscreenTransitioning = false;
    delete section.dataset.fullscreenMotion;
    animation?.cancel();
  }

  function setFullscreen(next) {
    const shouldOpen = Boolean(next);
    if (fullscreenTransitioning || shouldOpen === fullscreen) return;
    if (shouldOpen) {
      fullscreenPreviousFocus = document.activeElement;
      fullscreenPlaceholder = createFullscreenPlaceholder();
      section.before(fullscreenPlaceholder);
      document.body.append(section);
      document.body.classList.add("trend-fullscreen-open");
      fullscreen = true;
      section.classList.add("is-fullscreen");
      section.dataset.fullscreen = "true";
      section.tabIndex = -1;
      fullscreenButton.setAttribute(
        "aria-label",
        "Close Energy trend fullscreen",
      );
      replaceActionIcon(
        fullscreenButton,
        "plants/trend/scaleback.svg",
      );
      section.focus({preventScroll:true});
      const animation = startFullscreenEnterMotion();
      if (animation) {
        void animation.finished.then(
          () => finishFullscreenMotion(animation),
          () => finishFullscreenMotion(animation),
        );
      }
      return;
    }
    fullscreen = false;
    fullscreenTransitioning = true;
    const animation = startFullscreenExitMotion();
    fullscreenButton.setAttribute(
      "aria-label",
      "Open Energy trend fullscreen",
    );
    replaceActionIcon(
      fullscreenButton,
      "plants/trend/fullscreen.svg",
    );
    const restoreLayout = () => {
      if (splitGroups.length || !splitHost.hidden) {
        splitGroups = [];
        splitBigState.clear();
        renderSplitCharts();
      }
      section.classList.remove("is-fullscreen");
      delete section.dataset.fullscreen;
      section.removeAttribute("tabindex");
      document.body.classList.remove("trend-fullscreen-open");
      if (fullscreenPlaceholder?.parentNode) {
        fullscreenPlaceholder.parentNode.insertBefore(section, fullscreenPlaceholder);
        fullscreenPlaceholder.remove();
      }
      fullscreenPlaceholder = null;
    };
    const restoreFocus = () => {
      const restore = fullscreenPreviousFocus;
      fullscreenPreviousFocus = null;
      if (restore instanceof HTMLElement && restore.isConnected) {
        restore.focus({preventScroll:true});
      }
    };
    restoreLayout();
    if (!animation) {
      fullscreenTransitioning = false;
      restoreFocus();
      return;
    }
    void animation.finished.then(
      () => {
        finishFullscreenMotion(animation);
        restoreFocus();
      },
      () => {
        finishFullscreenMotion(animation);
        restoreFocus();
      },
    );
  }

  exportButton.addEventListener("click", () => void exportTrend());
  fullscreenButton.addEventListener("click", () => setFullscreen(!fullscreen));
  addTagButton.addEventListener("click", () => openTagDialog());
  document.addEventListener("keydown", event => {
    if (event.key !== "Escape" || !fullscreen || event.defaultPrevented) return;
    const activePopover = [...document.querySelectorAll("#overlays .popover")]
      .some(panel =>
        !panel.hidden &&
        !panel.dataset.closing &&
        panel.getClientRects().length > 0
      );
    if (
      document.querySelector("body > .wd-modal-fullscreen:not([data-closing])") ||
      activePopover
    ) return;
    event.preventDefault();
    setFullscreen(false);
  }, {signal: interactionController.signal});
  document.addEventListener(
    "visibilitychange",
    () => syncPolling(),
    {signal: interactionController.signal},
  );

  previousButton.addEventListener("click", () => {
    baseRange = shiftRange(baseRange, -1);
    zoomRange = null;
    zoomWindowState = {start: 0, end: 1};
    activeTagId = "";
    renderTags();
    updatePeriodLabel();
    void reload({initial: false});
  });
  nextButton.addEventListener("click", () => {
    if (nextButton.disabled) return;
    baseRange = shiftRange(baseRange, 1);
    zoomRange = null;
    zoomWindowState = {start: 0, end: 1};
    activeTagId = "";
    renderTags();
    updatePeriodLabel();
    void reload({initial: false});
  });
  periodButton.addEventListener("click", openPeriodPicker);
  metricsButton.addEventListener("click", () => {
    toggle(metricsButton, () => isCellMode()
      ? cellPanel(metricsButton)
      : metricPanel(metricsButton));
  });
  resetButton.addEventListener("click", () => {
    zoomRange = null;
    zoomWindowState = {start: 0, end: 1};
    updatePeriodLabel();
    void reload({initial: false});
  });
  retryButton.addEventListener("click", () => {
    if (stateActionKind === "reset") {
      resetToDefaultView();
      return;
    }
    void reload({initial: section.dataset.trendState !== "ready"});
  });

  splitHost.addEventListener("pointermove", event => {
    const body = event.target.closest?.(".plant-trend-split-body");
    if (!body || !currentTimes.length || section.dataset.trendState !== "ready") return;
    if (pinnedIndex !== null) return;
    const rect = body.getBoundingClientRect();
    const progress = clamp((event.clientX - rect.left) / Math.max(1, rect.width), 0, 1);
    hovered = true;
    scheduleReadoutUpdate(
      Math.round(progress * (currentTimes.length - 1)),
      progress * 100,
    );
  });
  splitHost.addEventListener("pointerleave", () => {
    if (pinnedIndex !== null) return;
    hideReadout();
  });
  splitHost.addEventListener("focusin", event => {
    const body = event.target.closest?.(".plant-trend-split-body");
    if (!body || !currentTimes.length || selectedIndex !== null) return;
    updateReadout(0, 0);
  });
  splitHost.addEventListener("focusout", () => {
    requestAnimationFrame(() => {
      if (!splitHost.contains(document.activeElement)) hideReadout();
    });
  });
  splitHost.addEventListener("keydown", event => {
    const body = event.target.closest?.(".plant-trend-split-body");
    if (!body || !currentTimes.length) return;
    const current = selectedIndex ?? 0;
    const next = event.key === "ArrowLeft"
      ? current - 1
      : event.key === "ArrowRight"
        ? current + 1
        : event.key === "Home"
          ? 0
          : event.key === "End"
            ? currentTimes.length - 1
            : null;
    if (next === null) return;
    event.preventDefault();
    const index = clamp(next, 0, currentTimes.length - 1);
    const progress = currentTimes.length <= 1
      ? 0
      : index / (currentTimes.length - 1);
    updateReadout(index, progress * 100);
  });

  let drag = null;
  let dragFrame = 0;
  function chartX(event) {
    const rect = plot.getBoundingClientRect();
    return clamp((event.clientX - rect.left) / Math.max(1, rect.width), 0, 1);
  }
  cellBalancePlot.addEventListener("pointermove", event => {
    const times = currentCellBalanceData?.times || [];
    if (!times.length) return;
    const rect = cellBalancePlot.getBoundingClientRect();
    const ratio = rect.width ? clamp((event.clientX - rect.left) / rect.width, 0, 1) : 0;
    const segment = event.target.closest?.(
      ".plant-overview-cell-balance-segment",
    );
    scheduleCellBalanceReadout(
      Math.round(ratio * Math.max(0, times.length - 1)),
      event.clientX - rect.left,
      segment?.getBoundingClientRect().top ?? null,
    );
  }, {signal: interactionController.signal});
  cellBalanceReadout.addEventListener(
    "pointermove",
    event => event.stopPropagation(),
    {signal: interactionController.signal},
  );
  cellBalancePlot.addEventListener(
    "pointerleave",
    hideCellBalanceReadout,
    {signal: interactionController.signal},
  );

  plot.addEventListener("pointerenter", () => {
    hovered = true;
  });
  plot.addEventListener("pointermove", event => {
    if (!currentTimes.length || section.dataset.trendState !== "ready") return;
    if (event.target.closest?.(
      ".plant-overview-trend-fault-event, .plant-overview-trend-replacement",
    )) {
      dismissReadoutForEventTooltip();
      return;
    }
    const progress = chartX(event);
    if (drag) {
      drag.current = progress;
      cancelAnimationFrame(dragFrame);
      dragFrame = requestAnimationFrame(() => {
        const selection = plot.querySelector(".plant-overview-trend-selection");
        if (!selection) return;
        const left = Math.min(drag.start, drag.current) * 100;
        const width = Math.abs(drag.current - drag.start) * 100;
        selection.hidden = false;
        selection.style.left = `${left}%`;
        selection.style.width = `${width}%`;
      });
      return;
    }
    if (pinnedIndex !== null) return;
    hovered = true;
    scheduleReadoutUpdate(
      Math.round(progress * (currentTimes.length - 1)),
      progress * 100,
    );
  });
  plot.addEventListener("pointerleave", () => {
    if (drag || pinnedIndex !== null) return;
    hideReadout();
  });
  plot.addEventListener("pointerdown", event => {
    if (event.button !== 0 || !currentTimes.length) return;
    if (event.target.closest?.(".plant-overview-trend-readout")) return;
    pinnedIndex = null;
    drag = {start: chartX(event), current: chartX(event), pointerId: event.pointerId};
    plot.setPointerCapture?.(event.pointerId);
    hideReadout();
  });
  plot.addEventListener("pointerup", event => {
    if (!drag || event.pointerId !== drag.pointerId) return;
    const selection = plot.querySelector(".plant-overview-trend-selection");
    if (selection) selection.hidden = true;
    const start = Math.min(drag.start, drag.current);
    const end = Math.max(drag.start, drag.current);
    const clickProgress = drag.current;
    drag = null;
    plot.releasePointerCapture?.(event.pointerId);
    if (end - start < .025) {
      pinnedIndex = Math.round(clickProgress * (currentTimes.length - 1));
      updateReadout(
        pinnedIndex,
        clickProgress * 100
      );
      return;
    }
    const currentWidth = zoomWindowState.end - zoomWindowState.start;
    zoomWindowState = {
      start: zoomWindowState.start + currentWidth * start,
      end: zoomWindowState.start + currentWidth * end,
    };
    setZoomFromWindow({reload: false});
    scheduleReload(120);
  });
  plot.addEventListener("pointercancel", () => {
    drag = null;
    const selection = plot.querySelector(".plant-overview-trend-selection");
    if (selection) selection.hidden = true;
  });

  let zoomDrag = null;
  const minimumZoomSpan = .04;
  function zoomFraction(event) {
    const rect = zoomTrack.getBoundingClientRect();
    return clamp((event.clientX - rect.left) / Math.max(1, rect.width), 0, 1);
  }
  function normalizeZoomWindow(start, end) {
    let nextStart = clamp(start, 0, 1);
    let nextEnd = clamp(end, 0, 1);
    if (nextEnd - nextStart < minimumZoomSpan) {
      if (nextStart + minimumZoomSpan > 1) nextStart = 1 - minimumZoomSpan;
      else nextEnd = nextStart + minimumZoomSpan;
    }
    return {start: nextStart, end: nextEnd};
  }
  function nearestZoomHandle(fraction) {
    return Math.abs(fraction - zoomWindowState.start) <=
      Math.abs(fraction - zoomWindowState.end)
      ? zoomStart
      : zoomEnd;
  }
  function setZoomHandleFraction(handle, fraction) {
    const percent = clamp(fraction, 0, 1);
    const next = handle === zoomStart
      ? {start: clamp(percent, 0, zoomWindowState.end - minimumZoomSpan), end: zoomWindowState.end}
      : {start: zoomWindowState.start, end: clamp(percent, zoomWindowState.start + minimumZoomSpan, 1)};
    zoomWindowState = normalizeZoomWindow(next.start, next.end);
    updateZoomSlider();
    updateZoomTooltip(handle);
  }
  function beginZoomDrag(handle, event) {
    if (event.button !== 0) return;
    event.preventDefault();
    zoomDrag = {
      handle,
      pointerId: event.pointerId,
    };
    handle.focus({preventScroll:true});
    setZoomHandleFraction(handle, zoomFraction(event));
    zoomTrack.setPointerCapture?.(event.pointerId);
  }
  zoomTrack.addEventListener("pointerdown", event => {
    if (event.target.closest?.(".plant-overview-trend-zoom-handle")) return;
    beginZoomDrag(nearestZoomHandle(zoomFraction(event)), event);
  });
  zoomTrack.addEventListener("pointermove", event => {
    if (!zoomDrag || event.pointerId !== zoomDrag.pointerId) return;
    const fraction = zoomFraction(event);
    const nextPercent = zoomDrag.handle === zoomStart
      ? clamp(fraction, 0, zoomWindowState.end - minimumZoomSpan)
      : clamp(fraction, zoomWindowState.start + minimumZoomSpan, 1);
    setZoomHandleFraction(zoomDrag.handle, nextPercent);
  });
  zoomTrack.addEventListener("pointerup", event => {
    if (!zoomDrag || event.pointerId !== zoomDrag.pointerId) return;
    const handle = zoomDrag.handle;
    setZoomHandleFraction(handle, zoomFraction(event));
    zoomDrag = null;
    zoomTrack.releasePointerCapture?.(event.pointerId);
    setZoomFromWindow({reload: false});
    scheduleReload(80);
    if (!handle.matches(":hover")) hideZoomTooltip();
  });
  zoomTrack.addEventListener("pointercancel", event => {
    if (!zoomDrag || event.pointerId !== zoomDrag.pointerId) return;
    zoomDrag = null;
    zoomTrack.releasePointerCapture?.(event.pointerId);
    setZoomFromWindow({reload: false});
  });
  function moveZoomHandle(handle, direction, large = false) {
    const step = large ? .1 : .01;
    const current = zoomHandlePercent(handle);
    if (handle === zoomStart) {
      zoomWindowState = normalizeZoomWindow(
        current + direction * step,
        zoomWindowState.end,
      );
    } else {
      zoomWindowState = normalizeZoomWindow(
        zoomWindowState.start,
        current + direction * step,
      );
    }
    setZoomFromWindow({reload: false});
    updateZoomTooltip(handle);
    scheduleReload(120);
  }
  for (const handle of [zoomStart, zoomEnd]) {
    handle.addEventListener("pointerdown", event => beginZoomDrag(handle, event));
    handle.addEventListener("pointerenter", event => {
      if (event.pointerType !== "touch") updateZoomTooltip(handle);
    });
    handle.addEventListener("pointerleave", () => {
      if (!zoomDrag) hideZoomTooltip();
    });
    handle.addEventListener("focus", () => updateZoomTooltip(handle));
    handle.addEventListener("blur", () => requestAnimationFrame(() => {
      const focused = document.activeElement?.closest?.(".plant-overview-trend-zoom-handle");
      if (focused && zoomTrack.contains(focused)) updateZoomTooltip(focused);
      else hideZoomTooltip();
    }));
    handle.addEventListener("keydown", event => {
      if (![
        "ArrowLeft",
        "ArrowRight",
        "ArrowUp",
        "ArrowDown",
        "PageUp",
        "PageDown",
        "Home",
        "End",
      ].includes(event.key)) return;
      event.preventDefault();
      if (event.key === "Home" || event.key === "End") {
        if (handle === zoomStart) {
          zoomWindowState = normalizeZoomWindow(
            event.key === "Home" ? 0 : zoomWindowState.end - minimumZoomSpan,
            zoomWindowState.end,
          );
        } else {
          zoomWindowState = normalizeZoomWindow(
            zoomWindowState.start,
            event.key === "End" ? 1 : zoomWindowState.start + minimumZoomSpan,
          );
        }
        setZoomFromWindow({reload: false});
        updateZoomTooltip(handle);
        scheduleReload(120);
        return;
      }
      const direction = event.key === "ArrowLeft" || event.key === "ArrowDown" ||
        event.key === "PageDown"
        ? -1
        : 1;
      moveZoomHandle(handle, direction, event.shiftKey || event.key.startsWith("Page"));
    });
  }

  plot.tabIndex = 0;
  plot.setAttribute("role", "group");
  plot.setAttribute("aria-label", "Energy trend chart. Use arrow keys to inspect values.");
  plot.addEventListener("keydown", event => {
    if (!currentTimes.length) return;
    const current = selectedIndex ?? 0;
    const next = event.key === "ArrowLeft"
      ? current - 1
      : event.key === "ArrowRight"
        ? current + 1
        : event.key === "Home"
          ? 0
          : event.key === "End"
            ? currentTimes.length - 1
            : null;
    if (next === null) return;
    event.preventDefault();
    updateReadout(clamp(next, 0, currentTimes.length - 1));
  });
  plot.addEventListener("focus", () => {
    if (!currentTimes.length || selectedIndex !== null) return;
    updateReadout(0);
  });
  plot.addEventListener("blur", () => {
    if (!hovered) hideReadout();
  });
  document.addEventListener("pointerdown", event => {
    if (pinnedIndex === null) return;
    if (event.target.closest?.(".plant-overview-trend-readout, .plant-overview-trend-plot")) {
      return;
    }
    pinnedIndex = null;
    hideReadout();
  }, {signal: interactionController.signal});

  if (typeof ResizeObserver === "function") {
    axisResizeObserver = new ResizeObserver(() => {
      cancelAnimationFrame(axisRenderFrame);
      axisRenderFrame = requestAnimationFrame(() => {
        axisRenderFrame = 0;
        if (!destroyed) renderAxis();
      });
    });
    axisResizeObserver.observe(axis);
  }

  updatePeriodLabel();
  void reload({initial: true});

  return {
    element: section,
    controls: [
      {host: systemSelect.element, radius: 18},
      {host: previousButton, radius: 18},
      {host: periodButton, radius: 18},
      {host: nextButton, radius: 18},
      {host: metricsButton, radius: 18},
      {host: resetButton, radius: 18},
      {host: exportButton, radius: 18},
      {host: fullscreenButton, radius: 18},
      {host: addTagButton, radius: 14},
      {host: zoomStart, radius: 8},
      {host: zoomEnd, radius: 8},
      {host: zoomTooltip, radius: 12, interactive: false},
      {host: retryButton, radius: 18},
    ],
    async refresh() {
      await reload({initial: false});
    },
    destroy() {
      destroyed = true;
      requestToken += 1;
      auxiliaryToken += 1;
      tagRequestToken += 1;
      for (const host of tagSurfaces.splice(0)) glass?.removeSurface(host);
      for (const host of splitReadoutSurfaces.splice(0)) glass?.removeSurface(host);
      window.clearTimeout(scheduleReload.timer);
      window.clearTimeout(pollTimer);
      pollTimer = 0;
      cancelAnimationFrame(readoutUpdateFrame);
      readoutUpdateFrame = 0;
      pendingReadoutUpdate = null;
      cancelAnimationFrame(cellBalanceReadoutFrame);
      cellBalanceReadoutFrame = 0;
      pendingCellBalanceReadout = null;
      axisResizeObserver?.disconnect();
      axisResizeObserver = null;
      cancelAnimationFrame(axisRenderFrame);
      axisRenderFrame = 0;
      interactionController.abort();
      if (fullscreen) setFullscreen(false);
      fullscreenAnimation?.cancel();
      fullscreenAnimation = null;
      fullscreenExitSnapshot?.remove();
      fullscreenExitSnapshot = null;
      fullscreenTransitioning = false;
      window.clearTimeout(fullscreenMotionTimer);
      fullscreenMotionTimer = 0;
      delete section.dataset.fullscreenMotion;
      disposeHoverPanels();
      cancelAnimationFrame(dragFrame);
      releaseReadoutCloseSurface();
      releaseReadoutSurface();
      metricsScroll?.destroy();
      metricsScroll = null;
      window.clearTimeout(loadingHintTimer);
      loadingHintTimer = 0;
      systemSelect.destroy();
      systemSwitch?.destroy();
      systemSwitch = null;
      metricLabelMotion?.cancel();
      metricLabelMotion = null;
      initialSkeleton?.destroy();
      section.closest(".plant-overview-canvas")
        ?.classList.remove("has-trend-split");
    },
  };
}
