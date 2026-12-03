function normalizeText(value) {
  if (value === null || value === undefined) return '';
  return String(value).trim();
}

function optionalText(value) {
  const normalized = normalizeText(value);
  return normalized || null;
}

function finiteNumber(value) {
  if (value === null || value === undefined || value === '') return null;
  return Number.isFinite(Number(value)) ? Number(value) : null;
}

function connectionFromCode(comStatus) {
  const code = finiteNumber(comStatus);
  if (code === 1) return 'online';
  if (code === 0) return 'offline';
  return 'unreported';
}

function triStateBoolean(value) {
  if (value === true || value === 1 || value === '1' || value === 'true') return true;
  if (value === false || value === 0 || value === '0' || value === 'false') return false;
  return null;
}

export function mapTrackedDevice(record = {}) {
  const comStatus = finiteNumber(record.comStatus);
  return Object.freeze({
    id: normalizeText(record.productId),
    productSn: optionalText(record.productSn),
    loggerSn: optionalText(record.innerSn),
    modelId: optionalText(record.modelId),
    model: optionalText(record.outerModelName),
    firmware: optionalText(record.softwareVersion),
    hardware: optionalText(record.hardwareVersion),
    plantId: optionalText(record.plantId),
    plantName: optionalText(record.plantName),
    belongsToAccount: triStateBoolean(record.isBelong),
    showConnection: triStateBoolean(record.displayComStatus) === true,
    comStatus,
    connection: connectionFromCode(comStatus),
    subtype: optionalText(record.subTypeName),
    subtypeCode: finiteNumber(record.subType),
    raw: Object.freeze({...record}),
  });
}

export function mapTrackedDeviceList(records = []) {
  return Object.freeze(
    (Array.isArray(records) ? records : [])
      .filter(record => record && typeof record === 'object')
      .map(mapTrackedDevice),
  );
}
