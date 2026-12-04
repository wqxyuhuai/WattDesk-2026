import {assetURL} from "../../components/icons.js";

function company(record) {
  return Object.freeze({...record});
}
function user(record) {
  return Object.freeze({
    roleNames: Object.freeze(record.roleNames || ['MANAGER']),
    active: record.active !== false,
    ...record,
  });
}

function visitor(record) {
  return Object.freeze({
    active: record.active !== false,
    plants: Object.freeze(record.plants || []),
    ...record,
  });
}

const COMPANIES = Object.freeze({
  "company-wattdesk": company({
    id: 'company-wattdesk',
    name: 'Wattsonic Technology',
    code: '951236',
    website: 'https://www.wattsonic.com',
    avatar: null,
    region: 'CN',
    regionName: 'China',
    address: 'Xinwu Qu, Wuxi Shi, Jiangsu, China',
    longitude: 120.362798,
    latitude: 31.506038,
    createdAt: Date.UTC(2023, 9, 26, 8, 44, 26),
    contactName: 'Carl Wang',
    contactEmail: 'carl.wang@wattsonic.com',
    parentName: null,
    plantCount: 236,
    ownerCount: 127,
  }),
  "company-mtec": company({
    id: 'company-mtec',
    name: 'M-TEC Energy Systems GmbH',
    code: '265928',
    website: 'www.mtec-systems.com',
    region: 'AT',
    regionName: 'Austria',
    address: 'Aumühlweg 20, 4812 Wiesen, Austria',
    longitude: 13.7549728,
    latitude: 47.9379963,
    createdAt: Date.UTC(2024, 2, 8, 9, 21, 37),
    contactName: 'Bernhard Breuer',
    contactEmail: 'b.breuer@mtec-systems.com',
    parentId: 'company-wattdesk',
    parentName: 'Wattsonic Technology',
    plantCount: 18,
    ownerCount: 44,
  }),
  "company-north": company({
    id: 'company-north',
    name: 'Wattsonic North Europe',
    code: '740185',
    website: 'www.wattsonic.com',
    region: 'SE',
    regionName: 'Sweden',
    address: 'Kungsgatan 8, 662 30 Åmål, Sweden',
    longitude: 12.7048,
    latitude: 59.0511,
    createdAt: Date.UTC(2025, 1, 12, 14, 18, 4),
    parentId: 'company-wattdesk',
    parentName: 'Wattsonic Technology',
    plantCount: 12,
    ownerCount: 8,
  }),
});

const TREE = Object.freeze({
  id: 'company-wattdesk',
  parentId: null,
  name: 'Wattsonic Technology',
  avatar: null,
  children: Object.freeze([
    Object.freeze({
      id: 'company-mtec',
      parentId: 'company-wattdesk',
      name: 'M-TEC Energy Systems GmbH',
      avatar: null,
      children: Object.freeze([
        Object.freeze({
          id: 'company-mtec-at',
          parentId: 'company-mtec',
          name: 'M-TEC Energie.Innovativ GmbH',
          avatar: null,
          children: Object.freeze([
            Object.freeze({
              id: 'company-mtec-service',
              parentId: 'company-mtec-at',
              name: 'M-TEC Service Europe',
              avatar: null,
              children: Object.freeze([]),
            }),
          ]),
        }),
      ]),
    }),
    Object.freeze({
      id: 'company-north',
      parentId: 'company-wattdesk',
      name: 'Wattsonic North Europe',
      avatar: null,
      children: Object.freeze([]),
    }),
  ]),
});

const USERS = Object.freeze({
  'company-wattdesk': Object.freeze([
    user({
      id: 'user-carl',
      name: 'Carl Wang',
      email: 'carl.wang@wattsonic.com',
      mobile: '+86 122 5550 1225',
      position: 'Product designer',
      gender: 1,
      avatar: null,
      roleNames: ['ADMIN', 'MANAGER'],
      createdAt: Date.UTC(2024, 1, 26, 8, 22, 30),
    }),
    user({
      id: 'user-anna',
      name: 'Anna Keller',
      email: 'anna.keller@wattsonic.com',
      mobile: '+49 561 4402 118',
      position: 'Regional operations',
      gender: 2,
      avatar: null,
      roleNames: ['MANAGER'],
      createdAt: Date.UTC(2025, 3, 3, 10, 40, 12),
    }),
    user({
      id: 'user-liam',
      name: 'Liam Novak',
      email: 'liam.novak@wattsonic.com',
      mobile: '+43 1 934 811',
      position: null,
      gender: 1,
      avatar: null,
      roleNames: ['MANAGER'],
      createdAt: Date.UTC(2025, 5, 18, 6, 12, 45),
    }),
    user({
      id: 'user-vera',
      name: 'Vera Hoffman',
      email: 'vera.hoffman@wattsonic.com',
      mobile: null,
      position: 'Service coordinator',
      gender: 2,
      avatar: null,
      roleNames: ['MANAGER'],
      active: false,
      createdAt: Date.UTC(2025, 8, 2, 15, 6, 8),
    }),
  ]),
  'company-mtec': Object.freeze([
    user({
      id: 'user-bernhard',
      name: 'Bernhard Breuer',
      email: 'b.breuer@mtec-systems.com',
      mobile: '+43 664 200 184',
      position: 'Managing director',
      gender: 1,
      avatar: null,
      roleNames: ['ADMIN', 'MANAGER'],
      createdAt: Date.UTC(2024, 2, 8, 9, 21, 37),
    }),
    user({
      id: 'user-elena',
      name: 'Elena Fischer',
      email: 'e.fischer@mtec-systems.com',
      mobile: '+43 664 200 217',
      position: 'Service lead',
      gender: 2,
      avatar: null,
      roleNames: ['MANAGER'],
      createdAt: Date.UTC(2025, 0, 16, 11, 32, 2),
    }),
  ]),
  'company-north': Object.freeze([
    user({
      id: 'user-elin',
      name: 'Elin Sjöberg',
      email: 'elin.sjoberg@wattsonic.se',
      mobile: '+46 70 418 22 10',
      position: 'Regional manager',
      gender: 2,
      avatar: null,
      roleNames: ['ADMIN', 'MANAGER'],
      createdAt: Date.UTC(2025, 1, 12, 14, 18, 4),
    }),
  ]),
});

const VISITORS = Object.freeze({
  'company-wattdesk': Object.freeze([
    visitor({
      id: 'visitor-martin',
      name: 'Martin Weber',
      email: 'martin.weber@example.com',
      mobile: '+49 151 220 3381',
      createdAt: Date.UTC(2025, 4, 6, 7, 18, 9),
      plants: Object.freeze([
        Object.freeze({id: 'p02', name: 'Westpark rooftop'}),
        Object.freeze({id: 'p05', name: 'Neue Messe Süd'}),
      ]),
    }),
    visitor({
      id: 'visitor-sara',
      name: 'Sara Lind',
      email: 'sara.lind@example.com',
      mobile: null,
      active: false,
      createdAt: Date.UTC(2025, 6, 19, 13, 42, 12),
      plants: Object.freeze([]),
    }),
  ]),
  'company-mtec': Object.freeze([
    visitor({
      id: 'visitor-hans',
      name: 'Hans Gruber',
      email: 'hans.gruber@example.at',
      mobile: '+43 660 551 728',
      createdAt: Date.UTC(2025, 2, 22, 9, 7, 18),
      plants: Object.freeze([
        Object.freeze({id: 'p01', name: 'Sunrise Solar Station'}),
      ]),
    }),
  ]),
  'company-north': Object.freeze([]),
});

const VISITOR_PLANT_OPTIONS = Object.freeze({
  'company-wattdesk': Object.freeze([
    {id:'p01',name:'Sunrise Solar Station'},
    {id:'p02',name:'Westpark rooftop'},
    {id:'p03',name:'Lipovec'},
    {id:'p04',name:'Northwind commercial'},
    {id:'p05',name:'Neue Messe Süd'},
    {id:'p06',name:'Riverside warehouse'},
  ]),
  'company-mtec': Object.freeze([
    {id:'p01',name:'Sunrise Solar Station'},
    {id:'p07',name:'Vienna office array'},
  ]),
  'company-north': Object.freeze([
    {id:'p08',name:'Åmål harbor rooftop'},
  ]),
});

const permissionTemplates = () => [
  {permitGroupId:'plants',permitGroupName:'Plants',displayStatus:1,icon:assetURL('asset-6.svg')},
  {permitGroupId:'service',permitGroupName:'Service tickets',displayStatus:1,icon:assetURL('icons/settings/networking.svg')},
  {permitGroupId:'energy',permitGroupName:'Energy analytics',displayStatus:0,icon:assetURL('statistics.svg')},
  {permitGroupId:'reports',permitGroupName:'Reports and exports',displayStatus:0,icon:assetURL('icons/settings/parameter-export.svg')},
];

export function createStubOrganisationStore() {
  const companyOverrides = new Map();
  const userOverrides = new Map();
  const visitorOverrides = new Map();
  const createdUsers = new Map();
  const createdVisitors = new Map();
  const deletedVisitors = new Set();
  let createdUserSequence = 0;
  let createdVisitorSequence = 0;
  const companyFor = companyId => companyOverrides.get(companyId) || COMPANIES[companyId];
  const usersFor = companyId => [
    ...(USERS[companyId] || USERS['company-mtec']),
    ...(createdUsers.get(companyId) || []),
  ]
    .map(user => userOverrides.get(user.id) || user);
  const visitorsFor = companyId => [
    ...(VISITORS[companyId] || Object.freeze([])),
    ...(createdVisitors.get(companyId) || []),
  ]
    .filter(visitor => !deletedVisitors.has(visitor.id))
    .map(visitor => visitorOverrides.get(visitor.id) || visitor);

  return Object.freeze({
    listTree() {
      return TREE;
    },
    getCompany(companyId) {
      const direct = companyFor(companyId);
      if (direct) return direct;
      const fallback = COMPANIES['company-mtec'];
      return Object.freeze({
        ...fallback,
        id: companyId,
        name: companyId === 'company-mtec-at'
          ? 'M-TEC Energie.Innovativ GmbH'
          : 'M-TEC Service Europe',
        code: companyId === 'company-mtec-at' ? '814503' : '682914',
        parentId: 'company-mtec',
        parentName: 'M-TEC Energy Systems GmbH',
        plantCount: companyId === 'company-mtec-at' ? 7 : 3,
        ownerCount: companyId === 'company-mtec-at' ? 16 : 6,
      });
    },
    getCurrentCompany() {
      return companyFor('company-wattdesk');
    },
    listUsers(companyId) {
      return usersFor(companyId);
    },
    listVisitors(companyId) {
      return visitorsFor(companyId);
    },
    listVisitorPlants(companyId) {
      return VISITOR_PLANT_OPTIONS[companyId] || VISITOR_PLANT_OPTIONS['company-mtec'];
    },
    updateCompany(payload) {
      const current = companyFor(payload.id || payload.companyId || 'company-wattdesk');
      const updated = Object.freeze({
        ...current,
        ...payload,
        id: payload.id || payload.companyId || current.id,
        name: payload.companyName || payload.name || current.name,
      });
      companyOverrides.set(updated.id, updated);
      return updated;
    },
    uploadAvatar(file) {
      return new Promise((resolve, reject) => {
        if (!file || !/^image\/(?:png|jpeg)$/.test(file.type)) {
          reject(new Error('Select a JPEG or PNG logo to upload.'));
          return;
        }
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Company logo could not be read.'));
        reader.readAsDataURL(file);
      });
    },
    addUser(payload) {
      const companyId = payload.companyId || 'company-wattdesk';
      const created = Object.freeze({
        id: `user-created-${++createdUserSequence}`,
        companyId,
        name: payload.name,
        email: payload.email,
        mobile: payload.mobile || null,
        position: payload.position || null,
        gender: Number(payload.sex),
        avatar: null,
        roleNames: Object.freeze(['MANAGER']),
        active: true,
        createdAt: Date.now(),
      });
      createdUsers.set(companyId, [
        ...(createdUsers.get(companyId) || []),
        created,
      ]);
      return created;
    },
    addVisitor(payload) {
      const companyId = payload.companyId || 'company-wattdesk';
      const available = VISITOR_PLANT_OPTIONS[companyId] || [];
      const selected = new Set((payload.plantIds || []).map(String));
      const created = Object.freeze({
        id: `visitor-created-${++createdVisitorSequence}`,
        companyId,
        name: payload.name,
        email: payload.email,
        mobile: payload.mobile || null,
        gender: Number(payload.gender),
        active: true,
        accountStatus: 1,
        createdAt: Date.now(),
        plants: Object.freeze(
          available
            .filter(plant => selected.has(String(plant.id)))
            .map(plant => Object.freeze({...plant})),
        ),
      });
      createdVisitors.set(companyId, [
        ...(createdVisitors.get(companyId) || []),
        created,
      ]);
      return created;
    },
    updateVisitor(visitorId, payload) {
      const companyId = [...Object.keys(VISITORS)].find(id =>
        visitorsFor(id).some(visitor => visitor.id === visitorId)
      ) || 'company-wattdesk';
      const base = visitorsFor(companyId).find(visitor => visitor.id === visitorId);
      const updated = Object.freeze({
        ...base,
        ...payload,
        id: visitorId,
        gender: Number(payload.sex ?? payload.gender ?? base?.gender ?? 1),
      });
      visitorOverrides.set(visitorId, updated);
      return updated;
    },
    resetVisitorPassword() {
      return true;
    },
    setVisitorStatus(visitorId, status) {
      const companyId = [...Object.keys(VISITORS)].find(id =>
        visitorsFor(id).some(visitor => visitor.id === visitorId)
      ) || 'company-wattdesk';
      const base = visitorsFor(companyId).find(visitor => visitor.id === visitorId);
      const updated = Object.freeze({
        ...base,
        active: Number(status) === 1,
        accountStatus: Number(status),
      });
      visitorOverrides.set(visitorId, updated);
      return true;
    },
    deleteVisitor(visitorId) {
      deletedVisitors.add(visitorId);
      return true;
    },
    updateUser(userId, payload) {
      const base = usersFor(payload.companyId || 'company-wattdesk')
        .find(user => user.id === userId);
      const updated = Object.freeze({
        ...base,
        ...payload,
        id: userId,
        gender: Number(payload.sex),
      });
      userOverrides.set(userId, updated);
      return updated;
    },
    resetUserPassword() {
      return true;
    },
    setUserStatus(userId, status) {
      const companyId = [...Object.keys(USERS)].find(id =>
        usersFor(id).some(user => user.id === userId)
      ) || 'company-wattdesk';
      const base = usersFor(companyId).find(user => user.id === userId);
      const updated = Object.freeze({...base, active: Number(status) !== 0, status});
      userOverrides.set(userId, updated);
      return true;
    },
    getUserPermissions() {
      return permissionTemplates().map(item=>({...item}));
    },
    updateUserPermissions(rows) {
      return Array.isArray(rows);
    },
  });
}
