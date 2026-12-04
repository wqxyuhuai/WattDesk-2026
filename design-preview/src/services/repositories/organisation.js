import {
  mapCompanyTree,
  mapOrganisationCompany,
  mapOrganisationUsers,
  mapOrganisationVisitorPlantOptions,
  mapOrganisationVisitors,
} from '../adapters/organisation.js';
import {
  uploadAvatarFile,
  uploadAvatarThroughLocalProxy,
} from '../plant-picture-upload.js';

function requireClient(client) {
  if (!client) throw new Error('Live organisation data requires an API client.');
  return client;
}

export function createOrganisationRepository({
  client = null,
  stub = {},
} = {}) {
  const live = Boolean(client?.config?.live);
  let accessPromise = null;

  return Object.freeze({
    source: live ? client.config.source : 'stub',

    async getAccess() {
      if (!live) {
        return Object.freeze({
          userId: 'user-carl',
          companyId: 'company-wattdesk',
          roleNames: Object.freeze(['ADMIN', 'MANAGER']),
          canView: true,
          canViewTeam: true,
          canViewVisitors: true,
          canEditCompany: true,
          canEditUser: true,
          canResetPassword: true,
          canControlUser: true,
          canManageAuthority: true,
          canAddUser: true,
          canAddVisitor: true,
          canEditVisitor: true,
          canResetVisitorPassword: true,
          canControlVisitor: true,
          canDeleteVisitor: true,
        });
      }
      if (accessPromise) return accessPromise;
      accessPromise = (async () => {
        const user = await requireClient(client).get('/user/current');
        const userId = String(user?.userId || user?.id || '').trim();
        if (!userId) {
          return Object.freeze({
            userId: '',
            companyId: '',
            roleNames: Object.freeze([]),
            canView: false,
            canViewTeam: false,
            canViewVisitors: false,
            canEditCompany: false,
            canEditUser: false,
            canResetPassword: false,
            canControlUser: false,
            canManageAuthority: false,
            canAddUser: false,
            canAddVisitor: false,
            canEditVisitor: false,
            canResetVisitorPassword: false,
            canControlVisitor: false,
            canDeleteVisitor: false,
          });
        }
        const rows = await requireClient(client).get(
          `/permit/list/${encodeURIComponent(userId)}`,
        );
        const permissions = Array.isArray(rows) ? rows : [];
        const can = name => permissions.some(row =>
          String(row?.name || '') === name && row?.isGranted === true
        );
        return Object.freeze({
          userId,
          companyId: String(user?.companyId || ''),
          roleNames: Object.freeze(
            Array.isArray(user?.roleNameList) ? user.roleNameList.map(String) : [],
          ),
          canView: can('view/organization'),
          canViewTeam: can('view/organization/team_manage'),
          canViewVisitors: can('view/organization/visitor_manage'),
          canEditCompany: can('Edit_company_info'),
          canEditUser: can('Edit_org_account_info'),
          canResetPassword: can('Reset_user_password'),
          canControlUser: can('Control_org_account'),
          canManageAuthority: can('Edit_org_account_authority'),
          canAddUser: can('Add_company_account'),
          canAddVisitor: can('Add_visitor'),
          canEditVisitor: can('Edit_visitor'),
          canResetVisitorPassword: can('Reset_visitor_password'),
          canControlVisitor: can('Control_visitor_account'),
          canDeleteVisitor: can('Delete_visitor'),
        });
      })().catch(error => {
        accessPromise = null;
        throw error;
      });
      return accessPromise;
    },

    async listTree() {
      if (!live) return stub.listTree?.() ?? null;
      return mapCompanyTree(await requireClient(client).get('/company/tree'));
    },

    async getCompany(companyId) {
      const id = String(companyId || '').trim();
      if (!id) throw new Error('A company ID is required.');
      if (!live) return stub.getCompany?.(id) ?? null;
      return mapOrganisationCompany(
        await requireClient(client).get('/company/v2', {query: {companyId: id}}),
      );
    },

    async getCurrentCompany() {
      if (!live) return stub.getCurrentCompany?.() ?? stub.getCompany?.('company-wattdesk') ?? null;
      const current = await requireClient(client).get('/company/current');
      const companyId = String(current?.companyId || current?.id || '').trim();
      if (!companyId) return mapOrganisationCompany(current || {});
      const detail = await requireClient(client).get('/company/v2', {
        query: {companyId},
      });
      return mapOrganisationCompany({...current, ...detail});
    },

    async listUsers(companyId) {
      const id = String(companyId || '').trim();
      if (!id) return Object.freeze([]);
      if (!live) return stub.listUsers?.(id) ?? Object.freeze([]);
      return mapOrganisationUsers(
        await requireClient(client).get('/user/v2/list', {query: {companyId: id}}),
      );
    },

    async listVisitors(companyId) {
      const id = String(companyId || '').trim();
      if (!id) return Object.freeze([]);
      if (!live) return stub.listVisitors?.(id) ?? Object.freeze([]);
      return mapOrganisationVisitors(
        await requireClient(client).post(
          `/visitor/company/list/${encodeURIComponent(id)}`,
        ),
      );
    },

    async listVisitorPlants(companyId) {
      const id = String(companyId || '').trim();
      if (!id) return Object.freeze([]);
      if (!live) return stub.listVisitorPlants?.(id) ?? Object.freeze([]);
      return mapOrganisationVisitorPlantOptions(
        await requireClient(client).post(
          `/v2/plant/available/list/${encodeURIComponent(id)}`,
        ),
      );
    },

    async updateCompany(payload) {
      if (!live) return stub.updateCompany?.(payload) ?? null;
      return requireClient(client).put('/company', payload);
    },

    async createUser(payload) {
      if (!live) return stub.addUser?.(payload) ?? null;
      return requireClient(client).post('/user', payload);
    },

    async createVisitor(payload) {
      if (!live) return stub.addVisitor?.(payload) ?? null;
      return requireClient(client).post('/visitor/save', payload);
    },

    async updateVisitor(visitorId, payload) {
      if (!live) return stub.updateVisitor?.(visitorId, payload) ?? null;
      return requireClient(client).post('/visitor/update', {
        userId: visitorId,
        ...payload,
      });
    },

    async resetVisitorPassword(visitorId) {
      if (!live) return stub.resetVisitorPassword?.(visitorId) ?? true;
      return requireClient(client).post(
        `/visitor/password/reset/${encodeURIComponent(visitorId)}`,
      );
    },

    async setVisitorStatus(visitorId, status) {
      if (!live) return stub.setVisitorStatus?.(visitorId, status) ?? true;
      return requireClient(client).put('/visitor/status/update', {
        userId: visitorId,
        status,
      });
    },

    async deleteVisitor(visitorId) {
      if (!live) return stub.deleteVisitor?.(visitorId) ?? true;
      return requireClient(client).post(
        `/visitor/delete/${encodeURIComponent(visitorId)}`,
      );
    },

    async uploadAvatar(file) {
      if (!live) return stub.uploadAvatar?.(file) ?? '';
      const credentials = await requireClient(client).get('/oss/token');
      const localPreview =
        globalThis.location?.hostname === '127.0.0.1' ||
        globalThis.location?.hostname === 'localhost' ||
        globalThis.location?.hostname === '::1';
      return localPreview
        ? uploadAvatarThroughLocalProxy({file, credentials})
        : uploadAvatarFile({file, credentials});
    },

    async updateUser(userId, payload, {current = false} = {}) {
      if (!live) return stub.updateUser?.(userId, payload, {current}) ?? null;
      return requireClient(client).put(current ? '/user/current' : '/user', {
        userId,
        ...payload,
      });
    },

    async resetUserPassword(userId) {
      if (!live) return stub.resetUserPassword?.(userId) ?? true;
      return requireClient(client).put(
        `/user/password/reset/${encodeURIComponent(userId)}`,
      );
    },

    async setUserStatus(userId, status) {
      if (!live) return stub.setUserStatus?.(userId, status) ?? true;
      return requireClient(client).put('/user/status', {
        userId,
        status,
      });
    },

    async getUserPermissions(userId) {
      if (!live) return stub.getUserPermissions?.(userId) ?? [];
      const rows = await requireClient(client).get(
        `/user/permitGroup/relation/${encodeURIComponent(userId)}`,
      );
      return Array.isArray(rows) ? rows : [];
    },

    async updateUserPermissions(rows) {
      if (!live) return stub.updateUserPermissions?.(rows) ?? true;
      return requireClient(client).put('/user/permitGroup/relation', rows);
    },
  });
}
