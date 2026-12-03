const MINUTE = 60_000;

function modules(prefix, balanced, voltages) {
  return Array.from({length: voltages.length}, (_, index) => ({
    bmuIndex: index + 1,
    bmuSn: `${prefix}-BMU-${String(index + 1).padStart(2, '0')}`,
    voltage: voltages[index],
    isBalance: index < balanced,
  }));
}

export function createStubModuleBalanceStore({now = Date.now()} = {}) {
  let tasks = [
    {
      id: 'mb-2601',
      bcuSn: 'BCU-40K-0182-A',
      plantId: 'p02',
      plantName: 'Silvio Bräuer',
      triggerMode: 1,
      balanceTime: 2,
      planStatus: 0,
      createTime: now - 38 * MINUTE,
      endTime: null,
      operator: 'Carl Wang',
      modules: modules(
        'BCU-40K-0182-A',
        3,
        [3.326, 3.321, 3.329, 3.318, 3.324, 3.32],
      ),
    },
    {
      id: 'mb-2602',
      bcuSn: 'BCU-30K-0047-B',
      plantId: 'p03',
      plantName: 'Lipovec',
      triggerMode: 0,
      balanceTime: 4,
      planStatus: 0,
      createTime: now - 2 * 60 * MINUTE,
      endTime: null,
      operator: 'System',
      modules: modules(
        'BCU-30K-0047-B',
        1,
        [3.315, 3.327, 3.322, 3.319],
      ),
    },
    {
      id: 'mb-2508',
      bcuSn: 'BCU-40K-0164-A',
      plantId: 'p05',
      plantName: 'Weißfinger Winfried und Ines 164…',
      triggerMode: 1,
      balanceTime: 3,
      planStatus: 1,
      createTime: now - 2 * 24 * 60 * MINUTE,
      endTime: now - 46 * 60 * MINUTE,
      operator: 'Carl Wang',
      modules: modules(
        'BCU-40K-0164-A',
        6,
        [3.33, 3.328, 3.326, 3.329, 3.327, 3.325],
      ),
    },
    {
      id: 'mb-2417',
      bcuSn: 'BCU-30K-0091-C',
      plantId: 'p24',
      plantName: 'Haus am Park',
      triggerMode: 0,
      balanceTime: 6,
      planStatus: 2,
      createTime: now - 5 * 24 * 60 * MINUTE,
      endTime: now - 4 * 24 * 60 * MINUTE,
      operator: 'System',
      modules: [],
    },
  ];

  const copyTask = task => Object.freeze({
    ...task,
    status: task.planStatus === 0 ? 'ACTIVE' : 'FINISHED',
    modules: Object.freeze(task.modules.map(item => Object.freeze({...item}))),
  });

  return Object.freeze({
    listTasks() {
      const items = [...tasks]
        .sort((left, right) => (right.createTime || 0) - (left.createTime || 0))
        .map(copyTask);
      return Object.freeze({
        items: Object.freeze(items),
        total: items.length,
        current: 1,
        size: items.length,
        pages: items.length ? 1 : 0,
      });
    },

    getTask(planId) {
      const task = tasks.find(item => item.id === planId);
      return task ? copyTask(task) : null;
    },

    endTask(planId) {
      const task = tasks.find(item => item.id === planId);
      if (!task) return false;
      task.planStatus = 1;
      task.status = 'FINISHED';
      task.endTime = Date.now();
      return true;
    },

    getModules(sn) {
      const normalized = String(sn || 'STUB-BCU').trim() || 'STUB-BCU';
      return Object.freeze(Array.from({length: 2}, (_, clusterIndex) => {
        const bcuSn = `${normalized}-BCU-${String(clusterIndex + 1).padStart(2, '0')}`;
        return Object.freeze({
          bcuSn,
          modules: Object.freeze(Array.from({length: 6}, (_, moduleIndex) => Object.freeze({
            bmuIndex: moduleIndex + 1,
            bmuSn: `${bcuSn}-BMU-${String(moduleIndex + 1).padStart(2, '0')}`,
            voltage: Number((3.31 + ((clusterIndex * 7 + moduleIndex * 3) % 17) / 1000).toFixed(3)),
            isBalance: false,
          }))),
        });
      }));
    },

    createManualPlan(payload, {device = null, plant = null} = {}) {
      if (!Array.isArray(payload) || !payload.length) return false;
      const selectedClusters = payload.filter(cluster =>
        cluster?.activeBalanceSaveEvent?.activeBalanceDataList?.some(Boolean)
      );
      if (!selectedClusters.length) return false;
      const first = selectedClusters[0];
      const firstModules = modules(
        first.bcuSn,
        first.activeBalanceSaveEvent.activeBalanceDataList
          .filter(value => value === 1).length,
        first.activeBalanceSaveEvent.activeBalanceDataList.map((_, index) =>
          Number((3.31 + index / 1000).toFixed(3))
        ),
      );
      const selected = first.activeBalanceSaveEvent.activeBalanceDataList;
      tasks = [
        {
          id: `mb-${Date.now().toString(36)}`,
          bcuSn: first.bcuSn,
          plantId: plant?.id || plant?.plantId || '',
          plantName: plant?.name || plant?.plantName || '?',
          triggerMode: 1,
          balanceTime: Math.max(
            1,
            Number(first.activeBalanceSaveEvent.activeBalanceHourList.find(Boolean)) || 1,
          ),
          planStatus: 0,
          createTime: Date.now(),
          endTime: null,
          operator: 'Current user',
          modules: firstModules.map((module, index) => ({
            ...module,
            isBalance: selected[index] === 1,
          })),
          deviceSn: device?.serial || null,
        },
        ...tasks,
      ];
      return true;
    },
  });
}
