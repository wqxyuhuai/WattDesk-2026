const fs = require('node:fs');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {envValue} = require('./env.cjs');

const root = path.resolve(__dirname, '..');
const rawBase = envValue('WATTDESK_TEST_API_BASE') || 'http://121.40.203.12:8888';
const apiBase = rawBase.endsWith('/') ? rawBase.slice(0, -1) : rawBase;
const username = envValue('WATTDESK_TEST_USERNAME');
const password = envValue('WATTDESK_TEST_PASSWORD');
const requestedPlantId = envValue('WATTDESK_TEST_PLANT_ID');
const requestedPageSize = Number(envValue('WATTDESK_API_CAPTURE_PAGE_SIZE') || 20);
const pageSize = Number.isFinite(requestedPageSize) && requestedPageSize > 0
  ? Math.min(2000, Math.floor(requestedPageSize))
  : 20;
const outputDir = path.resolve(
  envValue('WATTDESK_API_CAPTURE_DIR') || path.join(root, 'output', 'api-capture', 'test'),
);

const SECRET_KEY = /(?:password|passwd|access.?token|refresh.?token|authorization|cookie|secret)/i;

function redact(value, key = '') {
  if (SECRET_KEY.test(key)) return '<redacted>';
  if (Array.isArray(value)) return value.map(item => redact(item));
  if (!value || typeof value !== 'object') return value;
  return Object.fromEntries(
    Object.entries(value).map(([childKey, childValue]) => [childKey, redact(childValue, childKey)]),
  );
}

function findPlantArray(value) {
  if (Array.isArray(value)) return value;
  if (!value || typeof value !== 'object') return [];
  for (const key of ['records', 'items', 'list', 'rows', 'content']) {
    if (Array.isArray(value[key])) return value[key];
  }
  return [];
}

function plantIdOf(value) {
  if (!value || typeof value !== 'object') return '';
  return String(value.plantId ?? value.id ?? value.stationId ?? '');
}

async function main() {
  if (!username || !password) {
    console.log('API capture is ready, but live test credentials are not configured.');
    console.log('Set WATTDESK_TEST_USERNAME and WATTDESK_TEST_PASSWORD in the process environment');
    console.log('or in the ignored design-preview/.env.local file, then run: npm run capture:api');
    process.exitCode = 2;
    return;
  }

  const [{createApiConfig}, {createApiClient}] = await Promise.all([
    import(pathToFileURL(path.join(root, 'src/services/api-config.js'))),
    import(pathToFileURL(path.join(root, 'src/services/api-client.js'))),
  ]);

  const memory = new Map();
  const session = {
    getTokens() {
      return memory.get('tokens') || null;
    },
    setTokens(tokens) {
      memory.set('tokens', tokens);
      return tokens;
    },
    clear() {
      memory.delete('tokens');
    },
    hasSession() {
      return Boolean(memory.get('tokens')?.accessToken);
    },
  };
  const client = createApiClient({
    config: createApiConfig({source: 'test', apiBase}),
    session,
  });
  const captured = [];
  const summary = {
    profile: 'test',
    capturedAt: new Date().toISOString(),
    apiBase,
    requests: [],
    plantId: null,
  };

  async function capture(name, request, fileName = `${name}.json`) {
    const startedAt = Date.now();
    try {
      const data = await request();
      const body = redact(data);
      fs.writeFileSync(path.join(outputDir, fileName), JSON.stringify(body, null, 2));
      captured.push({name, data});
      summary.requests.push({name, ok: true, durationMs: Date.now() - startedAt});
      console.log(`${name}: captured`);
      return data;
    } catch (error) {
      summary.requests.push({
        name,
        ok: false,
        durationMs: Date.now() - startedAt,
        code: error?.code || 'ERROR',
        status: error?.status || 0,
        kind: error?.kind || 'unknown',
        message: error?.message || String(error),
      });
      console.error(`${name}: failed (${error?.code || error?.kind || 'ERROR'})`);
      return null;
    }
  }

  fs.mkdirSync(outputDir, {recursive: true});
  try {
    const tokens = await client.login(username, password);
    if (!tokens?.accessToken) throw new Error('Login returned no access token.');
    console.log('login: authenticated');

    const user = await capture('current-user', () => client.getCurrentUser());
    if (user?.userId) {
      await capture('permissions', () => client.get(`/permit/list/${user.userId}`));
    }
    const companyTree = await capture('company-tree', () => client.get('/company/tree'));
    const currentCompany = await capture('company-current', () => client.get('/company/current'));
    if (currentCompany?.companyId) {
      await capture('company-v2-current', () =>
        client.get('/company/v2', {query: {companyId: currentCompany.companyId}}),
      );
      await capture('company-users', () =>
        client.get('/user/v2/list', {query: {companyId: currentCompany.companyId}}),
      );
      await capture('company-visitors', () =>
        client.post(`/visitor/company/list/${currentCompany.companyId}`),
      );
    }
    const firstChildCompanyId = companyTree?.children?.[0]?.id;
    if (firstChildCompanyId) {
      await capture('company-v2-child', () =>
        client.get('/company/v2', {query: {companyId: firstChildCompanyId}}),
      );
    }
    await capture('company-relation', () => client.get('/company/relation'));
    await capture('company-groups', () => client.get('/v2/company/group'));
    if (user?.companyId) {
      await capture('modifiable-company-tree', () =>
        client.get(`/company/modifiable/tree/${user.companyId}`),
      );
    }

    const plantPage = await capture('plant-page', () =>
      client.post('/v2/plant/page', {current: 1, size: pageSize}),
    );
    await capture('focused-plant-page', () =>
      client.post('/v2/plant/page', {current: 1, size: pageSize, focus: true}),
    );
    const plantRows = findPlantArray(plantPage);
    const requestedLooksValid = /^\d+$/.test(requestedPlantId);
    const plantId = requestedLooksValid ? requestedPlantId : plantIdOf(plantRows[0]);
    summary.plantId = plantId || null;

    if (plantId) {
      await capture('plant-info', () => client.get(`/v2/plant/${plantId}`));
      await capture('plant-owners', () => client.get(`/owner/list/${plantId}`));
      await capture('plant-visitors', () => client.post(`/visitor/plant/list/${plantId}`));
      await capture('plant-runtime-info', () =>
        client.post('/v2/plant/runtimeInfo/ids', {plantIds: [plantId]}),
      );
      await capture('plant-overview', () =>
        client.get('/v2/plant/overview', {
          query: {plantId, offset: -new Date().getTimezoneOffset()},
        }),
      );
      const flatDevices = await capture('plant-device-list-flat', () =>
        client.get('/plant/subSys/list/flat', {query: {plantId}}),
      );
      const firstDevice = Array.isArray(flatDevices) ? flatDevices[0] : null;
      if (firstDevice?.productSn) {
        await capture('device-sn-lookup', () =>
          client.get(`/plant/product/sn/${firstDevice.productSn}`),
        );
      }
      if (firstDevice?.modelId) {
        await capture('device-firmware-latest', () =>
          client.get(`/upgPackage/latest/${firstDevice.modelId}`),
        );
      }
      const subsystems = await capture(
        'plant-subsystems',
        () => client.get(`/plant/subSys/${plantId}`),
      );
      const firstSubsystem = Array.isArray(subsystems)
        ? subsystems.find(item => Number(item?.type) === 3) || subsystems[0]
        : null;
      if (firstSubsystem?.subSysId) {
        await capture('subsystem-detail', () =>
          client.get(`/plant/subSys/detail/${firstSubsystem.subSysId}`),
        );
        if (Number(firstSubsystem.type) === 3) {
          const now = new Date();
          const date = [
            now.getFullYear(),
            String(now.getMonth() + 1).padStart(2, '0'),
            String(now.getDate()).padStart(2, '0'),
          ].join('/');
          await capture('inverter-daily-statistics', () =>
            client.post('/pcs/statistics/daily', {
              subSysId: firstSubsystem.subSysId,
              date,
            }),
          );
          await capture('inverter-total-statistics', () =>
            client.post('/pcs/statistics/total', {
              subSysId: firstSubsystem.subSysId,
            }),
          );
          const monthStart = `${now.getFullYear()}/${String(now.getMonth() + 1).padStart(2, '0')}/01`;
          const monthEnd = `${now.getFullYear()}/${String(now.getMonth() + 1).padStart(2, '0')}/${String(now.getDate()).padStart(2, '0')}`;
          await capture('inverter-month-statistics', () =>
            client.post('/pcs/statistics/aggregate/list', {
              subSysId: firstSubsystem.subSysId,
              aggregateUnit: 'DAY',
              startDate: monthStart,
              endDate: monthEnd,
            }),
          );
          await capture('inverter-year-statistics', () =>
            client.post('/pcs/statistics/aggregate/list', {
              subSysId: firstSubsystem.subSysId,
              aggregateUnit: 'MONTH',
              startDate: `${now.getFullYear()}/01/01`,
              endDate: `${now.getFullYear()}/12/31`,
            }),
          );
        }
      }
      await capture('plant-weather', () => client.get(`/weather/${plantId}`));
      await capture('plant-statistics', () => client.get('/plant/statistics/status/count'));
      await capture('home-cards', () => client.get('/plant/card'));
      await capture('ongoing-faults', () =>
        client.get('/plant/alarm/record/ongoing/list', {query: {plantId}}),
      );
      const closedFaultGroups = await capture('closed-fault-groups', () =>
        client.get('/plant/alarm/record/complete/group', {query: {plantId}}),
      );
      const firstClosedMonth = Array.isArray(closedFaultGroups) ? closedFaultGroups[0]?.month : '';
      if (firstClosedMonth) {
        await capture('closed-faults-first-month', () =>
          client.get('/plant/alarm/record/complete/month/list', {
            query: {plantId, month: firstClosedMonth},
          }),
        );
      }
      const systemLogs = await capture('system-logs', () =>
        client.post('/plant/log/page', {current: 1, size: 50, plantId}),
      );
      const firstLogId = systemLogs?.records?.[0]?.logId;
      if (firstLogId) {
        await capture('system-log-detail', () => client.get(`/plant/log/manual/${firstLogId}`));
      }
      const serviceTickets = await capture('service-tickets', () =>
        client.post('/workOrder/list', {current: 1, size: 8, plantId, status: 0}),
      );
      const firstTicketId = serviceTickets?.records?.[0]?.workOrderId;
      if (firstTicketId) {
        await capture('service-ticket-detail', () => client.get(`/workOrder/${firstTicketId}`));
        await capture('service-ticket-replies', () =>
          client.get(`/workOrder/reply/list/${firstTicketId}`, {
            query: {orderByTimeAsc: true},
          }),
        );
      }
      await capture('ticket-counts', () => client.get('/workOrder/count'));
    } else {
      summary.requests.push({
        name: 'plant-detail-capture',
        ok: false,
        reason: 'No plantId was returned by /v2/plant/page.',
      });
    }
  } finally {
    client.clearSession();
  }

  fs.writeFileSync(path.join(outputDir, 'summary.json'), JSON.stringify(summary, null, 2));
  console.log(`Captured ${summary.requests.filter(item => item.ok).length} read-only request(s).`);
  console.log(`Output: ${outputDir}`);
  console.log('No request was made to a write or device-control endpoint.');

  if (!summary.requests.some(item => item.ok)) process.exitCode = 1;
}

main().catch(error => {
  console.error(`API capture failed: ${error?.message || error}`);
  process.exitCode = 1;
});
