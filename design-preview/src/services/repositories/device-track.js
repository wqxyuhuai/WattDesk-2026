import {mapTrackedDeviceList} from '../adapters/device-track.js';

function requireClient(client) {
  if (!client) throw new Error('Live Device track data requires an API client.');
  return client;
}

export function createDeviceTrackRepository({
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
          canRead: true,
          plantLanding: 'overview',
        });
      }
      if (accessPromise) return accessPromise;
      accessPromise = (async () => {
        const user = await requireClient(client).get('/user/current');
        const userId = String(user?.userId || user?.id || '').trim();
        if (!userId) {
          return Object.freeze({
            canRead: true,
            plantLanding: 'overview',
          });
        }
        const rows = await requireClient(client).get(
          `/permit/list/${encodeURIComponent(userId)}`,
        );
        const permissions = Array.isArray(rows) ? rows : [];
        const matching = permissions
          .filter(row => String(row?.name || '') === 'Device_track');
        const hasAuthority = name => {
          const matches = permissions.filter(row => String(row?.name || '') === name);
          return matches.length === 0 || matches.some(row => row?.isGranted === true);
        };
        const plantLanding = hasAuthority('view/plant_list/overview_page')
          ? 'overview'
          : hasAuthority('view/plant_list/device_page')
            ? 'devices'
            : hasAuthority('view/plant_list/plant_info_page')
              ? 'site-v2'
              : null;
        // The online permission helper leaves a capability enabled when the
        // permission is not configured at all. Only an explicit denial hides it.
        return Object.freeze({
          canRead: matching.length === 0 || matching.some(row => row?.isGranted === true),
          plantLanding,
        });
      })().catch(error => {
        accessPromise = null;
        throw error;
      });
      return accessPromise;
    },

    async search(sn, {signal = null} = {}) {
      const keyword = String(sn ?? '').trim();
      if (!keyword) return Object.freeze([]);
      if (!live) {
        return mapTrackedDeviceList(stub.search?.(keyword) ?? []);
      }
      const records = await requireClient(client).get(
        `/plant/product/search/${encodeURIComponent(keyword)}`,
        {signal},
      );
      return mapTrackedDeviceList(records);
    },
  });
}
