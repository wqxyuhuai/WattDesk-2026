function normalizeText(value) {
  if (value === null || value === undefined) return '';
  return String(value).trim();
}

function optionalText(value) {
  return normalizeText(value) || null;
}

function finiteNumber(value) {
  if (value === null || value === undefined || value === '') return null;
  return Number.isFinite(Number(value)) ? Number(value) : null;
}

function stringList(value) {
  return Object.freeze(
    (Array.isArray(value) ? value : [])
      .map(normalizeText)
      .filter(Boolean),
  );
}

export function mapCompanyTreeNode(record = {}) {
  const children = Array.isArray(record.children)
    ? record.children
      .filter(child => child && typeof child === 'object')
      .map(mapCompanyTreeNode)
    : [];
  return Object.freeze({
    id: normalizeText(record.id ?? record.companyId),
    parentId: optionalText(record.parentId),
    name: normalizeText(record.name ?? record.companyName) || 'Unnamed company',
    avatar: optionalText(record.avatar),
    weight: finiteNumber(record.weight),
    children: Object.freeze(children),
    raw: Object.freeze({...record}),
  });
}

export function mapCompanyTree(record) {
  if (!record || typeof record !== 'object') return null;
  return mapCompanyTreeNode(record);
}

export function mapOrganisationCompany(record = {}) {
  return Object.freeze({
    id: normalizeText(record.companyId ?? record.id),
    name: normalizeText(record.companyName ?? record.name) || 'Unnamed company',
    code: optionalText(record.companyCode),
    website: optionalText(record.website),
    avatar: optionalText(record.avatar),
    region: optionalText(record.region),
    regionName: optionalText(record.regionName),
    regionLocalName: optionalText(record.regionLocalName),
    address: optionalText(record.address),
    longitude: finiteNumber(record.longitude),
    latitude: finiteNumber(record.latitude),
    createdAt: finiteNumber(record.createTime),
    createdBy: optionalText(record.createName),
    contactId: optionalText(record.contactId),
    contactName: optionalText(record.contactName),
    contactEmail: optionalText(record.contactEmail),
    parentId: optionalText(record.parentId),
    parentName: optionalText(record.parentName),
    parentCode: optionalText(record.parentCode),
    plantCount: Math.max(0, finiteNumber(record.plantCount) || 0),
    ownerCount: Math.max(0, finiteNumber(record.ownerCount) || 0),
    raw: Object.freeze({...record}),
  });
}

export function mapOrganisationUser(record = {}) {
  const roleNames = stringList(record.roleNameList);
  const status = finiteNumber(record.status);
  return Object.freeze({
    id: normalizeText(record.userId ?? record.id),
    name: normalizeText(record.name) || normalizeText(record.email) || 'Unnamed user',
    email: optionalText(record.email),
    mobile: optionalText(record.mobile),
    position: optionalText(record.position),
    gender: finiteNumber(record.gender ?? record.sex),
    avatar: optionalText(record.avatar),
    companyId: optionalText(record.companyId),
    companyName: optionalText(record.companyName),
    roleNames,
    isAdmin: roleNames.includes('ADMIN'),
    active: status !== 0,
    status,
    createdAt: finiteNumber(record.createTime),
    raw: Object.freeze({...record}),
  });
}

export function mapOrganisationUsers(records = []) {
  return Object.freeze(
    (Array.isArray(records) ? records : [])
      .filter(record => record && typeof record === 'object')
      .map(mapOrganisationUser),
  );
}

export function mapOrganisationVisitor(record = {}) {
  const plants = Object.freeze(
    (Array.isArray(record.plantList) ? record.plantList : [])
      .filter(plant => plant && typeof plant === 'object')
      .map(plant => Object.freeze({
        id: normalizeText(plant.plantId ?? plant.id),
        name: normalizeText(plant.plantName ?? plant.name) || 'Unnamed plant',
        raw: Object.freeze({...plant}),
      }))
      .filter(plant => plant.id),
  );
  const accountStatus = finiteNumber(record.accountStatus);
  return Object.freeze({
    id: normalizeText(record.visitorId ?? record.id),
    name: normalizeText(record.name) || normalizeText(record.email) || 'Unnamed visitor',
    email: optionalText(record.email),
    mobile: optionalText(record.mobile),
    gender: finiteNumber(record.gender),
    companyId: optionalText(record.companyId),
    companyName: optionalText(record.companyName),
    active: accountStatus === 1,
    accountStatus,
    createdAt: finiteNumber(record.createTime),
    plants,
    raw: Object.freeze({...record}),
  });
}

export function mapOrganisationVisitors(records = []) {
  return Object.freeze(
    (Array.isArray(records) ? records : [])
      .filter(record => record && typeof record === 'object')
      .map(mapOrganisationVisitor),
  );
}

export function mapOrganisationVisitorPlantOptions(records = []) {
  return Object.freeze(
    (Array.isArray(records) ? records : [])
      .filter(record => record && typeof record === 'object')
      .map(record => Object.freeze({
        id: normalizeText(record.plantId ?? record.id),
        name: normalizeText(record.plantName ?? record.name) || 'Unnamed plant',
        raw: Object.freeze({...record}),
      }))
      .filter(plant => plant.id),
  );
}
