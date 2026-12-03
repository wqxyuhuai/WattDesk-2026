// Exact inverter legend metadata copied from the read-only online source:
// Source online/desk-v4/src/views/plant_v4/components/power-overview/
// defaultInverterLegends.ts
//
// Tuple fields are [subgroup, alias, color, unit, online name]. Keep the online
// colors and names stable so the local menu does not fall back to palette hashes.
const RAW_META = Object.freeze({
  pvTotalPower: ["", "", "#DC3023", "kW", "PV Total Power"],
  pv1Power: ["PV #1", "Power", "#FF2121", "kW", "PV1 Power"],
  pv1Voltage: ["PV #1", "Voltage", "#CB3A56", "V", "PV1 Voltage"],
  pv1Current: ["PV #1", "Current", "#B36D61", "A", "PV1 Current"],
  pv2Power: ["PV #2", "Power", "#FF4C00", "kW", "PV2 Power"],
  pv2Voltage: ["PV #2", "Voltage", "#F00056", "V", "PV2 Voltage"],
  pv2Current: ["PV #2", "Current", "#8C4356", "A", "PV2 Current"],
  pv3Power: ["PV #3", "Power", "#F35336", "kW", "PV3 Power"],
  pv3Voltage: ["PV #3", "Voltage", "#FF4777", "V", "PV3 Voltage"],
  pv3Current: ["PV #3", "Current", "#C32136", "A", "PV3 Current"],
  pv4Power: ["PV #4", "Power", "#F05654", "kW", "PV4 Power"],
  pv4Voltage: ["PV #4", "Voltage", "#DB5A6B", "V", "PV4 Voltage"],
  pv4Current: ["PV #4", "Current", "#9D2933", "A", "PV4 Current"],
  gensetTotalPower: ["", "", "#161823", "kW", "Genset Total Power"],
  dieselFrequency: ["", "", "#CF3897", "Hz", "Genset Frequency"],
  gensetL1Power: ["Genset L1", "Power", "#392F41", "kW", "Genset L1 Power"],
  gensetL1Voltage: ["Genset L1", "Voltage", "#725E82", "V", "Genset L1 Voltage"],
  gensetL1Current: ["Genset L1", "Current", "#75878A", "A", "Genset L1 Current"],
  gensetL2Power: ["Genset L2", "Power", "#574266", "kW", "Genset L2 Power"],
  gensetL2Voltage: ["Genset L2", "Voltage", "#6B6882", "V", "Genset L2 Voltage"],
  gensetL2Current: ["Genset L2", "Current", "#065279", "A", "Genset L2 Current"],
  gensetL3Power: ["Genset L3", "Power", "#815463", "kW", "Genset L3 Power"],
  gensetL3Voltage: ["Genset L3", "Voltage", "#425066", "V", "Genset L3 Voltage"],
  gensetL3Current: ["Genset L3", "Current", "#177CB0", "A", "Genset L3 Current"],
  gridActivePowerTotal: ["", "", "#4C00FB", "kW", "Meter_Grid_Total Power"],
  meterFrequency: ["", "", "#DF3478", "Hz", "Meter Frequency"],
  gridActivePowerA: ["Meter_GridL1", "Power", "#0082FF", "kW", "Meter_GridL1_Power"],
  gridVoltageA: ["Meter_GridL1", "Voltage", "#472D84", "V", "Meter_GridL1_Voltage"],
  gridCurrentA: ["Meter_GridL1", "Current", "#FF00BF", "A", "Meter_GridL1_Current"],
  gridActivePowerB: ["Meter_GridL2", "Power", "#3079BF", "kW", "Meter_GridL2_Power"],
  gridVoltageB: ["Meter_GridL2", "Voltage", "#7449D8", "V", "Meter_GridL2_Voltage"],
  gridCurrentB: ["Meter_GridL2", "Current", "#FF73DC", "A", "Meter_GridL2_Current"],
  gridActivePowerC: ["Meter_GridL3", "Power", "#0054A6", "kW", "Meter_GridL3_Power"],
  gridVoltageC: ["Meter_GridL3", "Voltage", "#AE91EF", "V", "Meter_GridL3_Voltage"],
  gridCurrentC: ["Meter_GridL3", "Current", "#A6007C", "A", "Meter_GridL3_Current"],
  backupActivePowerTotal: ["", "", "#0C8918", "kW", "Backup Load Total Power"],
  inverterFrequency: ["", "", "#FFDC00", "Hz", "Inverter Frequency"],
  backupActivePowerA: ["Backup Load L1", "Power", "#16A951", "kW", "Backup Load L1 Power"],
  backupVoltageA: ["Backup Load L1", "Voltage", "#BCE672", "V", "Backup Load L1 Voltage"],
  backupCurrentA: ["Backup Load L1", "Current", "#1BD1A5", "A", "Backup Load L1 Current"],
  backupActivePowerB: ["Backup Load L2", "Power", "#00BC12", "kW", "Backup Load L2 Power"],
  backupVoltageB: ["Backup Load L2", "Voltage", "#789262", "V", "Backup Load L2 Voltage"],
  backupCurrentB: ["Backup Load L2", "Current", "#3DE1AD", "A", "Backup Load L2 Current"],
  backupActivePowerC: ["Backup Load L3", "Power", "#00E500", "kW", "Backup Load L3 Power"],
  backupVoltageC: ["Backup Load L3", "Voltage", "#549688", "V", "Backup Load L3 Voltage"],
  backupCurrentC: ["Backup Load L3", "Current", "#7FECAD", "A", "Backup Load L3 Current"],
  acInternalTemperature: ["", "", "#FF803B", "℃", "Inverter Temperature"],
  errorFault: ["", "", "#FF3B30", "", "Fault & Warnings"],
  bat1PowerTotal: ["", "", "#51044B", "kW", "Battery Total Power"],
  bat2PowerTotal: ["", "", "#51044B", "kW", "Battery Total Power"],
  bmsBat1Soc: ["", "SOC", "#E29C45", "%", "Battery SOC"],
  bat1Voltage: ["", "Voltage", "#845A33", "V", "Battery Voltage"],
  bat1Current: ["", "Current", "#CA6924", "A", "Battery Current"],
  bmsBat1ChargeLimitCurrent: ["", "CCL", "#9C5333", "A", "Battery CCL"],
  bmsBat1DischargeLimitCurrent: ["", "DCL", "#A88462", "A", "Battery DCL"],
  bmsBat1MaxTemperatureCell: ["", "Max. Temp.", "#FFC773", "℃", "Battery Max. Temp."],
  bmsBat1MinTemperatureCell: ["", "Min. Temp.", "#EACD76", "℃", "Battery Min. Temp."],
  bmsBat1MaxVoltageCell: ["", "Max. Cell Voltage", "#D9B611", "V", "Battery Max. Cell Voltage"],
  bmsBat1MinVoltageCell: ["", "Min. Cell Voltage", "#FFA631", "V", "Battery Min. Cell Voltage"],
  bmsBat2Soc: ["", "SOC", "#8E24AA", "%", "Battery SOC"],
  bat2Voltage: ["", "Voltage", "#6A1B9A", "V", "Battery Voltage"],
  bat2Current: ["", "Current", "#7B1FA2", "A", "Battery Current"],
  bmsBat2ChargeLimitCurrent: ["", "CCL", "#E1BEE7", "A", "Battery CCL"],
  bmsBat2DischargeLimitCurrent: ["", "DCL", "#CBB5CE", "A", "Battery DCL"],
  bmsBat2MaxTemperatureCell: ["", "Max. Temp.", "#BA68C8", "℃", "Battery Max. Temp."],
  bmsBat2MinTemperatureCell: ["", "Min. Temp.", "#CE93D8", "℃", "Battery Min. Temp."],
  bmsBat2MaxVoltageCell: ["", "Max. Cell Voltage", "#9C27B0", "V", "Battery Max. Cell Voltage"],
  bmsBat2MinVoltageCell: ["", "Min. Cell Voltage", "#AB47BC", "V", "Battery Min. Cell Voltage"],
  bat1Power: ["", "Power", "#DD4E00", "kW", "Battery#1 Power"],
  bat2Power: ["", "Power", "#4A148C", "kW", "Battery#2 Power"],
  inverterActivePowerTotal: ["", "", "#004D40", "kW", "Inverter_Grid_Total Power"],
  inverterPowerFactorTotal: ["", "", "#97AAA9", "", "Power Factor"],
  gridFrequency: ["", "", "#FFBA18", "Hz", "Grid Frequency"],
  inverterActivePowerA: ["Inverter_GridL1", "Power", "#00695C", "kW", "Inverter_GridL1_Power"],
  inverterVoltageA: ["Inverter_GridL1", "Voltage", "#48C0A3", "V", "Inverter_GridL1_Voltage"],
  inverterCurrentA: ["Inverter_GridL1", "Current", "#00E079", "A", "Inverter_GridL1_Current"],
  inverterActivePowerB: ["Inverter_GridL2", "Power", "#549688", "kW", "Inverter_GridL2_Power"],
  inverterVoltageB: ["Inverter_GridL2", "Voltage", "#1BD1A5", "V", "Inverter_GridL2_Voltage"],
  inverterCurrentB: ["Inverter_GridL2", "Current", "#00E09E", "A", "Inverter_GridL2_Current"],
  inverterActivePowerC: ["Inverter_GridL3", "Power", "#26A69A", "kW", "Inverter_GridL3_Power"],
  inverterVoltageC: ["Inverter_GridL3", "Voltage", "#7BCFA6", "V", "Inverter_GridL3_Voltage"],
  inverterCurrentC: ["Inverter_GridL3", "Current", "#A8CABB", "A", "Inverter_GridL3_Current"],
  gridTiedInverterActivePowerTotal: ["", "", "#EA580C", "kW", "Grid-Tied Inverter_Total Power"],
  gridTiedInverterActivePowerA: ["", "L1 Power", "#F97316", "kW", "Grid-Tied Inverter L1 Power"],
  gridTiedInverterActivePowerB: ["", "L2 Power", "#F59E0B", "kW", "Grid-Tied Inverter L2 Power"],
  gridTiedInverterActivePowerC: ["", "L3 Power", "#FACC15", "kW", "Grid-Tied Inverter L3 Power"],
  onGridActivePowerTotal: ["", "", "#0E153A", "kW", "On-Grid Load Total Power"],
  onGridActivePowerA: ["", "L1 Power", "#3D5AF1", "kW", "On-Grid Load L1 Power"],
  onGridActivePowerB: ["", "L2 Power", "#22D1EE", "kW", "On-Grid Load L2 Power"],
  onGridActivePowerC: ["", "L3 Power", "#9DCED4", "kW", "On-Grid Load L3 Power"],
});

// Battery and heater legends are merged from the online hard-coded definitions
// before the API response is rendered. Keep the exact visible names, units and
// semantic hues; the chart layer applies its approved dark-mode luminance floor.
const FLAT_DEVICE_RAW_META = Object.freeze({
  soc: ["", "SOC", "#F804C2", "%", "SOC(%)"],
  chargeCurrentLimit: ["", "CCL", "#B904F8", "A", "CCL(A)"],
  dischargeCurrentLimit: ["", "DCL", "#8218ED", "A", "DCL(A)"],
  diffVoltage: ["", "Voltage Difference", "#0006A0", "mV", "Voltage Difference(mV)"],
  maxVoltage: ["", "Max. Cell", "#E16FC9", "V", "Max. Cell(V)(ID)"],
  minVoltage: ["", "Min. Cell", "#5158FB", "V", "Min. Cell(V)(ID)"],
  soh: ["", "SOH", "#0096FF", "%", "SOH(%)"],
  current: ["", "Current", "#0FC6C2", "A", "Current(A)"],
  voltage: ["", "Voltage", "#28C76F", "V", "Voltage(V)"],
  power: ["", "Power", "#08AD22", "W", "Power(W)"],
  maxTemperature: ["", "Max. Temp.", "#94D462", "°C", "Max. Temp.(°C)(ID)"],
  minTemperature: ["", "Min. Temp.", "#F8D800", "°C", "Min. Temp.(°C)(ID)"],
  totalCharge: ["", "Total Charged", "#FCA832", "kWh", "Total Charged(kWh)"],
  totalDischarge: ["", "Total Discharged", "#FF7D36", "kWh", "Total Discharged(kWh)"],
  currentPower: ["", "Heating Power", "#0096FF", "W", "Heating Power(W)"],
  targetTotalPower: ["", "EMS Target Power", "#16CDF6", "W", "EMS Target Power(W)"],
  targetPower: ["", "EMS Target Power", "#16CDF6", "W", "EMS Target Power(W)"],
  targetTemp: ["", "Grid Target Temp.", "#274EDC", "°C", "Grid Target Temp.(°C)"],
  maxTemp: ["", "Solar Target Temp.", "#2F1AE6", "°C", "Solar Target Temp.(°C)"],
  currentTemp: ["", "Water Temp.", "#8218ED", "°C", "Water Temp.(°C)"],
  solarPower: ["", "Solar Heating", "#B904F8", "W", "Solar Heating(W)"],
  gridPower: ["", "Grid Heating", "#F804C2", "W", "Grid Heating(W)"],
  voltageL1: ["", "L1 Voltage", "#FCA832", "V", "L1 Voltage(V)"],
  currentL1: ["", "L1 Current", "#FF7D36", "A", "L1 Current(A)"],
});

const ALL_RAW_META = Object.freeze({
  ...RAW_META,
  ...FLAT_DEVICE_RAW_META,
});

export const TREND_FIELD_META = Object.freeze(
  Object.fromEntries(
    Object.entries(ALL_RAW_META).map(([field, [subgroup, alias, color, unit, name]]) => [
      field,
      Object.freeze({subgroup, alias, color, unit, name}),
    ]),
  ),
);

export function trendFieldMeta(field) {
  return TREND_FIELD_META[String(field || "")] || null;
}

export function trendBatteryGroupTitle(groupId, tsdType) {
  if (groupId !== "battery1" && groupId !== "battery2") return "";
  if ([7, 12].includes(Number(tsdType))) {
    return groupId === "battery1" ? "Battery #1" : "Battery #2";
  }
  return "Battery";
}

export function trendLegendVisible(legend, condition = {}) {
  const field = String(legend?.field || legend?.serverPropertyName || "");
  if (!field) return false;
  if (![3, 4].includes(Number(condition.deviceType))) return true;

  const pvMatch = field.match(/^pv([1-4])(?:Power|Voltage|Current)$/);
  const pvList = Array.isArray(condition.pvList)
    ? condition.pvList.map(Number)
    : [];
  if (pvMatch && !pvList.includes(Number(pvMatch[1]))) return false;

  const tsdType = Number(condition.tsdType);
  if (/^(?:bat1|bmsBat1)/.test(field) && ![5, 7, 10, 12].includes(tsdType)) {
    return false;
  }
  if (/^(?:bat2|bmsBat2)/.test(field) && ![6, 7, 11, 12].includes(tsdType)) {
    return false;
  }
  if (field === "bat1Power" && ![7, 12].includes(tsdType)) return false;
  if (field === "bat2Power" && ![7, 12].includes(tsdType)) return false;
  if (/^(?:genset|diesel)/.test(field) && ![5, 6, 7].includes(tsdType)) {
    return false;
  }
  if (/^(?:genset|diesel)/.test(field) && condition.gensetAvailable === false) {
    return false;
  }
  if (/^gridTiedInverter/.test(field) && Number(condition.meterCtChannelMode) !== 14050) {
    return false;
  }
  return true;
}
