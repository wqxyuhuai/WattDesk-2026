import {resolvePlantTimeZone} from './plant-timezone.js';

const DEVICE_ORDER = Object.freeze(['inverter', 'bms', 'heater']);
const DEVICE_TYPE = Object.freeze({
  inverter: 'inverter',
  battery: 'bms',
  heater: 'heater',
});

function finite(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function initials(name) {
  return String(name || '?')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(part => part[0]?.toUpperCase() || '')
    .join('') || '?';
}

function countryFromAddress(address, countries = []) {
  const parts = String(address || '').split(',').map(part => part.trim()).filter(Boolean);
  const label = parts.at(-1) || '';
  if (!label || /^\d+$/.test(label)) return null;
  const normalized = label.toLocaleLowerCase('en');
  const match = countries.find(country =>
    String(country.label || '').toLocaleLowerCase('en') === normalized
  );
  return match || {value: '', label};
}

function countryFromCode(code, countries = []) {
  const normalized = String(code || '').trim().toUpperCase();
  if (!normalized) return null;
  return countries.find(country => String(country.value || '').toUpperCase() === normalized) || {
    value: normalized,
    label: normalized,
  };
}

function localTimeFor(timestamp, timezone) {
  try {
    return new Intl.DateTimeFormat('en-GB', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
      timeZone: timezone || undefined,
    }).format(new Date(timestamp || Date.now()));
  } catch {
    return '--:--';
  }
}

function dateTimeFor(timestamp, timezone) {
  if (!Number.isFinite(timestamp)) return '';
  try {
    return new Intl.DateTimeFormat('en-CA', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
      timeZone: timezone || undefined,
    }).format(new Date(timestamp)).replace(',', '');
  } catch {
    return '';
  }
}

function weatherSummary(weather) {
  const current = weather?.current;
  if (!current) return 'Weather unavailable';
  const temperature = finite(current.temperature);
  const description = String(current.description || '')
    .replace(/\(Day\)|\(Night\)/gi, '')
    .trim();
  return [temperature === null ? null : `${temperature}°C`, description]
    .filter(Boolean)
    .join(' · ') || 'Weather unavailable';
}

function pageDeviceType(device) {
  return DEVICE_TYPE[device?.kind] || null;
}

function pageDeviceStatus(device) {
  if (device.connection === 'offline' || device.connection === 'unbound') return 'offline';
  if (device.runningStatus === 1) return 'attention';
  return 'online';
}

function deviceRunningLabel(device) {
  if (device.connection === 'offline' || device.connection === 'unbound') return 'Offline';
  if (device.runningStatus === 1) return 'Attention';
  return 'Running';
}

function toPageDevice(device) {
  const type = pageDeviceType(device);
  if (!type) return null;
  return Object.freeze({
    key: `live:${device.id}`,
    id: device.id,
    type,
    name: device.name || device.product || device.model || type,
    status: pageDeviceStatus(device),
    model: device.model || device.product || 'Model unavailable',
    modelId: device.modelId || null,
    serial: device.serial || device.productSn || '',
    productSn: device.productSn || device.serial || '',
    hardware: device.hardwareVersion || '',
    firm: device.softwareVersion || '',
    firmware: device.softwareVersion || '',
    boot: device.bootVersion || '',
    checkCode: device.checkCode || '',
    cellBalanceAvailable: Boolean(device.cellBalanceAvailable),
    canModuleBalance: Boolean(device.canModuleBalance),
    capacity: device.capacityLabel || '',
    clusters: Array.isArray(device.clusters) ? device.clusters : [],
    mode: device.series || device.product || '',
    running: deviceRunningLabel(device),
    image: device.image || null,
    soc: finite(device.soc2) ?? finite(device.raw?.soc),
    raw: device,
  });
}

function ownerRecords(owners) {
  return owners.map(owner => Object.freeze({
    id: owner.id,
    name: owner.name || owner.email || 'Owner',
    initials: initials(owner.name),
    email: owner.email || '',
    phone: owner.phone || '',
    avatar: owner.avatar || null,
    primary: owner.primary,
  }));
}

function visitorRecords(visitors) {
  return visitors.map(visitor => Object.freeze({
    id: visitor.id,
    name: visitor.name || visitor.email || 'Visitor',
    email: visitor.email || '',
    companyName: visitor.companyName || '',
    avatar: visitor.avatar || null,
  }));
}

export function buildLivePlantDetail({
  listPlant,
  info,
  runtime,
  overview,
  devices = [],
  weather,
  owners = [],
  visitors = [],
  subsystemDetails = [],
  faults = [],
  systemLogs = null,
  serviceTickets = null,
  pictures = [],
  inverterDailyStatistics = null,
  inverterTotalStatistics = null,
  inverterMonthStatistics = null,
  inverterYearStatistics = null,
  countries = [],
} = {}) {
  const pageDevices = devices.map(toPageDevice).filter(Boolean);
  const types = DEVICE_ORDER.filter(type =>
    pageDevices.some(device => device.type === type) ||
    listPlant?.devices?.includes(type)
  );
  const timezone = resolvePlantTimeZone({
    timezone: info?.timezone,
    timeZone: info?.timeZone,
    address: info?.address,
    region: info?.region,
    regionName: info?.regionName,
    location: info?.address,
    fallback: runtime?.timezone || 'UTC',
  });
  info = info ? Object.freeze({...info, timezone}) : info;
  runtime = runtime ? Object.freeze({...runtime, timezone}) : runtime;
  const weatherText = weatherSummary(weather);
  const localTime = localTimeFor(runtime?.now, timezone);
  const addressCountry = countryFromAddress(info?.address, countries);
  const regionCountry = countryFromCode(info?.region, countries);
  const countryName = addressCountry?.label || regionCountry?.label || info?.regionName || '';
  const countryCode = addressCountry?.value || regionCountry?.value || '';
  const plant = Object.freeze({
    ...(listPlant || {}),
    ...(info || {}),
    id: String(info?.id || listPlant?.id || ''),
    name: info?.name || listPlant?.name || '?',
    companyId: info?.companyId ?? listPlant?.companyId ?? null,
    companyName: info?.companyName || listPlant?.companyName || null,
    installer: info?.installerName || listPlant?.installer || null,
    sn: info?.sn || listPlant?.sn || '',
    devices: Object.freeze(types.length ? types : ['inverter']),
    status: info?.status || listPlant?.status || 'attention',
    connection: info?.connection || listPlant?.connection || 'offline',
    weatherSummary: weatherText,
    locationLabel: countryName || info?.address || 'Location unavailable',
    localTime,
    live: true,
  });
  const detailByDeviceId = Object.fromEntries(
    subsystemDetails.filter(Boolean).map(detail => [detail.deviceId || detail.id || '', detail]),
  );
  return Object.freeze({
    plant,
    info,
    runtime,
    overview,
    devices: Object.freeze(pageDevices),
    weather,
    owners: Object.freeze(ownerRecords(owners)),
    visitors: Object.freeze(visitorRecords(visitors)),
    subsystemDetails: Object.freeze(subsystemDetails),
    faults: Object.freeze(faults),
    systemLogs,
    serviceTickets,
    inverterDailyStatistics,
    inverterTotalStatistics,
    inverterMonthStatistics,
    inverterYearStatistics,
    detailByDeviceId,
    siteDetails: Object.freeze({
      plantId: plant.id,
      plantName: plant.name,
      plantType: info?.plantTypeName || info?.category || 'Not set',
      pvCapacity: info?.pvCapacity === null || info?.pvCapacity === undefined
        ? ''
        : String(info.pvCapacity),
      batteryCapacity: info?.batteryTotalCapacity === null || info?.batteryTotalCapacity === undefined
        ? ''
        : String(info.batteryTotalCapacity),
      createdAt: dateTimeFor(info?.createTime, timezone),
      timezone: timezone || '',
      country: countryName,
      countryCode,
      area: info?.area || '',
      address: info?.address || '',
      currency: info?.currencyType || '',
      gridPrice: info?.gridPrice === null || info?.gridPrice === undefined
        ? ''
        : String(info.gridPrice),
      owners: Object.freeze(ownerRecords(owners)),
      installerId: info?.installerId || '',
      installerCompany: info?.installerName || '',
      contactId: info?.contactId || '',
      contactPerson: info?.contactName || '',
      contactEmail: info?.contactEmail || '',
      contactPhone: info?.contactMobile || '',
      alarmEmailNotification: Boolean(info?.alarmEmailEnabled),
      alarmEmailRecipient: info?.alarmEmailRecipient || info?.contactEmail || '',
      picture: info?.picture || pictures[0]?.picUrl || null,
      pictures: Object.freeze(pictures.map(picture=>({
        id:String(picture.picId||picture.id||''),
        url:picture.picUrl||picture.url||'',
        raw:Object.freeze({...picture})
      }))),
      visitors: Object.freeze(visitorRecords(visitors)),
    }),
  });
}
