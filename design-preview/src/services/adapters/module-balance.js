function finiteNumber(value) {
  if (value === null || value === undefined || value === '') return null;
  return Number.isFinite(Number(value)) ? Number(value) : null;
}

function timestamp(value) {
  const parsed = finiteNumber(value);
  return parsed && parsed > 0 ? parsed : null;
}

function planStatus(value) {
  return finiteNumber(value) ?? null;
}

function taskStatus(value) {
  return planStatus(value) === 0 ? 'ACTIVE' : 'FINISHED';
}

function identity(task = {}) {
  return String(task.autoBalancePlanId ?? task.taskId ?? task.id ?? '');
}

function mapModule(module = {}) {
  return Object.freeze({
    bmuIndex: finiteNumber(module.bmuIndex),
    bmuSn: module.bmuSn ?? null,
    voltage: finiteNumber(module.voltage),
    isBalance: Boolean(module.isBalance),
  });
}

export function mapModuleBalanceCluster(cluster = {}) {
  const modules = Array.isArray(cluster.moduleBalanceDetailVoList)
    ? cluster.moduleBalanceDetailVoList.map(mapModule)
    : [];
  return Object.freeze({
    bcuSn: cluster.bcuSn ?? null,
    modules: Object.freeze(modules),
    raw: Object.freeze({ ...cluster }),
  });
}

export function mapModuleBalanceClusters(payload = []) {
  const rows = Array.isArray(payload) ? payload : [];
  return Object.freeze(rows.map(mapModuleBalanceCluster));
}

export function mapModuleBalanceTask(task = {}) {
  return Object.freeze({
    id: identity(task),
    autoBalancePlanId: String(task.autoBalancePlanId ?? ''),
    bcuSn: task.bcuSn ?? null,
    plantId: String(task.plantId ?? ''),
    plantName: task.plantName || '?',
    triggerMode: finiteNumber(task.triggerMode),
    balanceTime: finiteNumber(task.balanceTime),
    planStatus: planStatus(task.planStatus),
    status: taskStatus(task.planStatus),
    createTime: timestamp(task.createTime),
    endTime: timestamp(task.endTime),
    operator: task.createName || null,
    modules: Object.freeze([]),
    raw: Object.freeze({...task}),
  });
}

export function mapModuleBalanceTaskPage(page = {}) {
  const records = Array.isArray(page?.records) ? page.records : [];
  return Object.freeze({
    items: Object.freeze(records.map(mapModuleBalanceTask)),
    total: Number(page?.total || records.length),
    current: Number(page?.current || 1),
    size: Number(page?.size || records.length),
    pages: Number(page?.pages || 0),
  });
}

export function mapModuleBalanceTaskDetail(detail = {}) {
  const modules = Array.isArray(detail.moduleBalanceDetailVoList)
    ? detail.moduleBalanceDetailVoList.map(mapModule)
    : [];
  return Object.freeze({
    id: identity(detail),
    bcuSn: detail.bcuSn ?? null,
    plantId: detail.plantId ? String(detail.plantId) : null,
    plantName: detail.plantName || null,
    triggerMode: finiteNumber(detail.triggerMode),
    balanceTime: finiteNumber(detail.balanceTime),
    planStatus: planStatus(detail.planStatus),
    status: taskStatus(detail.planStatus),
    createTime: timestamp(detail.createTime),
    endTime: timestamp(detail.endTime),
    operator: detail.createName || null,
    modules: Object.freeze(modules),
    raw: Object.freeze({...detail}),
  });
}
