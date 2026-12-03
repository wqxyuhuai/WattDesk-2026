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
          canView: true,
          canViewTeam: true,
          canViewVisitors: true,
          canEditCompany: false,
          canAddUser: false,
          canAddVisitor: false,
        });
      }
      if (accessPromise) return accessPromise;
      accessPromise = (async () => {
        const user = await requireClient(client).get('/user/current');
        const userId = String(user?.userId || user?.id || '').trim();
        if (!userId) {
          return Object.freeze({
            canView: false,
            canViewTeam: false,
            canViewVisitors: false,
            canEditCompany: false,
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
          canView: can('view/organization'),
          canViewTeam: can('view/organization/team_manage'),
          canViewVisitors: can('view/organization/visitor_manage'),
          canEditCompany: can('Edit_company_info'),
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
  });
}
