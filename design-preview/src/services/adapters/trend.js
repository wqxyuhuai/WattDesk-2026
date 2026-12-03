function finite(value) {
  if (value === null || value === undefined || value === '') return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function list(value) {
  return Array.isArray(value) ? value : [];
}

export function mapTrendCondition(record = {}) {
  return Object.freeze({
    id: String(record.chartsId || record.subSysId || ''),
    subSysId: String(record.subSysId || ''),
    name: String(record.subSysName || 'Device'),
    deviceType: finite(record.dataType),
    tsdType: finite(record.tsdType),
    systemType: finite(record.susSysType),
    meterCtChannelMode: finite(record.meterCtChannelMode),
    pvList: Object.freeze(
      list(record.pvList).map(Number).filter(Number.isFinite),
    ),
    clusters: Object.freeze(
      list(record.clusters).map(cluster => Object.freeze({
        id: String(cluster.bcuSn || cluster.clusterId || ''),
        bcuSn: String(cluster.bcuSn || ''),
        name: String(cluster.clusterName || 'Cluster'),
        batterys: Object.freeze(
          list(cluster.batterys).map(battery => Object.freeze({
            id: String(battery.bmuSn || ''),
            bmuSn: String(battery.bmuSn || ''),
            name: String(battery.batteryName || 'Module'),
          })),
        ),
        raw: Object.freeze({...cluster}),
      })),
    ),
    raw: Object.freeze({...record}),
  });
}

export function mapTrendConditions(rows = []) {
  return Object.freeze(list(rows).map(mapTrendCondition));
}

export function mapTrendLegend(record = {}) {
  return Object.freeze({
    id: String(record.legendId || record.serverPropertyName || ''),
    legendId: String(record.legendId || record.serverPropertyName || ''),
    field: String(record.serverPropertyName || ''),
    defaultShow: Boolean(record.defaultShow),
    name: String(record.legendName || record.name || record.serverPropertyName || ''),
    unit: String(record.legendUnit || record.unit || ''),
    groupName: String(record.groupName || ''),
    raw: Object.freeze({...record}),
  });
}

export function mapTrendLegends(rows = []) {
  return Object.freeze(
    list(rows)
      .map(mapTrendLegend)
      .filter(legend => legend.field),
  );
}

export function mapTrendSeries(payload = {}) {
  const record = payload && typeof payload === 'object' && !Array.isArray(payload)
    ? payload
    : {};
  const times = list(
    Array.isArray(record.time)
      ? record.time
      : record.xaxis,
  )
    .map(finite)
    .filter(value => value !== null);
  const valuesByField = new Map();
  const deviceNumbersByField = new Map();
  const appendField = (field, values) => {
    if (!field || !Array.isArray(values)) return;
    if (!valuesByField.has(field)) valuesByField.set(field, []);
    if (!deviceNumbersByField.has(field)) deviceNumbersByField.set(field, []);
    const target = valuesByField.get(field);
    const deviceNumbers = deviceNumbersByField.get(field);
    values.forEach((value, index) => {
      const isDeviceMetadata = /DeviceNo$/i.test(field);
      const isReading = value && typeof value === 'object' && !Array.isArray(value);
      const normalized = isDeviceMetadata
        ? null
        : isReading
        ? finite(value.value)
        : value === null || value === undefined || value === ''
          ? null
          : finite(value);
      const deviceNo = isDeviceMetadata
        ? value
        : isReading
        ? value.deviceNo ?? value.deviceNumber ?? null
        : null;
      if (!(index in target)) target[index] = null;
      if (!(index in deviceNumbers)) deviceNumbers[index] = null;
      if (normalized !== null && target[index] === null) target[index] = normalized;
      if (
        deviceNo !== null &&
        deviceNo !== undefined &&
        String(deviceNo).trim() &&
        deviceNumbers[index] === null
      ) {
        deviceNumbers[index] = String(deviceNo);
      }
    });
  };
  for (const [field, values] of Object.entries(record)) {
    if (field === 'time' || field === 'xaxis' || field === 'yaxis') continue;
    appendField(field, values);
  }
  for (const group of list(record.yaxis)) {
    if (!group || typeof group !== 'object' || Array.isArray(group)) continue;
    for (const [field, values] of Object.entries(group)) appendField(field, values);
  }
  for (const [field, deviceNumbers] of deviceNumbersByField) {
    if (!/DeviceNo$/i.test(field) || !valuesByField.has(field)) continue;
    const valueField = field.replace(/DeviceNo$/i, "");
    if (!valuesByField.has(valueField)) continue;
    const target = deviceNumbersByField.get(valueField);
    deviceNumbers.forEach((deviceNo, index) => {
      if (!(index in target)) target[index] = null;
      if (target[index] === null && deviceNo !== null) target[index] = deviceNo;
    });
  }
  const series = [...valuesByField.entries()]
    .filter(([field]) => !/DeviceNo$/i.test(field))
    .map(([field, values]) => {
      const deviceNumbers = deviceNumbersByField.get(field) || [];
      const normalizedDeviceNumbers = Object.freeze(
        Array.from({length: times.length}, (_, index) =>
          deviceNumbers[index] === undefined ? null : deviceNumbers[index]
        ),
      );
      return Object.freeze({
        field,
        values: Object.freeze(
          Array.from({length: times.length}, (_, index) =>
            values[index] === undefined ? null : values[index]
          ),
        ),
        deviceNumbers: normalizedDeviceNumbers,
      });
    });
  return Object.freeze({
    times: Object.freeze(times),
    series: Object.freeze(series),
    raw: Object.freeze({...record}),
  });
}

function trendCellKind(field) {
  const key = String(field || '');
  if (/_moduleBalance$/i.test(key)) return 'module-balance';
  if (/_voltage$/i.test(key)) return 'module-voltage';
  if (/_soc$/i.test(key)) return 'cluster-soc';
  if (/_cell\d+$/i.test(key)) return 'cell-voltage';
  return '';
}

function trendCellLabel(field, kind, metadata = null) {
  if (kind === 'cell-voltage') {
    return String(metadata?.cellNo || field.match(/_cell(\d+)$/i)?.[1] || 'Cell');
  }
  if (kind === 'module-voltage') return 'Module voltage';
  if (kind === 'cluster-soc') return 'Cluster SOC';
  if (kind === 'module-balance') return 'Module balance';
  return String(field || 'Cell data');
}

function trendCellUnit(kind) {
  if (kind === 'module-voltage' || kind === 'cell-voltage') return 'V';
  if (kind === 'cluster-soc') return '%';
  return '';
}

export function mapTrendCells(payload = []) {
  const rows = list(payload);
  const timestampSet = new Set();
  const datasets = rows.map((record) => {
    const source = record?.data && typeof record.data === 'object'
      ? record.data
      : {};
    const series = Object.entries(source).flatMap(([field, observations]) => {
      const kind = trendCellKind(field);
      if (!kind) return [];
      const points = list(observations).flatMap((observation) => {
        if (!Array.isArray(observation)) return [];
        const timestamp = finite(observation[0]);
        if (timestamp === null) return [];
        timestampSet.add(timestamp);
        const metadata = observation[2] && typeof observation[2] === 'object'
          ? observation[2]
          : {};
        return [{
          timestamp,
          value: finite(observation[1]),
          metadata: Object.freeze({...metadata}),
        }];
      });
      if (!points.length) return [];
      return [{
        field,
        kind,
        label: trendCellLabel(field, kind, points.at(-1)?.metadata),
        unit: trendCellUnit(kind),
        points,
      }];
    });
    const latestByKind = {};
    for (const item of series) {
      const latest = item.points.findLast(point => point.value !== null);
      if (latest) latestByKind[item.kind] = latest.value;
    }
    return Object.freeze({
      id: String(record?.chartsId || record?.chartsName || ''),
      sn: String(record?.chartsName || ''),
      series: Object.freeze(series.map(item => Object.freeze(item))),
      latestByKind: Object.freeze(latestByKind),
      raw: Object.freeze({...record}),
    });
  }).filter(dataset => dataset.series.length);
  const times = [...timestampSet].sort((left, right) => left - right);
  const normalizedDatasets = datasets.map((dataset) => Object.freeze({
    ...dataset,
    series: Object.freeze(dataset.series.map((item) => {
      const valueByTimestamp = new Map(
        item.points.map(point => [point.timestamp, point.value]),
      );
      return Object.freeze({
        ...item,
        values: Object.freeze(times.map(timestamp =>
          valueByTimestamp.has(timestamp) ? valueByTimestamp.get(timestamp) : null
        )),
      });
    })),
  }));
  return Object.freeze({
    times: Object.freeze(times),
    datasets: Object.freeze(normalizedDatasets),
    raw: Object.freeze([...rows]),
  });
}

export function mapTrendCellBalance(payload = []) {
  const mapped = mapTrendCells(payload);
  return Object.freeze({
    ...mapped,
    datasets: Object.freeze(mapped.datasets.map(dataset => Object.freeze({
      ...dataset,
      series: Object.freeze(dataset.series.map(item => Object.freeze({
        ...item,
        kind: 'balance-status',
        unit: '',
      }))),
    }))),
  });
}

export function mapTrendTag(record = {}) {
  const legends = list(record.legendVoList).map(legend => Object.freeze({
    id: String(legend.legendId || legend.serverPropertyName || ''),
    legendId: String(legend.legendId || legend.serverPropertyName || ''),
    field: String(legend.serverPropertyName || ''),
    name: String(legend.legendName || legend.name || legend.serverPropertyName || ''),
    unit: String(legend.legendUnit || legend.unit || ''),
    groupName: String(legend.groupName || ''),
    pcsSeries: list(legend.pcsSeries),
    raw: Object.freeze({...legend}),
  }));
  return Object.freeze({
    id: String(record.tagId || ''),
    tagId: String(record.tagId || ''),
    name: String(record.tagName || ''),
    type: finite(record.type),
    legendIds: Object.freeze(
      legends.map(legend => legend.legendId).filter(Boolean),
    ),
    legends: Object.freeze(legends),
    raw: Object.freeze({...record}),
  });
}

export function mapTrendTags(rows = []) {
  return Object.freeze(
    list(rows)
      .map(mapTrendTag)
      .filter(tag => tag.id),
  );
}

function firstTimestamp(...values) {
  for (const value of values) {
    const timestamp = finite(value);
    if (timestamp !== null) return timestamp;
  }
  return null;
}

export function mapTrendFault(record = {}) {
  return Object.freeze({
    id: String(record.alarmId || record.id || record.code || record.realStartTime || ''),
    name: String(record.alarmName || record.faultName || record.name || 'Fault'),
    code: String(record.code || ''),
    type: finite(record.type),
    startedAt: firstTimestamp(
      record.realStartTime,
      record.conditionStartTime,
      record.startTime,
    ),
    endedAt: firstTimestamp(
      record.realEndTime,
      record.conditionEndTime,
      record.endTime,
    ),
    deviceName: String(record.subSysName || record.deviceName || ''),
    serialNumber: String(record.outerSn || record.productSn || record.sn || ''),
    raw: Object.freeze({...record}),
  });
}

export function mapTrendFaults(rows = []) {
  return Object.freeze(
    list(rows)
      .map(mapTrendFault)
      .filter(fault => fault.startedAt !== null),
  );
}

export function mapDeviceReplacement(record = {}) {
  return Object.freeze({
    id: String(
      record.recordId ||
      record.replacementId ||
      record.effectiveTime ||
      record.oldProductSn ||
      ''
    ),
    effectiveTime: finite(record.effectiveTime),
    oldProductSn: String(record.oldProductSn || ''),
    newProductSn: String(record.newProductSn || ''),
    operatorEmail: String(record.operatorEmail || ''),
    raw: Object.freeze({...record}),
  });
}

export function mapDeviceReplacements(rows = []) {
  return Object.freeze(
    list(rows)
      .map(mapDeviceReplacement)
      .filter(record => record.effectiveTime !== null),
  );
}
