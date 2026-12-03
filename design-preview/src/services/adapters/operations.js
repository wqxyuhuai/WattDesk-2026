function finite(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function isoTime(value) {
  const number = finite(value);
  return number && number > 0 ? new Date(number).toISOString() : null;
}

export function mapOngoingFault(record = {}) {
  const code = finite(record.alarmCode);
  return Object.freeze({
    id: String(record.recordId ?? ''),
    eventId: String(record.recordId ?? ''),
    code: code === null ? '--' : String(code).padStart(4, '0'),
    title: record.alarmName ?? 'Device event',
    summary: record.alarmDesc ?? '',
    type: finite(record.logType) === 3 ? 'fault' : 'warning',
    status: record.onGoing ? 'ongoing' : 'closed',
    systemId: String(record.subSysId ?? ''),
    systemName: record.subSysName ?? 'Device',
    systemKind: 'Device',
    deviceSerial: record.productSn ?? '',
    startedAt: isoTime(record.startTime),
    endedAt: isoTime(record.endTime),
    monthKey: null,
    explanation: record.cause ?? '',
    correctiveMeasures: record.solution ? Object.freeze([record.solution]) : Object.freeze([]),
    raw: Object.freeze({...record}),
  });
}

export function mapClosedFault(record = {}) {
  return Object.freeze({
    ...mapOngoingFault({...record, onGoing: false}),
    status: 'closed',
    monthKey: /^\d{4}-\d{2}$/.test(String(record.month || ''))
      ? String(record.month)
      : null,
  });
}

export function mapClosedFaultGroup(record = {}) {
  return Object.freeze({
    month: String(record.month ?? ''),
    recordCount: Number(record.recordCount || 0),
    raw: Object.freeze({...record}),
  });
}

export function mapSystemLog(record = {}) {
  const typeCode = finite(record.type) ?? 1;
  const detailRows = Array.isArray(record.logDetailList) ? record.logDetailList : [];
  const attachments = detailRows
    .filter(detail => [5, 6].includes(finite(detail?.type)) && detail?.content)
    .map((detail, index) => {
      const type = finite(detail.type);
      return Object.freeze({
        id: `${record.logId ?? 'log'}-attachment-${index}`,
        kind: type === 5 ? 'image' : 'file',
        name: detail.description || (type === 5 ? 'Log image' : 'Attachment'),
        url: String(detail.content),
        previewUrl: type === 5 ? String(detail.content) : null,
      });
    });
  return Object.freeze({
    id: String(record.logId ?? ''),
    plantId: String(record.plantId ?? ''),
    deviceId: String(record.subSysId ?? ''),
    deviceName: record.subSysName ?? 'Device',
    typeCode,
    typeLabel: typeCode === 0
      ? 'Manual input'
      : typeCode === 2
        ? 'Warning'
        : typeCode === 3
          ? 'Fault'
          : 'Running',
    typeTone: typeCode === 0
      ? 'manual'
      : typeCode === 2
        ? 'warning'
        : typeCode === 3
          ? 'fault'
          : 'running',
    message: record.content || record.title || '',
    title: record.title || '',
    createdAt: isoTime(record.createTime),
    status: finite(record.status),
    author: Object.freeze({
      id: String(record.createId ?? ''),
      name: record.createName || '',
      avatar: record.avatar || '',
    }),
    attachments: Object.freeze(attachments),
    detailAvailable: typeCode === 0,
    raw: Object.freeze({...record}),
  });
}

export function mapSystemLogPage(page = {}) {
  const records = Array.isArray(page.records) ? page.records : [];
  return Object.freeze({
    items: Object.freeze(records.map(mapSystemLog)),
    total: Number(page.total || records.length),
    current: Number(page.current || 1),
    size: Number(page.size || records.length),
    pages: Number(page.pages || 0),
  });
}

function initialsFor(name) {
  return String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map(part => part.charAt(0).toUpperCase())
    .join('') || '?';
}

function mapWorkOrderPerson(record = {}, prefix = 'creator') {
  const id = String(record[`${prefix}Id`] ?? '');
  const name = record[`${prefix}Name`] || 'Unknown user';
  return Object.freeze({
    id,
    name,
    email: record[`${prefix}Email`] || '',
    avatar: record[`${prefix}Avatar`] || '',
    initials: initialsFor(name),
  });
}

function mapWorkOrderAssociations(rows) {
  const associations = Array.isArray(rows) ? rows : [];
  const plant = associations.find(item => finite(item?.associationType) === 0) || null;
  const images = associations
    .filter(item => finite(item?.associationType) === 5 && item?.associationName)
    .map((item, index) => Object.freeze({
      id: `${index}`,
      kind: 'image',
      name: item.fileName || 'Ticket image',
      url: String(item.associationName),
      previewUrl: String(item.associationName),
    }));
  const files = associations
    .filter(item => finite(item?.associationType) === 6 && item?.associationName)
    .map((item, index) => Object.freeze({
      id: `${index}`,
      kind: 'file',
      name: item.fileName || 'Attachment',
      url: String(item.associationName),
      previewUrl: null,
    }));
  const mentionedUserIds = associations
    .filter(item => finite(item?.associationType) === 2)
    .map(item => String(item.associationId ?? ''))
    .filter(Boolean);
  const mentions = associations
    .filter(item => [2, 3].includes(finite(item?.associationType)))
    .map(item => Object.freeze({
      id: String(item.associationId ?? ''),
      type: finite(item.associationType),
      name: String(item.associationName ?? ''),
    }))
    .filter(item => item.id);
  return Object.freeze({
    plantId: String(plant?.associationId ?? ''),
    plantName: String(plant?.associationName ?? ''),
    attachments: Object.freeze([...images, ...files]),
    mentionedUserIds: Object.freeze([...new Set(mentionedUserIds)]),
    mentions: Object.freeze(mentions),
  });
}

export function mapWorkOrder(record = {}) {
  const associations = mapWorkOrderAssociations(record.associationList);
  return Object.freeze({
    id: String(record.workOrderId ?? ''),
    number: record.workOrderNumber
      ? (String(record.workOrderNumber).startsWith('NO.')
        ? String(record.workOrderNumber)
        : `NO.${record.workOrderNumber}`)
      : '',
    title: record.title || '',
    body: record.content || '',
    status: finite(record.status) === 0 ? 'ongoing' : 'closed',
    replyCount: Number(record.replyCount || 0),
    readCount: Number(record.readCount || 0),
    mentionedMe: Boolean(record.mentionedMe),
    createdByMe: Boolean(record.createdByMe),
    plantId: associations.plantId,
    plantName: associations.plantName,
    author: mapWorkOrderPerson(record),
    attachments: associations.attachments,
    mentionedUserIds: associations.mentionedUserIds,
    mentions: associations.mentions,
    createdAt: isoTime(record.createTime),
    updatedAt: isoTime(record.updateTime),
    lastReplyAt: isoTime(record.lastReplyTime),
    raw: Object.freeze({...record}),
  });
}

export function mapWorkOrderPage(page = {}) {
  const records = Array.isArray(page.records) ? page.records : [];
  return Object.freeze({
    items: Object.freeze(records.map(mapWorkOrder)),
    total: Number(page.total || records.length),
    current: Number(page.current || 1),
    size: Number(page.size || records.length),
    pages: Number(page.pages || 0),
  });
}

export function mapWorkOrderReply(record = {}) {
  const associations = mapWorkOrderAssociations(record.associationList);
  return Object.freeze({
    id: String(record.workOrderReplyId ?? ''),
    workOrderId: String(record.workOrderId ?? ''),
    parentId: record.replyParentId ? String(record.replyParentId) : null,
    replyToId: record.replyParentId ? String(record.replyParentId) : null,
    replyUserId: record.replyUserId ? String(record.replyUserId) : null,
    replyUserName: record.replyUserName || '',
    body: record.replyContent || '',
    removed: Boolean(record.removed),
    author: mapWorkOrderPerson(record),
    attachments: associations.attachments,
    mentionedUserIds: associations.mentionedUserIds,
    mentions: associations.mentions,
    createdAt: isoTime(record.createTime),
    updatedAt: isoTime(record.updateTime),
    replies: Object.freeze(
      (Array.isArray(record.subReplyList) ? record.subReplyList : []).map(mapWorkOrderReply),
    ),
    raw: Object.freeze({...record}),
  });
}

export function mapWorkOrderReplyList(rows = []) {
  const mapped = (Array.isArray(rows) ? rows : []).map(mapWorkOrderReply);
  const flattened = [];
  const visit = (reply, rootId = null, replyToId = null) => {
    const {replies, ...comment} = reply;
    flattened.push(Object.freeze({
      ...comment,
      parentId: rootId,
      replyToId,
    }));
    for (const child of replies) {
      visit(child, rootId || reply.id, reply.id);
    }
  };
  for (const reply of mapped) visit(reply);
  return Object.freeze(flattened);
}

export function mapInverterStatistics(statistics = {}) {
  return Object.freeze({
    period: statistics.period ?? null,
    purchasedKwhFromGrid: finite(statistics.purchasedKwhFromGrid),
    injectedKwhToGrid: finite(statistics.injectedKwhToGrid),
    bmsDischargeKwh: finite(statistics.bmsDischargeKwh),
    bmsChargeKwh: finite(statistics.bmsChargeKwh),
    solarGenerationKwh: finite(statistics.solarGenerationKwh),
    loadConsumptionKwh: finite(statistics.loadConsumptionKwh),
    batToHomeKwh: finite(statistics.batToHomeKwh),
    batToGridKwh: finite(statistics.batToGridKwh),
    solarToHomeKwh: finite(statistics.solarToHomeKwh),
    solarToGridKwh: finite(statistics.solarToGridKwh),
    gridToHomeKwh: finite(statistics.gridToHomeKwh),
    gridPrice: finite(statistics.gridPrice),
    priceUnit: statistics.priceUnit ?? null,
    batToHomeCost: finite(statistics.batToHomeCost),
    batToGridCost: finite(statistics.batToGridCost),
    solarToHomeCost: finite(statistics.solarToHomeCost),
    solarToGridCost: finite(statistics.solarToGridCost),
    totalCost: finite(statistics.totalCost),
    newTotalCost: finite(statistics.newTotalCost),
    gridActivePower: finite(statistics.gridActivePower),
    loadActivePower: finite(statistics.loadActivePower),
    pvActivePower: finite(statistics.pvActivePower),
    raw: Object.freeze({...statistics}),
  });
}

export function mapInverterStatisticsList(rows = []) {
  return Object.freeze(
    (Array.isArray(rows) ? rows : []).map(mapInverterStatistics),
  );
}

export function mapBatteryStatistics(statistics = {}) {
  const trend = Array.isArray(statistics.totalChargeTrend)
    ? statistics.totalChargeTrend.map(value => finite(value) ?? 0)
    : [];
  return Object.freeze({
    totalChargeKwh: finite(statistics.totalCharge),
    totalDischargeKwh: finite(statistics.totalDischarge),
    totalChargeTrend: Object.freeze(trend),
    carbonDioxideKg: finite(statistics.dioxide),
    treesSaved: finite(statistics.trees),
    coalSavedKg: finite(statistics.carbons),
    raw: Object.freeze({...statistics}),
  });
}

export function mapHeaterStatistics(statistics = {}) {
  const kwh = value => {
    const wattHours = finite(value);
    return wattHours === null ? null : wattHours / 1000;
  };
  return Object.freeze({
    todaySolarKwh: kwh(statistics.threePhase24HSolarPower),
    todayGridKwh: kwh(statistics.threePhase24HGridPower),
    totalSolarKwh: kwh(statistics.threePhaseTotalSolarPower),
    totalGridKwh: kwh(statistics.threePhaseTotalGridPower),
    raw: Object.freeze({...statistics}),
  });
}
