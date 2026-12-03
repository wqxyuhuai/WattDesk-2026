const MINUTE = 60_000;

function cellSn(prefix, index) {
  return `${prefix}-${String(index).padStart(3, '0')}`;
}

function cellGroup(bcuSn, bcuIndex, cells) {
  return {
    bcuSn,
    bcuIndex,
    cells: cells.map(cell => ({
      bmuIndex: cell.index,
      bmuSn: cellSn(`BMU-${bcuIndex}`, cell.index),
      productSn: null,
      cellCount: cell.cells.length,
      cells: cell.cells,
    })),
  };
}

function pattern(size, balanced) {
  return Array.from({length: size}, (_, index) => index < balanced ? 1 : 0);
}

function subtasks(count, {now, intervalMinutes = 8, unfinished = false}) {
  return Array.from({length: count}, (_, index) => {
    const startTime = now - (count - index) * intervalMinutes * MINUTE;
    return {
      status: index === count - 1 && unfinished ? 'PROCESSING' : 'COMPLETED',
      startTime,
      endTime: index === count - 1 && unfinished ? null : startTime + intervalMinutes * MINUTE,
    };
  });
}

export function createStubCellBalanceStore({now = Date.now()} = {}) {
  const configurations = new Map();
  let createdTaskIndex = 0;
  const tasks = [
    {
      id: 'cb-2601',
      bauSn: 'BAU-40K-0182',
      bcuSn: 'BCU-40K-0182-A',
      productSn: 'BMS-40K-0182',
      subSysId: 'stub-bms-p02',
      successCount: 17,
      failureCount: 1,
      targetCount: 50,
      status: 'PROCESSING',
      createTime: now - 42 * MINUTE,
      endTime: null,
      plantId: 'p02',
      plantName: 'Silvio Bräuer',
      operator: 'Carl Wang',
      cellGroups: [
        cellGroup('BCU-40K-0182-A', 1, [
          {index: 1, cells: pattern(24, 18)},
          {index: 2, cells: pattern(24, 14)},
        ]),
      ],
      subtasks: subtasks(18, {now, unfinished: true}),
    },
    {
      id: 'cb-2602',
      bauSn: 'BAU-30K-0047',
      bcuSn: 'BCU-30K-0047-B',
      productSn: 'BMS-30K-0047',
      subSysId: 'stub-bms-p03',
      successCount: 6,
      failureCount: 1,
      targetCount: 20,
      status: 'PAUSE',
      createTime: now - 3 * 60 * MINUTE - 15 * MINUTE,
      endTime: null,
      plantId: 'p03',
      plantName: 'Lipovec',
      operator: 'Mia Schneider',
      cellGroups: [
        cellGroup('BCU-30K-0047-A', 1, [
          {index: 1, cells: pattern(24, 9)},
          {index: 2, cells: pattern(24, 6)},
        ]),
        cellGroup('BCU-30K-0047-B', 2, [
          {index: 1, cells: pattern(24, 4)},
          {index: 2, cells: pattern(24, 2)},
        ]),
      ],
      subtasks: subtasks(7, {now, intervalMinutes: 16, unfinished: true}),
    },
    {
      id: 'cb-2508',
      bauSn: 'BAU-40K-0164',
      bcuSn: 'BCU-40K-0164-A',
      productSn: 'BMS-40K-0164',
      subSysId: 'stub-bms-p05',
      successCount: 30,
      failureCount: 0,
      targetCount: 30,
      status: 'COMPLETED',
      createTime: now - 2 * 24 * 60 * MINUTE,
      endTime: now - 46 * 60 * MINUTE,
      plantId: 'p05',
      plantName: 'Weißfinger Winfried und Ines 164…',
      operator: 'Carl Wang',
      cellGroups: [
        cellGroup('BCU-40K-0164-A', 1, [
          {index: 1, cells: pattern(24, 24)},
          {index: 2, cells: pattern(24, 24)},
        ]),
      ],
      subtasks: subtasks(30, {now: now - 46 * 60 * MINUTE, intervalMinutes: 8}),
    },
    {
      id: 'cb-2417',
      bauSn: 'BAU-30K-0091',
      bcuSn: 'BCU-30K-0091-C',
      productSn: 'BMS-30K-0091',
      subSysId: 'stub-bms-p24',
      successCount: 42,
      failureCount: 0,
      targetCount: 100,
      status: 'CANCEL',
      createTime: now - 5 * 24 * 60 * MINUTE,
      endTime: now - 4 * 24 * 60 * MINUTE,
      plantId: 'p24',
      plantName: 'Haus am Park',
      operator: 'Mia Schneider',
      cellGroups: [
        cellGroup('BCU-30K-0091-A', 1, [
          {index: 1, cells: pattern(24, 12)},
          {index: 2, cells: pattern(24, 9)},
        ]),
        cellGroup('BCU-30K-0091-B', 2, [
          {index: 1, cells: pattern(24, 7)},
          {index: 2, cells: pattern(24, 5)},
        ]),
      ],
      subtasks: subtasks(42, {now: now - 4 * 24 * 60 * MINUTE, intervalMinutes: 12}),
    },
    {
      id: 'cb-2394',
      bauSn: 'BAU-20K-0032',
      bcuSn: 'BCU-20K-0032-A',
      productSn: 'BMS-20K-0032',
      subSysId: 'stub-bms-p25',
      successCount: 10,
      failureCount: 1,
      targetCount: 12,
      status: 'COMPLETED',
      createTime: now - 8 * 24 * 60 * MINUTE,
      endTime: now - 7 * 24 * 60 * MINUTE,
      plantId: 'p25',
      plantName: 'Wärmeverbund Nord',
      operator: 'Carl Wang',
      cellGroups: [
        cellGroup('BCU-20K-0032-A', 1, [
          {index: 1, cells: pattern(24, 24)},
          {index: 2, cells: pattern(24, 23)},
        ]),
      ],
      subtasks: subtasks(11, {now: now - 7 * 24 * 60 * MINUTE, intervalMinutes: 20}),
    },
  ];
  const ongoingStatuses = new Set(['PROCESSING', 'PAUSE']);

  const details = task => ({
    successCount: task.successCount,
    failureCount: task.failureCount,
    targetCount: task.targetCount,
    createTime: task.createTime,
    operator: task.operator,
    status: task.status,
    cellGroups: task.cellGroups,
    subtasks: task.subtasks,
  });

  return Object.freeze({
    listTasks({ongoing, subSysId = ''} = {}) {
      const items = tasks
        .filter(task =>
          typeof ongoing !== 'boolean' ||
          ongoingStatuses.has(task.status) === ongoing
        )
        .filter(task => !subSysId || task.subSysId === subSysId)
        .sort((left, right) => (right.createTime || 0) - (left.createTime || 0));
      return Object.freeze({
        items: Object.freeze(items.map(task => Object.freeze({...task}))),
        total: items.length,
        current: 1,
        size: items.length,
        pages: items.length ? 1 : 0,
      });
    },

    getTask(taskId) {
      const task = tasks.find(item => item.id === taskId);
      return task ? Object.freeze(details(task)) : null;
    },

    getCellConfiguration(subSysId = '') {
      const key = String(subSysId || 'stub-bms');
      if (!configurations.has(key)) {
        const clusterCount = 2;
        configurations.set(key, Object.freeze(Array.from(
          {length: clusterCount},
          (_, clusterIndex) => {
            const bcuSn = `STUB-${key.toUpperCase()}-BCU-${String(clusterIndex + 1).padStart(2, '0')}`;
            return Object.freeze({
              id: `cluster-${clusterIndex + 1}`,
              bcuSn,
              bcuIndex: clusterIndex + 1,
              cells: Object.freeze(Array.from({length: 6}, (_, cellIndex) => Object.freeze({
                bmuIndex: cellIndex + 1,
                bmuSn: `${bcuSn}-BMU-${String(cellIndex + 1).padStart(2, '0')}`,
                cellCount: 24,
                balanceData: Object.freeze(new Array(24).fill(0)),
              }))),
            });
          },
        )));
      }
      return configurations.get(key);
    },

    createTasks(payload = [], context = {}) {
      if (!Array.isArray(payload) || !payload.length) return false;
      const createdAt = Date.now();
      for (const cluster of payload) {
        const targetCount = Math.max(1, Number(cluster?.targetCount) || 1);
        const nestedBalanceList = Array.isArray(cluster?.nestedBalanceList)
          ? cluster.nestedBalanceList
          : [];
        tasks.unshift({
          id: `cb-manual-${createdAt.toString(36)}-${createdTaskIndex += 1}`,
          bauSn: context.device?.serial || null,
          bcuSn: cluster?.bcuSn || null,
          productSn: context.device?.serial || null,
          subSysId: String(context.device?.id || ''),
          successCount: 0,
          failureCount: 0,
          targetCount,
          status: 'PROCESSING',
          createTime: createdAt,
          endTime: null,
          plantId: context.plant?.id || '',
          plantName: context.plant?.name || '?',
          operator: 'Carl Wang',
          cellGroups: [{
            bcuSn: cluster?.bcuSn || null,
            bcuIndex: null,
            cells: nestedBalanceList.map((balanceData, cellIndex) => ({
              bmuIndex: cellIndex + 1,
              bmuSn: null,
              productSn: null,
              cellCount: balanceData.length,
              cells: balanceData.map(Boolean),
            })),
          }],
          subtasks: [],
        });
      }
      return true;
    },

    updateTaskStatus(taskId, status) {
      const task = tasks.find(item => item.id === taskId);
      if (!task) return null;
      if (status === 'PAUSE') task.status = 'PAUSE';
      else if (status === 'RESTART') task.status = 'PROCESSING';
      else if (status === 'CANCEL') {
        task.status = 'CANCEL';
        task.endTime = Date.now();
      }
      return true;
    },
  });
}
