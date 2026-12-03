const assert = require('node:assert/strict');
const path = require('node:path');
const {pathToFileURL} = require('node:url');

const root = path.resolve(__dirname, '..');

async function main() {
  const adapters = await import(pathToFileURL(path.join(root, 'src/services/adapters/plants.js')));
  const operations = await import(
    pathToFileURL(path.join(root, 'src/services/adapters/operations.js'))
  );
  const {createPlantsRepository} = await import(
    pathToFileURL(path.join(root, 'src/services/repositories/plants.js'))
  );
  const timezones = await import(
    pathToFileURL(path.join(root, 'src/pages/plants/plant-timezone.js'))
  );
  const {buildLivePlantDetail} = await import(
    pathToFileURL(path.join(root, 'src/pages/plants/live-detail.js'))
  );
  const {readApiConfig} = await import(
    pathToFileURL(path.join(root, 'src/services/api-config.js'))
  );

  const fakeDocument = {
    querySelector(selector) {
      const metaName = /meta\[name="([^"]+)"\]/.exec(selector)?.[1];
      const values = {
        'wattdesk-data-source': 'test',
        'wattdesk-api-base': '/api/test',
        'wattdesk-api-timeout-ms': '20000',
      };
      return {getAttribute: () => values[metaName] || ''};
    },
  };
  const testSourceStorage = {
    getItem: () => 'test',
    setItem: () => {},
  };
  const standaloneConfig = readApiConfig(
    fakeDocument,
    {pathname: '/settings', search: '', hostname: '127.0.0.1'},
    testSourceStorage,
    {getItem: () => '', setItem: () => {}, removeItem: () => {}},
  );
  assert.equal(standaloneConfig.source, 'stub', 'standalone settings ignore a persisted live data source');
  assert.equal(standaloneConfig.live, false, 'standalone settings stay on the bundled fixture data');

  const page = adapters.mapPlantPage({
    records: [{
      plantId: '900001',
      plantName: 'Synthetic Plant',
      plantType: 5,
      software: 'V1.2.3',
      sn: 'SYNTHETIC-SN',
      plantPower: {
        batChargePower: 1.1,
        batDischargePower: -0.5,
        wmPower: 0.2,
        pcsPower: 0.8,
      },
      comStatus: 2,
      runningStatus: 1,
      lastUpdateTime: 1_764_000_000_000,
      focus: true,
      plantProductType: 'Inverter/BMS',
    }],
    total: 1,
    current: 1,
    size: 20,
    pages: 1,
  }, {now: 1_764_000_120_000});
  assert.equal(page.items[0].id, '900001');
  assert.equal(page.items[0].status, 'partially_offline');
  assert.equal(page.items[0].connection, 'partial');
  assert.equal(page.items[0].updatedMinutes, 2);
  assert.equal(page.items[0].powerKw, null);
  assert.equal(page.items[0].powerLabel, '0.8 / 0.2 / 1.1 / -0.5');
  assert.equal(page.items[0].powerBreakdown.inverter, 0.8);
  assert.deepEqual(page.items[0].devices, ['inverter', 'bms']);
  assert.equal(page.total, 1);
  assert.equal(adapters.mapOverview({todayTotalCharge: null}).todayCharge, null);

  assert.equal(adapters.mapPlantListItem({
    plantId: 'a', comStatus: -1, runningStatus: 1,
  }).status, 'unbound');
  assert.equal(adapters.mapPlantListItem({
    plantId: 'b', comStatus: 0, runningStatus: 0,
  }).status, 'offline');
  assert.equal(adapters.mapPlantListItem({
    plantId: 'c', comStatus: 1, runningStatus: 1,
  }).status, 'attention');
  assert.equal(adapters.mapPlantListItem({
    plantId: 'd', comStatus: 1, runningStatus: 0,
  }).status, 'normal');

  const runtime = adapters.mapRuntimeInfo({
    plantId: '900001',
    timezone: 'Europe/Berlin',
    utc: 'UTC+01:00',
    timezoneOffset: 3_600_000,
    now: 1_764_000_000_000,
    realTimePowers: null,
  });
  assert.equal(runtime.timezoneOffsetMs, 3_600_000);
  assert.equal(runtime.now, 1_764_000_000_000);
  assert.equal(runtime.realTimePowers, null);
  assert.equal(
    timezones.resolvePlantTimeZone({
      timezone: 'Africa/Accra',
      address: '214135, Xinwu Qu, Wuxi Shi, Jiangsu, China',
    }),
    'Asia/Shanghai',
    'a known address country corrects a conflicting API timezone',
  );
  assert.equal(
    timezones.resolvePlantTimeZone({
      timezone: 'Europe/Berlin',
      address: 'Kassel, Germany',
    }),
    'Europe/Berlin',
  );
  assert.equal(
    timezones.resolvePlantTimeZone({
      timezone: 'Europe/Berlin',
      address: 'Unknown Place',
    }),
    'Europe/Berlin',
    'an unknown location falls back to the explicit API timezone',
  );
  assert.equal(
    timezones.resolvePlantTimeZone({
      timezone: 'Not/A_Timezone',
      address: 'Unknown Place',
    }),
    'UTC',
    'an invalid API timezone falls back to UTC instead of reaching Intl',
  );

  const runtimeNow = 1_796_180_840_692;
  const resolvedTimezone = 'Asia/Shanghai';
  const expectedLocalTime = new Intl.DateTimeFormat('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: resolvedTimezone,
  }).format(new Date(runtimeNow));
  const liveDetail = buildLivePlantDetail({
    listPlant: {id: '1766026824565043202', name: 'China test plant'},
    info: {
      id: '1766026824565043202',
      name: 'China test plant',
      address: '214135, Xinwu Qu, Wuxi Shi, Jiangsu, China',
      region: 'CN',
      regionName: 'China',
      timezone: 'Africa/Accra',
      status: 'partially_offline',
      connection: 'partial',
    },
    runtime: {
      timezone: 'Africa/Accra',
      now: runtimeNow,
    },
    weather: {
      current: {
        temperature: 15,
        description: 'Partly cloudy(Day)',
      },
    },
    countries: [{value: 'CN', label: 'China'}],
  });
  assert.equal(liveDetail.info.timezone, resolvedTimezone);
  assert.equal(liveDetail.runtime.timezone, resolvedTimezone);
  assert.equal(liveDetail.plant.timezone, resolvedTimezone);
  assert.equal(liveDetail.plant.localTime, expectedLocalTime);
  assert.equal(liveDetail.plant.weatherSummary, '15°C · Partly cloudy');

  const ongoingFault = operations.mapOngoingFault({
    recordId: 'fault-1',
    subSysId: 'sub-1',
    subSysName: 'Inverter 1',
    productSn: 'SN-1',
    alarmCode: 12,
    alarmName: 'Grid fault',
    alarmDesc: 'Grid sequence mismatch',
    logType: 3,
    onGoing: true,
    startTime: 1_764_000_000_000,
    cause: 'Wrong phase order',
    solution: 'Check grid wiring',
  });
  assert.equal(ongoingFault.code, '0012');
  assert.equal(ongoingFault.type, 'fault');
  assert.equal(ongoingFault.systemId, 'sub-1');
  assert.equal(ongoingFault.summary, 'Grid sequence mismatch');
  assert.equal(operations.mapOngoingFault({logType: 1}).type, 'warning');

  assert.equal(adapters.mapDevice({subSysId: '1', systemType: 0}).kind, 'battery');
  assert.equal(
    adapters.mapDevice({subSysId: '1', systemType: 0, isBalanceBtnDisplay: true})
      .cellBalanceAvailable,
    true,
    'battery device mapping preserves the online cell balance action flag',
  );
  assert.equal(adapters.mapDevice({subSysId: '2', systemType: 1}).kind, 'heater');
  assert.equal(adapters.mapDevice({subSysId: '3', systemType: 3}).kind, 'inverter');
  const batteryStatistics = operations.mapBatteryStatistics({
    totalCharge: 13.25,
    totalDischarge: 11.4,
    totalChargeTrend: [708, null, 812],
    dioxide: 10.4,
    trees: 0.9,
    carbons: 3.9,
  });
  assert.equal(batteryStatistics.totalChargeKwh, 13.25);
  assert.deepEqual([...batteryStatistics.totalChargeTrend], [708, 0, 812]);
  assert.equal(batteryStatistics.carbonDioxideKg, 10.4);
  assert.equal(batteryStatistics.treesSaved, 0.9);
  const heaterStatistics = operations.mapHeaterStatistics({
    threePhase24HSolarPower: 0,
    threePhase24HGridPower: 0,
    threePhaseTotalSolarPower: 5000,
    threePhaseTotalGridPower: 575000,
  });
  assert.equal(heaterStatistics.todaySolarKwh, 0);
  assert.equal(heaterStatistics.totalSolarKwh, 5);
  assert.equal(heaterStatistics.totalGridKwh, 575);

  const detail = adapters.mapSubsystemDetail({
    wmVo: null,
    pcsVo: {
      pcsSn: 'SYNTHETIC',
      pvDcTotalPower: 3.2,
      gridAcTotalPower: 1.1,
      batParallelSwitch: 0,
      reportTime: 1_764_000_000_000,
    },
  });
  assert.equal(detail.inverter.serial, 'SYNTHETIC');
  assert.equal(detail.inverter.pvTotalPower, 3.2);
  assert.equal(detail.inverter.batteryPathCount, 2);
  assert.equal(detail.inverter.supportsBatteryParallel, true);
  assert.equal(detail.inverter.batteryParallelSwitch, 0);
  assert.equal(detail.heater, null);
  const counts = adapters.mapPlantStatusCounts({
    totalCount: 10,
    onlineCount: 6,
    partOnlineCount: 1,
    offlineCount: 2,
    normalCount: 8,
    attentionCount: 2,
  });
  assert.equal(counts.unbound, 1);
  assert.equal(counts.availabilityPercent, 60);
  const companyTree = adapters.mapCompanyTree({
    id: 'root',
    name: 'Root Company',
    parentId: null,
    children: [{id: 'child', name: 'Child Company', parentId: 'root', children: []}],
  });
  assert.equal(companyTree.label, 'Root Company');
  assert.equal(companyTree.children[0].label, 'Child Company');
  assert.equal(companyTree.children[0].parentId, 'root');

  const ticket = operations.mapWorkOrder({
    workOrderId: 'wo-1',
    workOrderNumber: '00066',
    title: 'Synthetic ticket',
    content: 'Synthetic body',
    replyCount: 3,
    readCount: 9,
    status: 0,
    mentionedMe: true,
    createdByMe: false,
    creatorId: 'user-1',
    creatorName: 'Carl Wang',
    creatorEmail: 'carl@example.com',
    associationList: [{
      associationId: 'plant-1',
      associationName: 'Synthetic Plant',
      associationType: 0,
    }, {
      associationId: '0',
      associationName: 'https://example.test/ticket.png',
      associationType: 5,
    }],
    createTime: 1_764_000_000_000,
    updateTime: 1_764_000_060_000,
  });
  assert.equal(ticket.number, 'NO.00066');
  assert.equal(ticket.plantId, 'plant-1');
  assert.equal(ticket.plantName, 'Synthetic Plant');
  assert.equal(ticket.author.initials, 'CW');
  assert.equal(ticket.attachments[0].kind, 'image');
  const replies = operations.mapWorkOrderReplyList([{
    workOrderReplyId: 'reply-1',
    workOrderId: 'wo-1',
    replyContent: 'Root',
    creatorId: 'user-1',
    creatorName: 'Carl Wang',
    createTime: 1_764_000_010_000,
    subReplyList: [{
      workOrderReplyId: 'reply-2',
      workOrderId: 'wo-1',
      replyParentId: 'reply-1',
      replyContent: 'Child',
      creatorId: 'user-2',
      creatorName: 'Kyle Daniel',
      createTime: 1_764_000_020_000,
    }],
  }]);
  assert.equal(replies.length, 2);
  assert.equal(replies[0].parentId, null);
  assert.equal(replies[1].parentId, 'reply-1');
  assert.equal(replies[1].replyToId, 'reply-1');

  const stubResult = {items: [{id: 'stub'}], total: 1};
  const stubRepo = createPlantsRepository({
    stub: {list: async () => stubResult},
  });
  assert.equal(stubRepo.source, 'stub');
  assert.deepEqual(await stubRepo.list(), stubResult);

  const calls = [];
  const liveClient = {
    config: {live: true, source: 'test'},
    async post(pathValue, body) {
      calls.push({method: 'POST', path: pathValue, body});
      if (pathValue === '/plant/product/replace/precheck') return {failedItems: []};
      if (pathValue === '/plant/product/replace') return true;
      if (pathValue === '/v2/plant/page') {
        return {
          records: [{plantId: 'focused-1', focus: true}],
          total: 1,
          current: 1,
          size: 20,
          pages: 1,
        };
      }
      if (pathValue === '/v2/plant/runtimeInfo/ids') {
        return [{plantId: '900001', now: 1_764_000_000_000}];
      }
      if (pathValue === '/workOrder/list') {
        return {
          records: [{
            workOrderId: 'wo-1',
            workOrderNumber: '00066',
            title: 'Synthetic ticket',
            content: 'Synthetic body',
            status: 0,
            creatorId: 'user-1',
            creatorName: 'Carl Wang',
            associationList: [{
              associationId: '900001',
              associationName: 'Synthetic Plant',
              associationType: 0,
            }],
          }],
          total: 1,
          current: 1,
          size: 20,
          pages: 1,
        };
      }
      if (pathValue === '/workOrder') return 'wo-new';
      if (pathValue === '/workOrder/reply') return true;
      throw new Error(`Unexpected POST ${pathValue}`);
    },
    async get(pathValue, options) {
      calls.push({method: 'GET', path: pathValue, options});
      if (pathValue === '/v2/plant/900001') return {plantId: '900001', plantName: 'Synthetic'};
      if (pathValue === '/v2/plant/overview') return {todayTotalCharge: 3};
      if (pathValue === '/plant/statistics/status/count') {
        return {totalCount: 10, onlineCount: 6, partOnlineCount: 1, offlineCount: 2};
      }
      if (pathValue === '/company/tree') {
        return {id: 'root', name: 'Root Company', parentId: null, children: []};
      }
      if (pathValue === '/countryMap/list') {
        return [{areaCode: 'CN', commonName: 'China'}];
      }
      if (pathValue === '/plant/subSys/list/flat') return [];
      if (pathValue === '/plant/subSys/900001') return [];
      if (pathValue === '/plant/subSys/detail/sub-1') return {wmVo: null, pcsVo: {pcsSn: 'S'}};
      if (pathValue === '/plant/alarm/record/ongoing/list') {
        return [{
          recordId: 'fault-ongoing',
          subSysId: 'sub-1',
          subSysName: 'Inverter 1',
          productSn: 'SN-1',
          alarmCode: 8596,
          alarmName: 'Grid fault',
          logType: 3,
          onGoing: true,
          startTime: 1_764_000_000_000,
        }];
      }
      if (pathValue === '/plant/alarm/record/complete/group') {
        return [{month: '2026-11', recordCount: 1}];
      }
      if (pathValue === '/plant/alarm/record/complete/month/list') {
        return [{
          recordId: 'fault-closed',
          subSysId: 'sub-1',
          subSysName: 'Inverter 1',
          productSn: 'SN-1',
          alarmCode: 4805,
          alarmName: 'Address conflict',
          logType: 1,
          onGoing: false,
          startTime: 1_764_000_000_000,
          endTime: 1_764_000_060_000,
          cause: 'Address duplicated',
          solution: 'Set a unique address',
        }];
      }
      if (pathValue === '/tsd/bat/statistic/sub-bat') {
        return {
          totalCharge: 13.25,
          totalDischarge: 11.4,
          totalChargeTrend: [12, 15],
          dioxide: 10.4,
          trees: 0.9,
          carbons: 3.9,
        };
      }
      if (pathValue === '/tsd/wattmate/statistic/sub-heat') {
        return {
          threePhase24HSolarPower: 1200,
          threePhase24HGridPower: 800,
          threePhaseTotalSolarPower: 45000,
          threePhaseTotalGridPower: 12000,
        };
      }
      if (pathValue === '/plant/product/sn/SN-1') {
        return {status: true, subSysId: 'sub-2', hasCheckCode: false};
      }
      if (pathValue === '/upgPackage/latest/model-1') return {version: 'V9', objectType: 3};
      if (pathValue === '/workOrder/wo-1') {
        return {
          workOrderId: 'wo-1',
          workOrderNumber: '00066',
          title: 'Synthetic ticket',
          content: 'Synthetic body',
          status: 0,
          creatorId: 'user-1',
          creatorName: 'Carl Wang',
        };
      }
      if (pathValue === '/workOrder/reply/list/wo-1') {
        return [{
          workOrderReplyId: 'reply-1',
          workOrderId: 'wo-1',
          replyContent: 'Synthetic reply',
          creatorId: 'user-1',
          creatorName: 'Carl Wang',
        }];
      }
      if (pathValue === '/workOrder/count') {
        return {allCount: 1, mentionedMeCount: 1, sendByMeCount: 0};
      }
      if (pathValue === '/user/current') {
        return {userId: 'user-1', name: 'Carl Wang', email: 'carl@example.com'};
      }
      if (pathValue === '/v2/plant/list/currentUser/page') {
        return {records: [{plantId: '900001', plantName: 'Synthetic Plant', sn: 'SN-1'}]};
      }
      if (pathValue === '/user/list') {
        return [{associationId: 'user-2', associationName: 'Kyle Daniel'}];
      }
      if (pathValue === '/company/list') {
        return [{associationId: 'company-1', associationName: 'Synthetic Company'}];
      }
      if (pathValue === '/permit/list/user-1') {
        return [
          {name: 'Add_service_ticket', isGranted: true},
          {name: 'Delete_service_ticket', isGranted: false},
        ];
      }
      throw new Error(`Unexpected GET ${pathValue}`);
    },
    async put(pathValue, body) {
      calls.push({method: 'PUT', path: pathValue, body});
      if (pathValue === '/plant/subSys/bindPlant') return true;
      if (pathValue === '/plant/subSys/name') return true;
      if (pathValue === '/plant/subSys/unbindPlant/sub-2') return true;
      if (pathValue === '/plant/subSys/upgrade') return 'topic-1';
      if (pathValue === '/v2/plant/focus') return true;
      if (pathValue === '/v2/plant') return true;
      if (pathValue === '/workOrder') return true;
      if (pathValue === '/workOrder/status') return true;
      if (pathValue === '/workOrder/reply') return true;
      throw new Error(`Unexpected PUT ${pathValue}`);
    },
    async delete(pathValue) {
      calls.push({method: 'DELETE', path: pathValue});
      if (pathValue === '/workOrder/wo-1') return true;
      if (pathValue === '/workOrder/reply/reply-1') return true;
      throw new Error(`Unexpected DELETE ${pathValue}`);
    },
  };
  const liveRepo = createPlantsRepository({client: liveClient});
  assert.equal(liveRepo.source, 'test');
  assert.equal((await liveRepo.list({current: 2, size: 10})).items.length, 1);
  assert.equal((await liveRepo.getPlant('900001')).id, '900001');
  assert.equal((await liveRepo.getRuntimeInfo('900001')).id, '900001');
  assert.equal((await liveRepo.getOverview('900001')).todayCharge, 3);
  assert.equal((await liveRepo.listFocused()).length, 1);
  assert.equal((await liveRepo.getStatusCounts()).online, 6);
  assert.equal((await liveRepo.listCompanies()).id, 'root');
  assert.deepEqual(await liveRepo.listCountries(), [{areaCode: 'CN', commonName: 'China'}]);
  assert.deepEqual(await liveRepo.listDevices('900001'), []);
  assert.deepEqual(await liveRepo.listSubsystems('900001'), []);
  assert.equal((await liveRepo.getSubsystemDetail('sub-1')).inverter.serial, 'S');
  const liveFaultHistory = await liveRepo.listFaultHistory('900001');
  assert.equal(liveFaultHistory.length, 2);
  assert.equal(liveFaultHistory[0].status, 'ongoing');
  assert.equal(liveFaultHistory[1].status, 'closed');
  assert.equal(liveFaultHistory[1].monthKey, '2026-11');
  assert.equal(liveFaultHistory[1].type, 'warning');
  const liveFaultIndex = await liveRepo.listFaultIndex('900001');
  assert.equal(liveFaultIndex.events.length, 1);
  assert.deepEqual(liveFaultIndex.months.map(month => ({
    month: month.month,
    recordCount: month.recordCount,
  })), [{month: '2026-11', recordCount: 1}]);
  await liveRepo.listFaultIndex('900001', {subSysId: 'sub-1'});
  await liveRepo.listClosedFaultsByMonth('900001', '2026-11', {subSysId: 'sub-1'});
  assert.ok(calls.some(call =>
    call.path === '/plant/alarm/record/complete/group' &&
    call.options?.query?.subSysId === 'sub-1',
  ));
  assert.ok(calls.some(call =>
    call.path === '/plant/alarm/record/complete/month/list' &&
    call.options?.query?.subSysId === 'sub-1' &&
    call.options?.query?.month === '2026-11',
  ));
  assert.equal((await liveRepo.getBatteryStatistics('sub-bat')).totalChargeKwh, 13.25);
  const liveHeatStatistics = await liveRepo.getHeaterStatistics('sub-heat');
  assert.equal(liveHeatStatistics.todaySolarKwh, 1.2);
  assert.equal(liveHeatStatistics.todayGridKwh, 0.8);
  const ticketPage = await liveRepo.listServiceTicketPage({
    keyword: 'Synthetic',
    status: 0,
    mentionedMe: true,
  });
  assert.equal(ticketPage.items[0].plantName, 'Synthetic Plant');
  assert.equal((await liveRepo.getServiceTicket('wo-1')).title, 'Synthetic ticket');
  assert.equal((await liveRepo.listServiceTicketReplies('wo-1'))[0].body, 'Synthetic reply');
  assert.equal((await liveRepo.getServiceTicketCounts()).allCount, 1);
  assert.deepEqual(await liveRepo.listServiceTicketPlants(), [{
    id: '900001',
    name: 'Synthetic Plant',
    serialNumber: 'SN-1',
  }]);
  assert.equal((await liveRepo.listServiceTicketMentionUsers('900001'))[0].id, 'user-2');
  assert.equal(
    (await liveRepo.listServiceTicketMentionCompanies('900001'))[0].name,
    'Synthetic Company',
  );
  assert.deepEqual(
    await liveRepo.getServiceTicketPermissions('user-1'),
    ['Add_service_ticket'],
  );
  assert.equal(await liveRepo.createServiceTicket({title: 'New'}), 'wo-new');
  assert.equal(await liveRepo.updateServiceTicket({workOrderId: 'wo-1'}), true);
  assert.equal(await liveRepo.setServiceTicketStatus('wo-1', 1), true);
  assert.equal(await liveRepo.replyServiceTicket({workOrderId: 'wo-1'}), true);
  assert.equal(await liveRepo.updateServiceTicketReply({workOrderReplyId: 'reply-1'}), true);
  assert.equal(await liveRepo.deleteServiceTicketReply('reply-1'), true);
  assert.equal(await liveRepo.deleteServiceTicket('wo-1'), true);
  assert.equal((await liveRepo.getCurrentUser()).userId, 'user-1');
  assert.equal((await liveRepo.lookupDeviceBySn('SN-1')).subSysId, 'sub-2');
  await liveRepo.bindDevices('900001', [{
    subSysId: 'sub-2',
    subSysName: 'Device 2',
    outerSn: 'SN-1',
    checkCode: '',
  }]);
  await liveRepo.renameDevice('sub-2', 'Renamed device');
  await liveRepo.unbindDevice('sub-2');
  assert.deepEqual(
    await liveRepo.precheckReplaceDevice({
      oldProductSn: 'SN-1',
      newProductSn: 'SN-2',
      reason: 'replacement',
    }),
    {failedItems: []},
  );
  await liveRepo.replaceDevice({
    oldProductSn: 'SN-1',
    newProductSn: 'SN-2',
    reason: 'replacement',
  });
  assert.equal((await liveRepo.getLatestFirmware('model-1')).version, 'V9');
  assert.equal(await liveRepo.startDeviceUpgrade('sub-2', 3), 'topic-1');
  assert.equal(await liveRepo.setPlantFocus('900001', true), true);
  assert.equal(await liveRepo.updatePlantInfo({plantId: '900001', region: 'CN'}), true);
  assert.ok(calls.some(call =>
    call.path === '/v2/plant/overview' && call.options.query.plantId === '900001',
  ));
  assert.ok(calls.some(call =>
    call.method === 'PUT' &&
    call.path === '/plant/subSys/bindPlant' &&
    call.body.plantId === '900001' &&
    call.body.subSysParams[0].subSysId === 'sub-2',
  ));
  assert.ok(calls.some(call =>
    call.method === 'PUT' &&
    call.path === '/plant/subSys/name' &&
    call.body.subSysName === 'Renamed device',
  ));
  assert.ok(calls.some(call =>
    call.method === 'POST' &&
    call.path === '/plant/product/replace/precheck' &&
    call.body.newProductSn === 'SN-2',
  ));
  assert.ok(calls.some(call =>
    call.method === 'PUT' &&
    call.path === '/v2/plant/focus' &&
    call.body.plantId === '900001' &&
    call.body.focus === true,
  ));
  assert.ok(calls.some(call =>
    call.method === 'PUT' &&
    call.path === '/v2/plant' &&
    call.body.plantId === '900001' &&
    call.body.region === 'CN',
  ));
  assert.ok(calls.some(call =>
    call.method === 'POST' &&
    call.path === '/workOrder/list' &&
    call.body.keyword === 'Synthetic' &&
    call.body.status === 0 &&
    call.body.mentionedMe === true,
  ));
  assert.ok(calls.some(call =>
    call.method === 'GET' &&
    call.path === '/workOrder/reply/list/wo-1' &&
    call.options.query.orderByTimeAsc === true,
  ));

  console.log('API data-source tests passed.');
}

main().catch(error => {
  console.error(error?.stack || error);
  process.exitCode = 1;
});
