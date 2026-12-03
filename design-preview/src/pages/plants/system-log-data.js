const TYPE_META = Object.freeze({
  0: {label: "Manual input", tone: "manual"},
  1: {label: "Running", tone: "running"},
  2: {label: "Warning", tone: "warning"},
  3: {label: "Fault", tone: "fault"},
});

function hash(value) {
  return [...String(value)].reduce((total, char) => ((total * 31) + char.charCodeAt(0)) >>> 0, 7);
}

function stableTime(plantId, index) {
  const base = Date.UTC(2026, 11, 2, 2, 20, 0);
  return base - ((hash(plantId) % 37) * 60_000) - (index * 17 * 60_000);
}

function recordsFor(plantId) {
  const seed = hash(plantId);
  const devices = [
    {id: `${plantId}-inverter`, name: "iHybrid"},
    {id: `${plantId}-battery`, name: "iStorage-G3"},
  ];
  const templates = [
    {
      type: 0,
      title: "Site maintenance visit",
      content: "Completed the planned inspection and verified that the inverter and battery communication were stable after the service visit.",
      createName: "Carl Wang",
    },
    {
      type: 2,
      title: null,
      content: "Grid voltage briefly exceeded the configured warning threshold.",
      createName: null,
    },
    {
      type: 3,
      title: null,
      content: "Inverter communication was interrupted and recovered automatically.",
      createName: null,
    },
    {type: 1, title: null, content: "Inverter online", createName: null},
    {type: 1, title: null, content: "Battery online", createName: null},
    {type: 1, title: null, content: "Real-time stream restored", createName: null},
  ];
  return Array.from({length: 124}, (_, index) => {
    const template = templates[(index + seed) % templates.length];
    const device = devices[index % devices.length];
    const createdAt = stableTime(plantId, index);
    const details = template.type === 0
      ? [
        {type: 2, content: "Carl Wang", description: "Mentioned user"},
        {type: 3, content: "Wattsonic Technology", description: "Mentioned company"},
      ]
      : null;
    return Object.freeze({
      logId: `stub-log-${plantId}-${index + 1}`,
      plantId,
      subSysId: device.id,
      subSysName: `${device.name}${index % 3 === 0 ? "-1" : ""}`,
      sn: null,
      type: template.type,
      title: template.title,
      content: template.content,
      status: 1,
      createId: template.createName ? "stub-user-carl" : null,
      createName: template.createName,
      avatar: null,
      hasImageFlag: false,
      hasFileFlag: false,
      createTime: createdAt,
      logDetailList: details,
    });
  });
}

function toDto(record) {
  const meta = TYPE_META[record.type] || TYPE_META[1];
  const details = Array.isArray(record.logDetailList) ? record.logDetailList : [];
  const attachments = details
    .filter(detail => [5, 6].includes(Number(detail?.type)) && detail?.content)
    .map((detail, index) => Object.freeze({
      id: `${record.logId}-attachment-${index}`,
      kind: Number(detail.type) === 5 ? "image" : "file",
      name: detail.description || (Number(detail.type) === 5 ? "Log image" : "Attachment"),
      url: String(detail.content),
      previewUrl: Number(detail.type) === 5 ? String(detail.content) : null,
    }));
  return Object.freeze({
    id: String(record.logId),
    plantId: String(record.plantId),
    deviceId: String(record.subSysId || ""),
    deviceName: record.subSysName || "Device",
    typeCode: Number(record.type),
    typeLabel: meta.label,
    typeTone: meta.tone,
    status: Number(record.status),
    title: record.title || "",
    message: record.content || record.title || "",
    createdAt: Number.isFinite(Number(record.createTime))
      ? new Date(Number(record.createTime)).toISOString()
      : null,
    author: Object.freeze({
      id: String(record.createId || ""),
      name: record.createName || "",
      avatar: record.avatar || "",
    }),
    attachments: Object.freeze(attachments),
    detailAvailable: Number(record.type) === 0,
    raw: Object.freeze({...record}),
  });
}

const recordCache = new Map();
const recordIndex = new Map();

function records(plantId) {
  const key = String(plantId || "");
  if (!recordCache.has(key)) {
    const next = recordsFor(key);
    recordCache.set(key, next);
    for (const record of next) recordIndex.set(record.logId, record);
  }
  return recordCache.get(key);
}

export function systemLogItemsForPlant(plantId, {size = 8} = {}) {
  return Object.freeze(records(plantId).slice(0, size).map(toDto));
}

export function createStubSystemLogStore() {
  return Object.freeze({
    listSystemLogs(plantId, {
      current = 1,
      size = 50,
      subsystemId = "",
      types = [],
      content = "",
      startTime = null,
    } = {}) {
      const query = String(content || "").trim().toLocaleLowerCase();
      const allowedTypes = new Set((types || []).map(Number));
      const filtered = records(plantId).filter(record => {
        if (subsystemId && record.subSysId !== subsystemId) return false;
        if (allowedTypes.size && !allowedTypes.has(Number(record.type))) return false;
        if (startTime && Number(record.createTime) < Number(startTime)) return false;
        if (query && !`${record.subSysName} ${record.title || ""} ${record.content || ""}`
          .toLocaleLowerCase().includes(query)) return false;
        return true;
      });
      const offset = Math.max(0, (Number(current) - 1) * Number(size));
      const slice = filtered.slice(offset, offset + Number(size));
      return Object.freeze({
        items: Object.freeze(slice.map(toDto)),
        total: filtered.length,
        current: Number(current),
        size: Number(size),
        pages: Math.max(1, Math.ceil(filtered.length / Number(size))),
      });
    },
    getSystemLog(logId) {
      const record = recordIndex.get(String(logId));
      return record ? toDto(record) : null;
    },
    createSystemLog({
      plantId,
      subSysId,
      deviceName,
      title,
      content,
      authorName = "Carl Wang",
    }) {
      const plantRecords = records(plantId);
      const record = Object.freeze({
        logId: `stub-log-${plantId}-${Date.now()}`,
        plantId,
        subSysId,
        subSysName: deviceName,
        sn: null,
        type: 0,
        title,
        content,
        status: 1,
        createId: "stub-user-carl",
        createName: authorName,
        avatar: null,
        hasImageFlag: false,
        hasFileFlag: false,
        createTime: Date.now(),
        logDetailList: null,
      });
      plantRecords.unshift(record);
      recordIndex.set(record.logId, record);
      return toDto(record);
    },
    updateSystemLog({
      plantLogId,
      plantId,
      subSysId,
      deviceName,
      title,
      content,
    }) {
      const plantRecords = records(plantId);
      const index = plantRecords.findIndex(record => record.logId === plantLogId);
      if (index < 0) return null;
      const previous = plantRecords[index];
      const record = Object.freeze({
        ...previous,
        subSysId,
        subSysName: deviceName || previous.subSysName,
        title,
        content,
      });
      plantRecords[index] = record;
      recordIndex.set(record.logId, record);
      return toDto(record);
    },
    deleteSystemLog(logId) {
      const record = recordIndex.get(String(logId));
      if (!record) return false;
      const plantRecords = records(record.plantId);
      const index = plantRecords.findIndex(item => item.logId === record.logId);
      if (index >= 0) plantRecords.splice(index, 1);
      recordIndex.delete(record.logId);
      return true;
    },
  });
}
