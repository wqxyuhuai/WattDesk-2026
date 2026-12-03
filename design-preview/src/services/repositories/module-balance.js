import {
  mapModuleBalanceClusters,
  mapModuleBalanceTaskDetail,
  mapModuleBalanceTaskPage,
} from '../adapters/module-balance.js';

function requireClient(client) {
  if (!client) throw new Error('Live Module balance data requires an API client.');
  return client;
}

function isServiceUnavailable(error) {
  return error?.kind === 'network' ||
    error?.code === 'NETWORK_ERROR' ||
    error?.code === 'API_PROXY_UNAVAILABLE';
}

export function createModuleBalanceRepository({
  client = null,
  stub = null,
} = {}) {
  const live = Boolean(client?.config?.live);
  if (!live && !stub) throw new Error('Stub Module balance data requires a local store.');

  return Object.freeze({
    source: live ? client.config.source : 'stub',
    hasSession: () => !live || Boolean(client.hasSession?.()),
    ensureSession: () => !live || Boolean(client.ensureDevSession?.()),

    async getAccess() {
      if (!live) {
        return Object.freeze({
          canOpen: true,
          canRead: true,
          canInspect: true,
          canWrite: true,
        });
      }
      const current = await requireClient(client).get('/user/current');
      const userId = current?.userId;
      if (!userId) return Object.freeze({canRead: false, canWrite: false});
      const rows = await requireClient(client).get(
        `/permit/list/${encodeURIComponent(userId)}`,
      );
      const granted = name => (Array.isArray(rows) ? rows : [])
        .some(row => row?.name === name && row?.isGranted === true);
      return Object.freeze({
        canOpen: granted('view/battery_module_balance_page'),
        canInspect: granted('Module_balance_read'),
        canRead: granted('Module_balance_read') ||
          granted('view/battery_module_balance_page'),
        canWrite: granted('Module_balance_set'),
      });
    },

    async listTasks({size = 100000, sn = '', allowFallback = false} = {}) {
      if (!live) return stub.listTasks();
      const body = {
        current: 1,
        size,
        planType: 0,
        ...(sn ? {sn} : {}),
      };
      try {
        return mapModuleBalanceTaskPage(
          await requireClient(client).post('/ops/autoBalancePlan/list', body),
        );
      } catch (error) {
        if (!allowFallback || !stub || !isServiceUnavailable(error)) throw error;
        const page = stub.listTasks();
        return Object.freeze({
          ...page,
          fallback: true,
          fallbackReason: error?.message || 'The test API could not be reached.',
        });
      }
    },

    async getTask(planId, {allowFallback = false} = {}) {
      if (!live) return stub.getTask(planId);
      try {
        return mapModuleBalanceTaskDetail(await requireClient(client).get(
          `/ops/autoBalancePlan/detail/${encodeURIComponent(planId)}`,
        ));
      } catch (error) {
        if (!allowFallback || !stub || !isServiceUnavailable(error)) throw error;
        return stub.getTask(planId);
      }
    },

    async endTask(planId) {
      if (!live) return stub.endTask(planId);
      const result = await requireClient(client).get(
        `/ops/autoBalancePlan/stop/${encodeURIComponent(planId)}`,
      );
      return Boolean(result);
    },

    async getModules(sn) {
      if (!live) return stub.getModules(sn);
      return mapModuleBalanceClusters(await requireClient(client).get(
        `/ops/autoBalancePlan/module/info/${encodeURIComponent(sn)}`,
      ));
    },

    async createManualPlan(clusters, context = {}) {
      if (!live) return stub.createManualPlan(clusters, context);
      const result = await requireClient(client).post(
        '/ops/autoBalancePlan/multi/manual',
        clusters,
      );
      return Boolean(result);
    },
  });
}
