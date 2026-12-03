import {
  mapBalanceCellConfiguration,
  mapBalanceTaskDetail,
  mapBalanceTaskPage,
} from '../adapters/cell-balance.js';

const VALID_STATUSES = new Set(['PAUSE', 'RESTART', 'CANCEL']);

function requireClient(client) {
  if (!client) throw new Error('Live Cell balance data requires an API client.');
  return client;
}

export function createCellBalanceRepository({
  client = null,
  stub = null,
} = {}) {
  const live = Boolean(client?.config?.live);
  if (!live && !stub) throw new Error('Stub Cell balance data requires a local store.');
  let accessCache = null;
  let accessRequest = null;

  return Object.freeze({
    source: live ? client.config.source : 'stub',
    hasSession: () => !live || Boolean(client.hasSession?.()),
    ensureSession: () => !live || Boolean(client.ensureDevSession?.()),

    async getAccess() {
      if (!live) {
        return Object.freeze({
          canView: true,
          canRead: true,
          canWrite: true,
        });
      }
      if (accessCache) return accessCache;
      if (!accessRequest) {
        accessRequest = (async () => {
          const current = await requireClient(client).get('/user/current');
          const userId = current?.userId;
          if (!userId) {
            return Object.freeze({
              canView: false,
              canRead: false,
              canWrite: false,
            });
          }
          const rows = await requireClient(client).get(
            `/permit/list/${encodeURIComponent(userId)}`,
          );
          const granted = name => (Array.isArray(rows) ? rows : [])
            .some(row => row?.name === name && row?.isGranted === true);
          return Object.freeze({
            canView: granted('view/battery_cell_balance_page'),
            canRead: granted('Cell_balance_read'),
            canWrite: granted('Cell_balance_set'),
          });
        })()
          .then(access => {
            accessCache = access;
            return access;
          })
          .finally(() => {
            accessRequest = null;
          });
      }
      return accessRequest;
    },

    async listTasks({ongoing, size = 100000, subSysId = ''} = {}) {
      if (!live) return stub.listTasks({ongoing, subSysId});
      const body = {
        current: 1,
        size,
        ...(typeof ongoing === 'boolean' ? {ongoing} : {}),
        ...(subSysId ? {subSysId} : {}),
      };
      return mapBalanceTaskPage(
        await requireClient(client).post('/balance/task/page', body),
      );
    },

    async getTask(taskId) {
      if (!live) return stub.getTask(taskId);
      return mapBalanceTaskDetail(await requireClient(client).get(
        `/balance/task/detail/${encodeURIComponent(taskId)}`,
      ));
    },

    async getCellConfiguration(subSysId) {
      if (!live) return stub.getCellConfiguration(subSysId);
      return mapBalanceCellConfiguration(await requireClient(client).get(
        `/balance/task/multi/cell/info/${encodeURIComponent(subSysId)}`,
      ));
    },

    async createTasks(tasks, context = {}) {
      if (!Array.isArray(tasks) || !tasks.length) {
        throw new Error('At least one selected cell cluster is required.');
      }
      if (!live) return stub.createTasks(tasks, context);
      const result = await requireClient(client).post('/balance/task/multi', tasks);
      return Boolean(result);
    },

    async updateTaskStatus(taskId, opTargetStatus) {
      const status = String(opTargetStatus || '').trim().toUpperCase();
      if (!VALID_STATUSES.has(status)) {
        throw new Error(`Unsupported balance task status: ${status || 'empty'}`);
      }
      if (!live) return stub.updateTaskStatus(taskId, status);
      const result = await requireClient(client).put('/balance/task', {
        taskId,
        opTargetStatus: status,
      });
      return Boolean(result);
    },
  });
}
