function finiteNumber(value) {
  if (value === null || value === undefined || value === '') return null;
  return Number.isFinite(Number(value)) ? Number(value) : null;
}

function timestamp(value) {
  const parsed = finiteNumber(value);
  return parsed && parsed > 0 ? parsed : null;
}

function normalizeStatus(value) {
  const status = String(value || '').trim().toUpperCase();
  return status || null;
}

export function mapBalanceTask(task = {}) {
  const successCount = finiteNumber(task.successCount) ?? 0;
  const failureCount = finiteNumber(task.failureCount) ?? 0;
  return Object.freeze({
    id: String(task.taskId ?? ''),
    subSysId: String(task.subSysId ?? ''),
    bauSn: task.bauSn ?? null,
    bcuSn: task.bcuSn ?? null,
    productSn: task.productSn ?? null,
    successCount,
    failureCount,
    completedCycles: successCount + failureCount,
    targetCount: finiteNumber(task.targetCount),
    status: normalizeStatus(task.taskStatus),
    createTime: timestamp(task.createTime),
    endTime: timestamp(task.endTime),
    plantId: String(task.plantId ?? ''),
    plantName: task.plantName || '?',
    raw: Object.freeze({...task}),
  });
}

export function mapBalanceTaskPage(page = {}) {
  const records = Array.isArray(page?.records) ? page.records : [];
  return Object.freeze({
    items: Object.freeze(records.map(mapBalanceTask)),
    total: Number(page?.total || records.length),
    current: Number(page?.current || 1),
    size: Number(page?.size || records.length),
    pages: Number(page?.pages || 0),
  });
}

function mapCell(cell = {}) {
  const cells = Array.isArray(cell.balanceList) ? cell.balanceList.map(Boolean) : [];
  return Object.freeze({
    bmuIndex: finiteNumber(cell.bmuIndex),
    bmuSn: cell.bmuSn ?? null,
    productSn: cell.productSn ?? null,
    cellCount: finiteNumber(cell.cellCount) ?? cells.length,
    cells: Object.freeze(cells),
    balancedCount: cells.filter(Boolean).length,
  });
}

export function mapBalanceCellConfiguration(payload = []) {
  const clusters = Array.isArray(payload) ? payload : [];
  return Object.freeze(clusters.map((cluster, clusterIndex) => {
    const cells = Array.isArray(cluster?.batteryCellVoList)
      ? cluster.batteryCellVoList
      : [];
    const normalizedCells = cells
      .map((cell, cellIndex) => {
        const cellCount = finiteNumber(cell?.cellCount) ?? 0;
        return {
          bmuIndex: finiteNumber(cell?.bmuIndex) ?? cellIndex + 1,
          bmuSn: cell?.bmuSn ?? null,
          cellCount,
          balanceData: Array.from({ length: cellCount }, () => 0),
        };
      })
      .filter(cell => cell.cellCount > 0);
    if (!normalizedCells.length) return null;
    return Object.freeze({
      id: `cluster-${clusterIndex + 1}`,
      bcuSn: cluster?.bcuSn ?? null,
      bcuIndex: finiteNumber(cluster?.bcuIndex) ?? clusterIndex + 1,
      cells: Object.freeze(normalizedCells.map(cell => Object.freeze({
        ...cell,
        balanceData: Object.freeze(cell.balanceData),
      }))),
    });
  }).filter(Boolean));
}

function mapCellGroups(detail = {}) {
  if (Array.isArray(detail.balanceCellVoList)) {
    const cells = detail.balanceCellVoList
      .map(mapCell)
      .filter(cell => cell.cellCount > 0);
    if (!cells.length) return Object.freeze([]);
    return Object.freeze([Object.freeze({
      bcuSn: null,
      bcuIndex: null,
      cells: Object.freeze(cells),
    })]);
  }
  const clusters = Array.isArray(detail.multiBalanceCellVoList)
    ? detail.multiBalanceCellVoList
    : [];
  return Object.freeze(clusters
    .map(cluster => {
      const cells = (Array.isArray(cluster?.batteryCellVoList)
        ? cluster.batteryCellVoList
        : [])
        .map(mapCell)
        .filter(cell => cell.cellCount > 0);
      if (!cells.length) return null;
      return Object.freeze({
        bcuSn: cluster?.bcuSn ?? null,
        bcuIndex: finiteNumber(cluster?.bcuIndex),
        cells: Object.freeze(cells),
      });
    })
    .filter(Boolean));
}

function mapSubtask(item = {}) {
  return Object.freeze({
    status: normalizeStatus(item.displayStatus),
    startTime: timestamp(item.startTime),
    endTime: timestamp(item.endTime),
  });
}

export function mapBalanceTaskDetail(detail = {}) {
  const successCount = finiteNumber(detail.successCount) ?? 0;
  const failureCount = finiteNumber(detail.failureCount) ?? 0;
  return Object.freeze({
    successCount,
    failureCount,
    completedCycles: successCount + failureCount,
    targetCount: finiteNumber(detail.targetCount),
    createTime: timestamp(detail.createTime),
    operator: detail.operator || null,
    status: normalizeStatus(detail.taskStatus),
    cellGroups: mapCellGroups(detail),
    subtasks: Object.freeze(
      (Array.isArray(detail.subTaskVoList) ? detail.subTaskVoList : []).map(mapSubtask),
    ),
    raw: Object.freeze({...detail}),
  });
}
