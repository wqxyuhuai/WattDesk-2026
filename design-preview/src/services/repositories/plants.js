import {
  mapCompanyTree,
  mapDevice,
  mapOverview,
  mapPlantOwner,
  mapPlantInfo,
  mapPlantPage,
  mapPlantStatusCounts,
  mapPlantVisitor,
  mapRuntimeInfo,
  mapSubsystem,
  mapSubsystemDetail,
  mapWeather,
} from '../adapters/plants.js';
import {
  mapBatteryStatistics,
  mapClosedFault,
  mapClosedFaultGroup,
  mapHeaterStatistics,
  mapOngoingFault,
  mapInverterStatistics,
  mapInverterStatisticsList,
  mapSystemLog,
  mapSystemLogPage,
  mapWorkOrderPage,
  mapWorkOrder,
  mapWorkOrderReplyList,
} from '../adapters/operations.js';
import {
  mapDeviceReplacements,
  mapTrendCellBalance,
  mapTrendConditions,
  mapTrendCells,
  mapTrendFaults,
  mapTrendLegends,
  mapTrendSeries,
  mapTrendTags,
} from '../adapters/trend.js';
import {
  createPlantPictureUploader,
  uploadPlantPictureThroughLocalProxy,
  uploadServiceTicketFile,
  uploadServiceTicketFileThroughLocalProxy,
} from '../plant-picture-upload.js';

function requireClient(client) {
  if (!client) throw new Error('Live Plants data requires an API client.');
  return client;
}

export function createPlantsRepository({
  client = null,
  stub = {},
} = {}) {
  const live = Boolean(client?.config?.live);

  return Object.freeze({
    source: live ? client.config.source : 'stub',
    hasSession: () => !live || Boolean(client.hasSession?.()),
    ensureSession: () => !live || Boolean(client.ensureDevSession?.()),

    async list(params = {}) {
      if (!live) {
        const result = await stub.list?.(params);
        return result || {items: [], total: 0, current: 1, size: 0, pages: 0};
      }
      const payload = await requireClient(client).post('/v2/plant/page', {
        current: 1,
        size: 20,
        ...params,
      });
      return mapPlantPage(payload);
    },

    async listFocused({size = 2000} = {}) {
      if (!live) return stub.listFocused?.() ?? [];
      const payload = await requireClient(client).post('/v2/plant/page', {
        current: 1,
        size,
      });
      return mapPlantPage(payload).items.filter(plant => plant.focus);
    },

    async getStatusCounts() {
      if (!live) return stub.getStatusCounts?.() ?? null;
      return mapPlantStatusCounts(
        await requireClient(client).get('/plant/statistics/status/count'),
      );
    },

    async listCompanies() {
      if (!live) return stub.listCompanies?.() ?? null;
      return mapCompanyTree(await requireClient(client).get('/company/tree'));
    },

    async getPlant(plantId) {
      if (!live) return stub.getPlant?.(plantId) ?? null;
      return mapPlantInfo(await requireClient(client).get(`/v2/plant/${plantId}`));
    },

    async listCountries() {
      if (!live) return stub.listCountries?.() ?? [];
      const rows = await requireClient(client).get('/countryMap/list');
      return Array.isArray(rows) ? rows : [];
    },

    async listTimezones() {
      if (!live) return stub.listTimezones?.() ?? [];
      const rows = await requireClient(client).get('/dictionary/timezone');
      return Array.isArray(rows) ? rows : [];
    },

    async listCurrencies() {
      if (!live) return stub.listCurrencies?.() ?? [];
      const rows = await requireClient(client).get('/dictionary/CURRENCY');
      return Array.isArray(rows) ? rows : [];
    },

    async listAreas(countryCode) {
      if (!live) return stub.listAreas?.(countryCode) ?? [];
      const code = encodeURIComponent(String(countryCode || '').trim().toUpperCase());
      if (!code) return [];
      const rows = await requireClient(client).get(`/countryMap/area/${code}`);
      return Array.isArray(rows) ? rows : [];
    },

    async listCompanyUsers(companyId) {
      if (!live) return stub.listCompanyUsers?.(companyId) ?? [];
      const rows = await requireClient(client).get('/user/v2/list', {
        query: {companyId},
      });
      return Array.isArray(rows) ? rows : [];
    },

    async updatePlantInfo(params) {
      if (!live) return stub.updatePlantInfo?.(params) ?? null;
      return requireClient(client).put('/v2/plant', params);
    },

    async setPlantFocus(plantId, focus) {
      if (!live) return stub.setPlantFocus?.(plantId, focus) ?? null;
      return requireClient(client).put('/v2/plant/focus', {
        plantId,
        focus: Boolean(focus),
      });
    },

    async listOwners(plantId) {
      if (!live) return stub.listOwners?.(plantId) ?? [];
      const rows = await requireClient(client).get(`/owner/list/${plantId}`);
      return Array.isArray(rows) ? rows.map(mapPlantOwner) : [];
    },

    async checkOwnerEmail(email) {
      if (!live) return stub.checkOwnerEmail?.(email) ?? null;
      return requireClient(client).get('/user/email/check', {
        query: {email},
      });
    },

    async listVisitors(plantId) {
      if (!live) return stub.listVisitors?.(plantId) ?? [];
      const rows = await requireClient(client).post(`/visitor/plant/list/${plantId}`);
      return Array.isArray(rows) ? rows.map(mapPlantVisitor) : [];
    },

    async bindOwner(params) {
      if (!live) return stub.bindOwner?.(params) ?? null;
      return requireClient(client).put('/owner/bind', params);
    },

    async unbindOwner(params) {
      if (!live) return stub.unbindOwner?.(params) ?? null;
      return requireClient(client).put('/owner/unbind', params);
    },

    async updateOwner(params) {
      if (!live) return stub.updateOwner?.(params) ?? null;
      return requireClient(client).put('/owner', params);
    },

    async resetOwnerPassword(userId) {
      if (!live) return stub.resetOwnerPassword?.(userId) ?? null;
      return requireClient(client).put(`/user/password/reset/${encodeURIComponent(userId)}`);
    },

    async getOwnerPermissions(userId) {
      if (!live) return stub.getOwnerPermissions?.(userId) ?? [];
      const rows = await requireClient(client).get(
        `/user/permitGroup/relation/${encodeURIComponent(userId)}`,
      );
      return Array.isArray(rows) ? rows : [];
    },

    async updateOwnerPermissions(params) {
      if (!live) return stub.updateOwnerPermissions?.(params) ?? null;
      return requireClient(client).put('/user/permitGroup/relation', params);
    },

    async bindVisitor(params) {
      if (!live) return stub.bindVisitor?.(params) ?? null;
      return requireClient(client).post('/visitor/plant/bind', params);
    },

    async unbindVisitor(params) {
      if (!live) return stub.unbindVisitor?.(params) ?? null;
      return requireClient(client).post('/visitor/plant/unbind', params);
    },

    async listPlantPictures(plantId) {
      if (!live) return stub.listPlantPictures?.(plantId) ?? [];
      const rows = await requireClient(client).get(`/plant/pic/list/${plantId}`);
      return Array.isArray(rows) ? rows : [];
    },

    async addPlantPicture(params) {
      if (!live) return stub.addPlantPicture?.(params) ?? null;
      return requireClient(client).post('/plant/pic', params);
    },

    async uploadPlantPictures(files) {
      if (!live) return [];
      const credentials = await requireClient(client).get('/oss/token');
      const localPreview =
        globalThis.location?.hostname === '127.0.0.1' ||
        globalThis.location?.hostname === 'localhost' ||
        globalThis.location?.hostname === '::1';
      if (localPreview) {
        return Promise.all(
          [...files].map(file => uploadPlantPictureThroughLocalProxy({file, credentials})),
        );
      }
      const upload = createPlantPictureUploader({
        getCredentials: () => credentials,
      });
      return upload(files);
    },

    async removePlantPicture(picId) {
      if (!live) return stub.removePlantPicture?.(picId) ?? null;
      return requireClient(client).delete(`/plant/pic/${encodeURIComponent(picId)}`);
    },

    async getWeather(plantId) {
      if (!live) return stub.getWeather?.(plantId) ?? null;
      return mapWeather(await requireClient(client).get(`/weather/${plantId}`));
    },

    async getRuntimeInfo(plantId) {
      if (!live) return stub.getRuntimeInfo?.(plantId) ?? null;
      const rows = await requireClient(client).post('/v2/plant/runtimeInfo/ids', {
        plantIds: [plantId],
      });
      return Array.isArray(rows) && rows[0] ? mapRuntimeInfo(rows[0]) : null;
    },

    async getOverview(plantId) {
      if (!live) return stub.getOverview?.(plantId) ?? null;
      return mapOverview(await requireClient(client).get('/v2/plant/overview', {
        query: {
          plantId,
          offset: -new Date().getTimezoneOffset(),
        },
      }));
    },

    async listDevices(plantId) {
      if (!live) return stub.listDevices?.(plantId) ?? [];
      const rows = await requireClient(client).get('/plant/subSys/list/flat', {
        query: {plantId},
      });
      return Array.isArray(rows) ? rows.map(mapDevice) : [];
    },

    async sortDevices(entries) {
      if (!live) return stub.sortDevices?.(entries) ?? null;
      return requireClient(client).put('/plant/subSys/sort', entries);
    },

    async listSubsystems(plantId) {
      if (!live) return stub.listSubsystems?.(plantId) ?? [];
      const rows = await requireClient(client).get(`/plant/subSys/${plantId}`);
      return Array.isArray(rows) ? rows.map(mapSubsystem) : [];
    },

    async getSubsystemDetail(subSysId) {
      if (!live) return stub.getSubsystemDetail?.(subSysId) ?? null;
      return mapSubsystemDetail(
        await requireClient(client).get(`/plant/subSys/detail/${subSysId}`),
      );
    },

    async listOngoingFaults(plantId) {
      if (!live) return stub.listOngoingFaults?.(plantId) ?? [];
      const rows = await requireClient(client).get('/plant/alarm/record/ongoing/list', {
        query: {plantId},
      });
      return Array.isArray(rows) ? rows.map(mapOngoingFault) : [];
    },

    async listClosedFaultGroups(plantId, {subSysId = null} = {}) {
      if (!live) return stub.listClosedFaultGroups?.(plantId, {subSysId}) ?? [];
      const query = {plantId};
      if (subSysId) query.subSysId = subSysId;
      const rows = await requireClient(client).get('/plant/alarm/record/complete/group', {
        query,
      });
      return Array.isArray(rows) ? rows.map(mapClosedFaultGroup) : [];
    },

    async listClosedFaultsByMonth(plantId, month, {subSysId = null} = {}) {
      if (!live) {
        return stub.listClosedFaultsByMonth?.(plantId, month, {subSysId}) ?? [];
      }
      const query = {plantId, month};
      if (subSysId) query.subSysId = subSysId;
      const rows = await requireClient(client).get('/plant/alarm/record/complete/month/list', {
        query,
      });
      return Array.isArray(rows) ? rows.map(mapClosedFault) : [];
    },

    async listFaultIndex(plantId, {subSysId = null} = {}) {
      if (!live) {
        const rows = stub.listFaultHistory?.(plantId, {subSysId}) ?? [];
        return {
          events: rows.filter(event => event.status === 'ongoing'),
          months: [],
        };
      }
      const query = {plantId};
      if (subSysId) query.subSysId = subSysId;
      const [ongoingRows, groupRows] = await Promise.all([
        requireClient(client).get('/plant/alarm/record/ongoing/list', {query}),
        requireClient(client).get('/plant/alarm/record/complete/group', {query}),
      ]);
      return Object.freeze({
        events: Object.freeze(
          Array.isArray(ongoingRows) ? ongoingRows.map(mapOngoingFault) : []
        ),
        months: Object.freeze(
          Array.isArray(groupRows) ? groupRows.map(mapClosedFaultGroup) : []
        ),
      });
    },

    async listFaultHistory(plantId, {subSysId = null} = {}) {
      if (!live) return stub.listFaultHistory?.(plantId, {subSysId}) ?? [];
      const query = {plantId};
      if (subSysId) query.subSysId = subSysId;
      const [ongoingRows, groups] = await Promise.all([
        requireClient(client).get('/plant/alarm/record/ongoing/list', {query}),
        requireClient(client).get('/plant/alarm/record/complete/group', {query}),
      ]);
      const closedGroups = (Array.isArray(groups) ? groups : []).map(mapClosedFaultGroup);
      const closedMonths = await Promise.all(
        closedGroups
          .filter(group => group.month)
          .map(group => requireClient(client)
            .get('/plant/alarm/record/complete/month/list', {
              query: {...query, month: group.month},
            })
            .then(rows => ({month: group.month, rows}))),
      );
      return Object.freeze([
        ...(Array.isArray(ongoingRows) ? ongoingRows.map(mapOngoingFault) : []),
        ...closedMonths.flatMap(({month, rows}) =>
          Array.isArray(rows)
            ? rows.map(row => mapClosedFault({...row, month}))
            : []
        ),
      ]);
    },

    async listSystemLogs(plantId, {
      current = 1,
      size = 8,
      subsystemId = '',
      types = [],
      content = '',
      startTime = null,
    } = {}) {
      if (!live) {
        return stub.listSystemLogs?.(plantId, {
          current,
          size,
          subsystemId,
          types,
          content,
          startTime,
        }) ?? null;
      }
      const body = {current, size, plantId};
      if (subsystemId) body.subSysIds = [subsystemId];
      if (Array.isArray(types) && types.length) body.types = types;
      if (String(content || '').trim()) body.content = String(content).trim();
      if (Number.isFinite(Number(startTime)) && Number(startTime) > 0) {
        body.startTime = Number(startTime);
      }
      return mapSystemLogPage(await requireClient(client).post('/plant/log/page', body));
    },

    async getSystemLog(logId) {
      if (!live) return stub.getSystemLog?.(logId) ?? null;
      const payload = await requireClient(client).get(
        `/plant/log/manual/${encodeURIComponent(String(logId))}`,
      );
      return payload ? mapSystemLog(payload) : null;
    },

    async createSystemLog(payload) {
      if (!live) {
        return stub.createSystemLog?.(payload) ?? null;
      }
      return requireClient(client).post('/plant/log/manual', {
        plantId: payload.plantId,
        subSysId: payload.subSysId,
        title: payload.title,
        content: payload.content,
        logDetailList: Array.isArray(payload.logDetailList) ? payload.logDetailList : [],
      });
    },

    async updateSystemLog(payload) {
      if (!live) return stub.updateSystemLog?.(payload) ?? null;
      return requireClient(client).put('/plant/log/manual', {
        plantLogId: payload.plantLogId,
        plantId: payload.plantId,
        subSysId: payload.subSysId,
        title: payload.title,
        content: payload.content,
        logDetailList: Array.isArray(payload.logDetailList) ? payload.logDetailList : [],
      });
    },

    async deleteSystemLog(logId) {
      if (!live) return stub.deleteSystemLog?.(logId) ?? false;
      return requireClient(client).delete(
        `/plant/log/manual/${encodeURIComponent(String(logId))}`,
      );
    },

    async listServiceTickets(plantId, {size = 8} = {}) {
      if (!live) return stub.listServiceTickets?.(plantId, {size}) ?? null;
      return mapWorkOrderPage(await requireClient(client).post('/workOrder/list', {
        current: 1,
        size,
        plantId,
        status: 0,
      }));
    },

    async listServiceTicketPage({
      current = 1,
      size = 200,
      keyword = '',
      plantId = '',
      status = null,
      mentionedMe = false,
      createdByMe = false,
    } = {}) {
      if (!live) return stub.listServiceTicketPage?.() ?? null;
      const body = {current, size};
      if (String(keyword || '').trim()) body.keyword = String(keyword).trim();
      if (String(plantId || '').trim()) body.plantId = String(plantId).trim();
      if (status !== null && status !== undefined) body.status = status;
      if (mentionedMe) body.mentionedMe = true;
      if (createdByMe) body.createdByMe = true;
      return mapWorkOrderPage(await requireClient(client).post('/workOrder/list', body));
    },

    async getServiceTicket(workOrderId) {
      if (!live) return stub.getServiceTicket?.(workOrderId) ?? null;
      return mapWorkOrder(await requireClient(client).get(
        `/workOrder/${encodeURIComponent(workOrderId)}`,
      ));
    },

    async listServiceTicketReplies(workOrderId, {orderByTimeAsc = true} = {}) {
      if (!live) return stub.listServiceTicketReplies?.(workOrderId, {orderByTimeAsc}) ?? [];
      const rows = await requireClient(client).get(
        `/workOrder/reply/list/${encodeURIComponent(workOrderId)}`,
        {query: {orderByTimeAsc}},
      );
      return mapWorkOrderReplyList(rows);
    },

    async getServiceTicketCounts() {
      if (!live) return stub.getServiceTicketCounts?.() ?? null;
      return requireClient(client).get('/workOrder/count');
    },

    async listServiceTicketPlants() {
      if (!live) return stub.listServiceTicketPlants?.() ?? [];
      const page = await requireClient(client).get('/v2/plant/list/currentUser/page', {
        query: {current: 1, size: 500000},
      });
      return (Array.isArray(page?.records) ? page.records : []).map(record => ({
        id: String(record.plantId ?? ''),
        name: record.plantName || '?',
        serialNumber: record.sn || '',
      }));
    },

    async listServiceTicketMentionUsers(plantId) {
      if (!live) return stub.listServiceTicketMentionUsers?.(plantId) ?? [];
      const rows = await requireClient(client).get('/user/list', {
        query: {plantId},
      });
      return (Array.isArray(rows) ? rows : []).map(record => ({
        id: String(record.associationId ?? record.userId ?? record.id ?? ''),
        name: record.associationName || record.name || record.email || 'User',
        email: record.email || '',
        avatar: record.avatar || '',
      })).filter(item => item.id);
    },

    async listServiceTicketMentionCompanies(plantId) {
      if (!live) return stub.listServiceTicketMentionCompanies?.(plantId) ?? [];
      const rows = await requireClient(client).get('/company/list', {
        query: {plantId},
      });
      return (Array.isArray(rows) ? rows : []).map(record => ({
        id: String(record.associationId ?? record.companyId ?? record.id ?? ''),
        name: record.associationName || record.companyName || record.name || 'Company',
      })).filter(item => item.id);
    },

    async getServiceTicketPermissions(userId) {
      if (!live) return stub.getServiceTicketPermissions?.() ?? [];
      const rows = await requireClient(client).get(
        `/permit/list/${encodeURIComponent(userId)}`,
      );
      return (Array.isArray(rows) ? rows : [])
        .filter(record => record.isGranted)
        .map(record => String(record.name || ''))
        .filter(Boolean);
    },

    async createServiceTicket(payload) {
      if (!live) return stub.createServiceTicket?.(payload) ?? null;
      return requireClient(client).post('/workOrder', payload);
    },

    async updateServiceTicket(payload) {
      if (!live) return stub.updateServiceTicket?.(payload) ?? null;
      return requireClient(client).put('/workOrder', payload);
    },

    async deleteServiceTicket(workOrderId) {
      if (!live) return stub.deleteServiceTicket?.(workOrderId) ?? null;
      return requireClient(client).delete(`/workOrder/${encodeURIComponent(workOrderId)}`);
    },

    async setServiceTicketStatus(workOrderId, status) {
      if (!live) return stub.setServiceTicketStatus?.(workOrderId, status) ?? null;
      return requireClient(client).put('/workOrder/status', {workOrderId, status});
    },

    async replyServiceTicket(payload) {
      if (!live) return stub.replyServiceTicket?.(payload) ?? null;
      return requireClient(client).post('/workOrder/reply', payload);
    },

    async updateServiceTicketReply(payload) {
      if (!live) return stub.updateServiceTicketReply?.(payload) ?? null;
      return requireClient(client).put('/workOrder/reply', payload);
    },

    async deleteServiceTicketReply(replyId) {
      if (!live) return stub.deleteServiceTicketReply?.(replyId) ?? null;
      return requireClient(client).delete(
        `/workOrder/reply/${encodeURIComponent(replyId)}`,
      );
    },

    async uploadServiceTicketFiles(files) {
      if (!live) return [];
      const credentials = await requireClient(client).get('/oss/token');
      const localPreview =
        globalThis.location?.hostname === '127.0.0.1' ||
        globalThis.location?.hostname === 'localhost' ||
        globalThis.location?.hostname === '::1';
      return Promise.all([...files].map(file => localPreview
        ? uploadServiceTicketFileThroughLocalProxy({file, credentials})
        : uploadServiceTicketFile({file, credentials})));
    },

    async getCurrentUser() {
      if (!live) return stub.getCurrentUser?.() ?? null;
      return requireClient(client).get('/user/current');
    },

    async getInverterDailyStatistics(subSysId, date) {
      if (!live) return stub.getInverterDailyStatistics?.(subSysId, date) ?? null;
      return mapInverterStatistics(await requireClient(client).post('/pcs/statistics/daily', {
        subSysId,
        date,
      }));
    },

    async getInverterTotalStatistics(subSysId) {
      if (!live) return stub.getInverterTotalStatistics?.(subSysId) ?? null;
      return mapInverterStatistics(await requireClient(client).post('/pcs/statistics/total', {
        subSysId,
      }));
    },

    async getInverterAggregateStatistics(subSysId, {
      aggregateUnit,
      startDate,
      endDate,
    }) {
      if (!live) {
        return stub.getInverterAggregateStatistics?.(
          subSysId,
          {aggregateUnit, startDate, endDate},
        ) ?? [];
      }
      return mapInverterStatisticsList(
        await requireClient(client).post('/pcs/statistics/aggregate/list', {
          subSysId,
          aggregateUnit,
          startDate,
          endDate,
        }),
      );
    },

    async getBatteryStatistics(subSysId) {
      if (!live) return stub.getBatteryStatistics?.(subSysId) ?? null;
      return mapBatteryStatistics(
        await requireClient(client).get(
          `/tsd/bat/statistic/${encodeURIComponent(subSysId)}`,
        ),
      );
    },

    async getHeaterStatistics(subSysId) {
      if (!live) return stub.getHeaterStatistics?.(subSysId) ?? null;
      return mapHeaterStatistics(
        await requireClient(client).get(
          `/tsd/wattmate/statistic/${encodeURIComponent(subSysId)}`,
        ),
      );
    },

    async listTrendConditions(plantId) {
      if (!live) return Object.freeze([]);
      return mapTrendConditions(
        await requireClient(client).get('/tsd/condition/list', {
          query: {plantId},
        }),
      );
    },

    async listTrendLegends({type, platform = 0, subSysId = ''} = {}) {
      if (!live) return Object.freeze([]);
      return mapTrendLegends(
        await requireClient(client).get('/seq/chart/config/legend/list', {
          query: {type, platform, subSysId},
        }),
      );
    },

    async listTrendTags(type) {
      if (!live) return stub.listTrendTags?.(type) ?? Object.freeze([]);
      return mapTrendTags(
        await requireClient(client).get('/seq/chart/config/tag/name/list', {
          query: {type},
        }),
      );
    },

    async createTrendTag(payload) {
      if (!live) return stub.createTrendTag?.(payload) ?? null;
      return requireClient(client).post('/seq/chart/config/tag', payload);
    },

    async updateTrendTag(payload) {
      if (!live) return stub.updateTrendTag?.(payload) ?? null;
      return requireClient(client).put('/seq/chart/config/tag', payload);
    },

    async deleteTrendTag(tagId) {
      if (!live) return stub.deleteTrendTag?.(tagId) ?? null;
      return requireClient(client).delete(
        `/seq/chart/config/tag/${encodeURIComponent(tagId)}`,
      );
    },

    async getTrendSeries({
      subSysId,
      bcuSn = '',
      startTime,
      endTime,
      fieldList = [],
    } = {}) {
      if (!live) {
        return Object.freeze({times: Object.freeze([]), series: Object.freeze([])});
      }
      return mapTrendSeries(
        await requireClient(client).post('/plant/subSys/tsd/list', {
          startTime,
          endTime,
          subSysId,
          ...(bcuSn ? {bcuSn} : {}),
          fieldList: [...fieldList],
        }),
      );
    },

    async getTrendCells({
      startTime,
      endTime,
      bmuSns = [],
    } = {}) {
      if (!live) {
        return mapTrendCells([]);
      }
      if (!bmuSns.length) return mapTrendCells([]);
      return mapTrendCells(
        await requireClient(client).post('/tsd/bat/cell', {
          startTime,
          endTime,
          bmuSns: [...bmuSns],
        }),
      );
    },

    async getTrendCellBalance({
      startTime,
      endTime,
      bmuSns = [],
    } = {}) {
      if (!live) return mapTrendCellBalance([]);
      if (!bmuSns.length) return mapTrendCellBalance([]);
      return mapTrendCellBalance(
        await requireClient(client).post('/tsd/bat/cell/balance', {
          startTime,
          endTime,
          bmuSns: [...bmuSns],
        }),
      );
    },

    async listTrendFaults({subSysId, startTime, endTime} = {}) {
      if (!live) return stub.listTrendFaults?.({subSysId, startTime, endTime}) ?? [];
      return mapTrendFaults(
        await requireClient(client).get('/plant/log/alarm/list', {
          query: {subSysId, startTime, endTime},
        }),
      );
    },

    async listTrendReplacements({
      subSysId,
      startTime,
      endTime,
      status = 1,
    } = {}) {
      if (!live) {
        return stub.listTrendReplacements?.(
          {subSysId, startTime, endTime, status},
        ) ?? [];
      }
      return mapDeviceReplacements(
        await requireClient(client).get(
          `/plant/product/replacement/record/list/subSys/${encodeURIComponent(subSysId)}`,
          {query: {startTime, endTime, status}},
        ),
      );
    },

    async downloadTrendData(payload) {
      if (!live) return stub.downloadTrendData?.(payload) ?? null;
      return requireClient(client).requestBlob('/tsd/download', {
        method: 'POST',
        body: payload,
      });
    },

    async lookupDeviceBySn(sn) {
      if (!live) return stub.lookupDeviceBySn?.(sn) ?? null;
      return requireClient(client).get(`/plant/product/sn/${encodeURIComponent(sn)}`);
    },

    async bindDevices(plantId, subSysParams) {
      if (!live) return stub.bindDevices?.(plantId, subSysParams) ?? null;
      return requireClient(client).put('/plant/subSys/bindPlant', {
        plantId,
        subSysParams,
      });
    },

    async renameDevice(subSysId, subSysName) {
      if (!live) return stub.renameDevice?.(subSysId, subSysName) ?? null;
      return requireClient(client).put('/plant/subSys/name', {
        subSysId,
        subSysName,
      });
    },

    async unbindDevice(subSysId) {
      if (!live) return stub.unbindDevice?.(subSysId) ?? null;
      return requireClient(client).put(
        `/plant/subSys/unbindPlant/${encodeURIComponent(subSysId)}`,
      );
    },

    async precheckReplaceDevice(params) {
      if (!live) return stub.precheckReplaceDevice?.(params) ?? null;
      return requireClient(client).post('/plant/product/replace/precheck', params);
    },

    async replaceDevice(params) {
      if (!live) return stub.replaceDevice?.(params) ?? null;
      return requireClient(client).post('/plant/product/replace', params);
    },

    async getLatestFirmware(modelId) {
      if (!live) return stub.getLatestFirmware?.(modelId) ?? null;
      return requireClient(client).get(`/upgPackage/latest/${encodeURIComponent(modelId)}`);
    },

    async startDeviceUpgrade(subSysId, upgradeType) {
      if (!live) return stub.startDeviceUpgrade?.(subSysId, upgradeType) ?? null;
      return requireClient(client).put('/plant/subSys/upgrade', {
        subSysId,
        upgradeType,
      });
    },

    async getDeviceUpgradeResult(subSysId, upgradeType) {
      if (!live) return stub.getDeviceUpgradeResult?.(subSysId, upgradeType) ?? null;
      return requireClient(client).get('/plant/subSys/upgrade/latest/result', {
        query: {subSysId, upgradeType},
      });
    },
  });
}
