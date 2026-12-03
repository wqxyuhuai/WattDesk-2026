function finiteNumber(value) {
  if (value === null || value === undefined || value === '') return null;
  return Number.isFinite(Number(value)) ? Number(value) : null;
}

function millis(value) {
  const parsed = finiteNumber(value);
  return parsed && parsed > 0 ? parsed : null;
}

function statusFromCodes(comStatus, runningStatus) {
  const connection = finiteNumber(comStatus);
  const running = finiteNumber(runningStatus);
  if (connection === -1) return 'unbound';
  if (connection === 0) return 'offline';
  if (connection === 2) return 'partially_offline';
  if (running === 1) return 'attention';
  return 'normal';
}

function connectionFromCode(comStatus) {
  const connection = finiteNumber(comStatus);
  if (connection === -1) return 'unbound';
  if (connection === 0) return 'offline';
  if (connection === 2) return 'partial';
  return 'online';
}

export function mapPlantPower(plantPower = null) {
  if (!plantPower || typeof plantPower !== 'object') {
    return Object.freeze({
      powerKw: null,
      powerSigned: false,
      breakdown: Object.freeze({}),
    });
  }
  const breakdown = Object.freeze({
    batteryCharge: finiteNumber(plantPower.batChargePower),
    batteryDischarge: finiteNumber(plantPower.batDischargePower),
    heater: finiteNumber(plantPower.wmPower),
    inverter: finiteNumber(plantPower.pcsPower),
  });
  const candidate = [breakdown.inverter, breakdown.heater, breakdown.batteryCharge, breakdown.batteryDischarge]
    .filter(value => value !== null);
  const label = candidate.length
    ? candidate.map(value => String(Number(value.toFixed(3)))).join(" / ")
    : null;
  return Object.freeze({
    // The three components can overlap. Do not sum them until the display
    // metric is confirmed by the backend contract.
    powerKw: null,
    powerLabel: label,
    powerSigned: candidate.some(value => value < 0),
    breakdown,
  });
}

function devicesFromProductType(productType) {
  const values = String(productType || "")
    .split("/")
    .map(value => value.trim().toLowerCase());
  const devices = [];
  if (values.some(value => value.includes("inverter"))) devices.push("inverter");
  if (values.some(value => value.includes("bms") || value.includes("battery"))) devices.push("bms");
  if (values.some(value => value.includes("heater"))) devices.push("heater");
  return Object.freeze(devices);
}

export function mapPlantListItem(record = {}, {now = Date.now()} = {}) {
  const lastUpdateTime = millis(record.lastUpdateTime);
  const power = mapPlantPower(record.plantPower);
  return Object.freeze({
    id: String(record.plantId ?? ''),
    name: typeof record.plantName === 'string' ? record.plantName : '',
    companyId: null,
    installer: null,
    sn: String(record.sn ?? ''),
    type: null,
    plantTypeCode: finiteNumber(record.plantType),
    plantProductType: record.plantProductType ?? null,
    devices: devicesFromProductType(record.plantProductType),
    powerKw: power.powerKw,
    powerLabel: power.powerLabel,
    powerSigned: power.powerSigned,
    powerBreakdown: power.breakdown,
    status: statusFromCodes(record.comStatus, record.runningStatus),
    connection: connectionFromCode(record.comStatus),
    comStatus: finiteNumber(record.comStatus),
    runningStatus: finiteNumber(record.runningStatus),
    firmware: record.software ?? null,
    lastUpdateTime,
    updatedMinutes: lastUpdateTime ? Math.max(0, Math.round((now - lastUpdateTime) / 60_000)) : null,
    focus: Boolean(record.focus),
    raw: Object.freeze({...record}),
  });
}

export function mapPlantPage(page = {}, options = {}) {
  const records = Array.isArray(page.records) ? page.records : [];
  return Object.freeze({
    items: Object.freeze(records.map(record => mapPlantListItem(record, options))),
    total: Number(page.total || 0),
    current: Number(page.current || 1),
    size: Number(page.size || records.length),
    pages: Number(page.pages || 0),
  });
}

export function mapPlantInfo(info = {}) {
  return Object.freeze({
    id: String(info.plantId ?? ''),
    name: info.plantName ?? '',
    picture: info.plantPicture ?? null,
    plantTypeCode: finiteNumber(info.plantType),
    plantTypeName: info.plantTypeName ?? null,
    software: info.software ?? null,
    regionName: info.regionName ?? null,
    region: info.region ?? null,
    area: info.area ?? null,
    timezone: info.timezone ?? null,
    address: info.address ?? null,
    latitude: finiteNumber(info.latitude),
    longitude: finiteNumber(info.longitude),
    category: info.category ?? null,
    pvCapacity: finiteNumber(info.pvCapacity),
    gridPrice: info.gridPrice ?? null,
    currencyType: info.currencyType ?? null,
    currency: info.currency ?? null,
    sn: info.sn ?? null,
    powerBreakdown: mapPlantPower(info.plantPower).breakdown,
    batteryTotalCharge: finiteNumber(info.batTotalCharge),
    batteryTotalDischarge: finiteNumber(info.batTotalDischarge),
    batteryTotalCapacity: finiteNumber(info.batTotalCapacity),
    comStatus: finiteNumber(info.comStatus),
    runningStatus: finiteNumber(info.runningStatus),
    status: statusFromCodes(info.comStatus, info.runningStatus),
    connection: connectionFromCode(info.comStatus),
    lastUpdateTime: millis(info.lastUpdateTime),
    installerId: info.installerId ?? null,
    installerName: info.installerName ?? null,
    companyId: info.installerId == null ? null : String(info.installerId),
    companyName: info.installerName ?? null,
    contactId: info.contactId ?? null,
    contactName: info.contactName ?? null,
    contactEmail: info.contactEmail ?? null,
    contactMobile: info.contactMobile ?? null,
    createTime: millis(info.createTime),
    focus: Boolean(info.focus),
    alarmEmailEnabled: Boolean(info.alarmEmailEnabled),
    alarmEmailRecipient: info.alarmEmailRecipient ?? null,
    raw: Object.freeze({...info}),
  });
}

export function mapRuntimeInfo(info = {}) {
  const offset = finiteNumber(info.timezoneOffset);
  return Object.freeze({
    id: String(info.plantId ?? ''),
    name: info.plantName ?? '',
    plantTypeCode: finiteNumber(info.plantType),
    plantTypeName: info.plantTypeName ?? null,
    comStatus: finiteNumber(info.comStatus),
    runningStatus: finiteNumber(info.runningStatus),
    status: statusFromCodes(info.comStatus, info.runningStatus),
    connection: connectionFromCode(info.comStatus),
    latitude: finiteNumber(info.latitude),
    longitude: finiteNumber(info.longitude),
    timezone: info.timezone ?? null,
    utc: info.utc ?? null,
    timezoneOffsetMs: offset,
    now: millis(info.now),
    realTimePowers: info.realTimePowers ?? null,
    raw: Object.freeze({...info}),
  });
}

export function mapOverview(overview = {}) {
  return Object.freeze({
    todayCharge: finiteNumber(overview.todayTotalCharge),
    todayDischarge: finiteNumber(overview.todayTotalDischarge),
    totalCharge: finiteNumber(overview.totalCharge),
    totalDischarge: finiteNumber(overview.totalDischarge),
    dioxide: finiteNumber(overview.dioxide),
    trees: finiteNumber(overview.trees),
    carbons: finiteNumber(overview.carbons),
    offlineCount: finiteNumber(overview.offlineCount),
    warningCount: finiteNumber(overview.warnCount),
    focus: Boolean(overview.focus),
    raw: Object.freeze({...overview}),
  });
}

export function mapPlantStatusCounts(counts = {}) {
  const total = finiteNumber(counts.totalCount);
  const online = finiteNumber(counts.onlineCount);
  const partial = finiteNumber(counts.partOnlineCount);
  const offline = finiteNumber(counts.offlineCount);
  const normal = finiteNumber(counts.normalCount);
  const attention = finiteNumber(counts.attentionCount);
  const accounted = [online, partial, offline].filter(value => value !== null)
    .reduce((sum, value) => sum + value, 0);
  return Object.freeze({
    total,
    online,
    partial,
    offline,
    normal,
    attention,
    unbound: total === null ? null : Math.max(0, total - accounted),
    availabilityPercent: total && online !== null
      ? Number(((online / total) * 100).toFixed(1))
      : null,
    raw: Object.freeze({...counts}),
  });
}

export function mapPlantOwner(owner = {}) {
  return Object.freeze({
    id: String(owner.userId ?? owner.ownerId ?? ''),
    name: owner.name ?? '',
    email: owner.email ?? '',
    phone: owner.mobile ?? null,
    avatar: owner.avatar ?? null,
    primary: Boolean(owner.primaryOwner),
    status: finiteNumber(owner.status),
    createTime: millis(owner.createTime),
    raw: Object.freeze({...owner}),
  });
}

export function mapPlantVisitor(visitor = {}) {
  return Object.freeze({
    id: String(visitor.visitorId ?? visitor.userId ?? ''),
    name: visitor.name ?? '',
    email: visitor.email ?? '',
    phone: visitor.mobile ?? null,
    avatar: visitor.avatar ?? null,
    companyName: visitor.companyName ?? null,
    raw: Object.freeze({...visitor}),
  });
}

export function mapWeather(payload = {}) {
  const current = payload.weatherCurrent || null;
  const days = Array.isArray(payload.weatherDailyList) ? payload.weatherDailyList : [];
  const today = days.find(day => day?.week === 'TODAY') || days[0] || null;
  return Object.freeze({
    current: current ? Object.freeze({
      temperature: finiteNumber(current.temperature),
      description: current.weatherDesc ?? null,
      code: current.weatherCode ?? null,
      sunrise: current.sunriseTime ?? null,
      sunset: current.sunsetTime ?? null,
      windSpeed: finiteNumber(current.windSpeed),
      windDirection: finiteNumber(current.windDirection),
      ultraviolet: finiteNumber(current.ultravioletLevel),
      ultravioletDescription: current.ultravioletDesc ?? null,
      updatedAt: millis(current.lastUpdateTime),
      raw: Object.freeze({...current}),
    }) : null,
    today: today ? Object.freeze({
      minTemperature: finiteNumber(today.minTemperature),
      maxTemperature: finiteNumber(today.maxTemperature),
      description: today.weatherDesc ?? null,
      code: today.weatherCode ?? null,
      date: today.date ?? null,
      raw: Object.freeze({...today}),
    }) : null,
    days: Object.freeze(days.map(day => Object.freeze({...day}))),
    raw: Object.freeze({...payload}),
  });
}

export function mapCompanyNode(node = {}, parentId = null) {
  const id = String(node.id ?? node.companyId ?? '');
  const children = Array.isArray(node.children)
    ? node.children.map(child => mapCompanyNode(child, id))
    : [];
  return Object.freeze({
    id,
    label: node.name ?? node.companyName ?? '',
    parentId: node.parentId ?? parentId,
    avatar: node.avatar ?? null,
    weight: finiteNumber(node.weight),
    children: Object.freeze(children),
  });
}

export function mapCompanyTree(tree = null) {
  if (!tree || typeof tree !== 'object') return null;
  return mapCompanyNode(tree);
}

const DEVICE_KIND = Object.freeze({
  0: 'battery',
  1: 'heater',
  3: 'inverter',
});

function mapBatteryClusters(device = {}, capacity = null) {
  const bcuRows = Array.isArray(device.bcuBriefList) ? device.bcuBriefList : [];
  return Object.freeze(bcuRows.map((bcu, index) => {
    const bmuRows = Array.isArray(bcu?.bmuBriefList) ? bcu.bmuBriefList : [];
    return Object.freeze({
      id: `cluster-${index + 1}`,
      label: `Cluster #${index + 1}`,
      capacity: capacity === null ? null : capacity / Math.max(1, bcuRows.length),
      soc: finiteNumber(device.soc),
      stateOfHealth: null,
      temperature: null,
      expanded: false,
      subMaster: Object.freeze({
        id: String(index + 1).padStart(2, '0'),
        model: bcu?.outerModel ?? device.outerModel ?? null,
        firmware: bcu?.softwareVersion ?? device.softwareVersion ?? null,
        hardware: bcu?.hardwareVersion ?? device.hardwareVersion ?? null,
        serial: bcu?.productSn ?? null,
        raw: Object.freeze({...bcu}),
      }),
      batteries: Object.freeze(bmuRows.map((battery, batteryIndex) => Object.freeze({
        id: String(batteryIndex + 1).padStart(2, '0'),
        firmware: battery?.softwareVersion ?? null,
        hardware: battery?.hardwareVersion ?? null,
        serial: battery?.productSn ?? null,
        raw: Object.freeze({...battery}),
      }))),
    });
  }));
}

export function mapDevice(device = {}) {
  const systemType = finiteNumber(device.systemType);
  const kind = DEVICE_KIND[systemType] ?? 'unknown';
  const capacity = finiteNumber(device.installedCapacity);
  return Object.freeze({
    id: String(device.subSysId ?? ''),
    name: device.subSysName ?? '',
    kind,
    systemType,
    status: statusFromCodes(device.comStatus, device.runningStatus),
    connection: connectionFromCode(device.comStatus),
    comStatus: finiteNumber(device.comStatus),
    runningStatus: finiteNumber(device.runningStatus),
    initStatus: finiteNumber(device.initStatus),
    workMode: finiteNumber(device.workMode),
    productSn: device.productSn ?? null,
    serial: device.sn ?? device.productSn ?? null,
    modelId: device.modelId ?? null,
    model: device.outerModel ?? null,
    series: device.series ?? null,
    product: device.systemName ?? null,
    image: device.majorImgUrl ?? null,
    softwareVersion: device.softwareVersion ?? null,
    firmware: device.softwareVersion ?? null,
    hardwareVersion: device.hardwareVersion ?? null,
    hardware: device.hardwareVersion ?? null,
    bootVersion: device.bootVersion ?? null,
    boot: device.bootVersion ?? null,
    checkCode: device.checkCode ?? null,
    cellBalanceAvailable: Boolean(device.isBalanceBtnDisplay),
    canModuleBalance: Boolean(device.canModuleBalance),
    capacity,
    capacityLabel: capacity === null ? null : `${capacity} kWh`,
    clusters: kind === 'battery' ? mapBatteryClusters(device, capacity) : Object.freeze([]),
    soc1: finiteNumber(device.soc1),
    soc2: finiteNumber(device.soc2),
    raw: Object.freeze({...device}),
  });
}

export function mapSubsystem(subsystem = {}) {
  const type = finiteNumber(subsystem.type);
  return Object.freeze({
    id: String(subsystem.subSysId ?? ''),
    name: subsystem.subSysName ?? '',
    systemType: type,
    kind: DEVICE_KIND[type] ?? 'unknown',
    comStatus: finiteNumber(subsystem.comStatus),
    runningStatus: finiteNumber(subsystem.runningStatus),
    initStatus: finiteNumber(subsystem.initStatus),
    raw: Object.freeze({...subsystem}),
  });
}

export function mapSubsystemDetail(detail = {}) {
  const subsystem = detail.subSysVo;
  const inverter = detail.pcsVo;
  const battery = detail.batVo;
  const heater = detail.wmVo;
  const hasBatteryParallelSwitch = Object.prototype.hasOwnProperty.call(
    inverter || {},
    'batParallelSwitch',
  );
  return Object.freeze({
    id: String(subsystem?.subSysId ?? ''),
    name: subsystem?.subSysName ?? '',
    type: finiteNumber(subsystem?.type),
    inverter: inverter ? Object.freeze({
      serial: inverter.pcsSn ?? null,
      pvTotalPower: finiteNumber(inverter.pvDcTotalPower),
      batteryTotalPower: finiteNumber(inverter.batDcTotalPower),
      gridTotalPower: finiteNumber(inverter.gridAcTotalPower),
      loadTotalPower: finiteNumber(inverter.loadAcTotalPower),
      backupTotalPower: finiteNumber(inverter.loadAcBackupTotalPower),
      gridLoadTotalPower: finiteNumber(inverter.loadAcGridTotalPower),
      gridTiedPowerTotal: finiteNumber(inverter.gridTiedInverterActivePowerTotal),
      gridTiedPowerA: finiteNumber(inverter.gridTiedInverterActivePowerA),
      gridTiedPowerB: finiteNumber(inverter.gridTiedInverterActivePowerB),
      gridTiedPowerC: finiteNumber(inverter.gridTiedInverterActivePowerC),
      meterCtChannelMode: finiteNumber(inverter.meterCtChannelMode),
      comStatus: finiteNumber(inverter.comStatus),
      runningStatus: finiteNumber(inverter.runningStatus),
      initStatus: finiteNumber(inverter.initStatus),
      workMode: finiteNumber(inverter.workMode),
      reportTime: millis(inverter.reportTime),
      softwareVersion: inverter.softwareVersion ?? null,
      hardwareVersion: inverter.hardwareVersion ?? null,
      bootVersion: inverter.bootVersion ?? null,
      checkCode: inverter.checkCode ?? null,
      batteryPathCount: hasBatteryParallelSwitch ? 2 : 1,
      supportsBatteryParallel: hasBatteryParallelSwitch,
      batteryParallelSwitch: finiteNumber(inverter.batParallelSwitch),
      batteryBanks: Array.isArray(inverter.batDcInfoList)
        ? inverter.batDcInfoList.slice(0, 2).map((bank, index) => Object.freeze({
          key: `bank${index + 1}`,
          active: finiteNumber(bank?.enable) === 0 ? 0 : 1,
        }))
        : Object.freeze([]),
      series: inverter.pcsSeriesName ?? null,
      modelId: inverter.modelId ?? null,
      model: inverter.outerModel ?? null,
      dayStatistics: inverter.dayStatistics ? Object.freeze({...inverter.dayStatistics}) : null,
      totalStatistics: inverter.totalStatistics ? Object.freeze({...inverter.totalStatistics}) : null,
      raw: Object.freeze({...inverter}),
    }) : null,
    battery: battery ? Object.freeze({
      soc: finiteNumber(battery.soc),
      chargePower: finiteNumber(battery.chargePower),
      dischargePower: finiteNumber(battery.dischargePower),
      power: finiteNumber(battery.power),
      voltage: finiteNumber(battery.voltage),
      current: finiteNumber(battery.current),
      temperature: finiteNumber(battery.temperature),
      reportTime: millis(battery.reportTime ?? battery.lastUpdateTime),
      raw: Object.freeze({...battery}),
    }) : null,
    heater: heater ? Object.freeze({...heater}) : null,
    raw: Object.freeze({...detail}),
  });
}
