import {
  mapCompanyTree,
  mapOrganisationCompany,
  mapOrganisationUsers,
  mapOrganisationVisitors,
} from '../adapters/organisation.js';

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

    async updateCompany(payload) {
      if (!live) return stub.updateCompany?.(payload) ?? null;
      return requireClient(client).put('/company', payload);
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
