const DEFAULT_OSS = Object.freeze({
  region: 'oss-cn-shanghai',
  bucket: 'wattsonic-download',
  domain: 'https://oss.wattsonic.com',
  directory: 'desk-v4-test',
});

const MAX_FILE_SIZE = 10 * 1024 * 1024;
const MAX_TICKET_FILE_SIZE = 20 * 1024 * 1024;
const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png']);

function encodePath(value) {
  return String(value)
    .split('/')
    .map(segment => encodeURIComponent(segment))
    .join('/');
}

function toHex(bytes) {
  return [...new Uint8Array(bytes)]
    .map(byte => byte.toString(16).padStart(2, '0'))
    .join('');
}

async function sha256(value) {
  const data = new TextEncoder().encode(String(value));
  return toHex(await globalThis.crypto.subtle.digest('SHA-256', data));
}

async function hmac(key, value) {
  const cryptoKey = await globalThis.crypto.subtle.importKey(
    'raw',
    key instanceof Uint8Array ? key : new TextEncoder().encode(String(key)),
    {name: 'HMAC', hash: 'SHA-256'},
    false,
    ['sign'],
  );
  return new Uint8Array(
    await globalThis.crypto.subtle.sign(
      'HMAC',
      cryptoKey,
      new TextEncoder().encode(String(value)),
    ),
  );
}

function formatOssDate(value = new Date()) {
  return value.toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d{3}Z$/, 'Z');
}

function dateDirectory(value = new Date()) {
  return value.toISOString().slice(0, 10);
}

function objectUUID() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  const random = () => Math.random().toString(16).slice(2).padEnd(8, '0');
  return `${random()}${random()}-${random()}-${random()}-${random()}-${random()}${random()}`;
}

export function plantPictureObjectName(file, {
  directory = DEFAULT_OSS.directory,
  now = new Date(),
} = {}) {
  const fileName = String(file?.name || 'plant-picture').replaceAll('\\', '/').split('/').at(-1);
  return `${directory}/plantPicture/${dateDirectory(now)}/${objectUUID()}/${fileName}`;
}

export function avatarObjectName(file, {
  directory = DEFAULT_OSS.directory,
  now = new Date(),
} = {}) {
  const fileName = String(file?.name || 'avatar').replaceAll('\\', '/').split('/').at(-1);
  return `${directory}/avatar/${dateDirectory(now)}/${objectUUID()}/${fileName}`;
}

export function serviceTicketObjectName(file, {
  directory = DEFAULT_OSS.directory,
  now = new Date(),
} = {}) {
  const fileName = String(file?.name || 'ticket-file').replaceAll('\\', '/').split('/').at(-1);
  return `${directory}/service-ticket/${dateDirectory(now)}/${objectUUID()}/${fileName}`;
}

async function signedHeaders({
  accessKeyId,
  accessKeySecret,
  securityToken,
  region,
  bucket,
  objectName,
  contentType,
  now,
}) {
  const timestamp = formatOssDate(now);
  const date = timestamp.slice(0, 8);
  const headers = {
    'content-type': contentType,
    'x-oss-content-sha256': 'UNSIGNED-PAYLOAD',
    'x-oss-date': timestamp,
    'x-oss-object-acl': 'public-read',
    'x-oss-security-token': securityToken,
  };
  const canonicalHeaders = Object.entries(headers)
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([key, value]) => `${key}:${String(value).trim()}\n`)
    .join('');
  const canonicalRequest = [
    'PUT',
    `/${bucket}/${encodePath(objectName)}`,
    '',
    canonicalHeaders,
    '',
    'UNSIGNED-PAYLOAD',
  ].join('\n');
  const scope = `${date}/${region}/oss/aliyun_v4_request`;
  const stringToSign = [
    'OSS4-HMAC-SHA256',
    timestamp,
    scope,
    await sha256(canonicalRequest),
  ].join('\n');
  const signingDate = await hmac(`aliyun_v4${accessKeySecret}`, date);
  const signingRegion = await hmac(signingDate, region);
  const signingService = await hmac(signingRegion, 'oss');
  const signingKey = await hmac(signingService, 'aliyun_v4_request');
  const signature = toHex(await hmac(signingKey, stringToSign));

  return {
    ...headers,
    authorization:
      `OSS4-HMAC-SHA256 Credential=${accessKeyId}/${scope},Signature=${signature}`,
  };
}

export async function uploadPlantPictureFile({
  file,
  credentials,
  fetchImpl = globalThis.fetch,
  config = DEFAULT_OSS,
  now = new Date(),
  objectName: requestedObjectName = '',
}) {
  if (!(file instanceof Blob)) {
    throw new Error('Select a JPEG or PNG picture to upload.');
  }
  if (!ALLOWED_TYPES.has(file.type)) {
    throw new Error('Only JPEG and PNG pictures can be uploaded.');
  }
  if (file.size >= MAX_FILE_SIZE) {
    throw new Error('Each picture must be smaller than 10MB.');
  }
  if (typeof fetchImpl !== 'function') {
    throw new Error('This browser cannot upload plant pictures.');
  }
  const accessKeyId = String(credentials?.accessKeyId || '');
  const accessKeySecret = String(credentials?.accessKeySecret || '');
  const securityToken = String(credentials?.securityToken || '');
  if (!accessKeyId || !accessKeySecret || !securityToken) {
    throw new Error('The picture upload service returned incomplete credentials.');
  }

  const objectName = requestedObjectName ||
    plantPictureObjectName(file, {directory: config.directory, now});
  const headers = await signedHeaders({
    accessKeyId,
    accessKeySecret,
    securityToken,
    region: config.region.replace(/^oss-/, ''),
    bucket: config.bucket,
    objectName,
    contentType: file.type,
    now,
  });
  const endpoint =
    `https://${config.bucket}.${config.region}.aliyuncs.com/${encodePath(objectName)}`;
  const response = await fetchImpl(endpoint, {
    method: 'PUT',
    headers,
    body: file,
  });
  if (!response.ok) {
    const details = typeof response.text === 'function'
      ? await response.text().catch(() => '')
      : '';
    const code = details.match(/<Code>([^<]+)<\/Code>/)?.[1];
    const message = details.match(/<Message>([^<]+)<\/Message>/)?.[1];
    throw new Error(
      code || message
        ? `Picture upload failed: ${code ? `${code}: ` : ''}${message || 'Unknown OSS error.'}`
        : `Picture upload failed with HTTP ${response.status}.`,
    );
  }
  return `${config.domain.replace(/\/+$/, '')}/${objectName}`;
}

export async function uploadAvatarFile({
  file,
  credentials,
  fetchImpl = globalThis.fetch,
  config = DEFAULT_OSS,
  now = new Date(),
} = {}) {
  return uploadPlantPictureFile({
    file,
    credentials,
    fetchImpl,
    config,
    now,
    objectName: avatarObjectName(file, {directory: config.directory, now}),
  });
}

export async function uploadServiceTicketFile({
  file,
  credentials,
  fetchImpl = globalThis.fetch,
  config = DEFAULT_OSS,
  now = new Date(),
  objectName: requestedObjectName = '',
}) {
  if (!(file instanceof Blob)) {
    throw new Error('Select a ticket attachment to upload.');
  }
  if (file.size >= MAX_TICKET_FILE_SIZE) {
    throw new Error('Each ticket attachment must be smaller than 20MB.');
  }
  if (typeof fetchImpl !== 'function') {
    throw new Error('This browser cannot upload ticket attachments.');
  }
  const accessKeyId = String(credentials?.accessKeyId || '');
  const accessKeySecret = String(credentials?.accessKeySecret || '');
  const securityToken = String(credentials?.securityToken || '');
  if (!accessKeyId || !accessKeySecret || !securityToken) {
    throw new Error('The ticket upload service returned incomplete credentials.');
  }

  const objectName = requestedObjectName ||
    serviceTicketObjectName(file, {directory: config.directory, now});
  const contentType = file.type || 'application/octet-stream';
  const headers = await signedHeaders({
    accessKeyId,
    accessKeySecret,
    securityToken,
    region: config.region.replace(/^oss-/, ''),
    bucket: config.bucket,
    objectName,
    contentType,
    now,
  });
  const endpoint =
    `https://${config.bucket}.${config.region}.aliyuncs.com/${encodePath(objectName)}`;
  const response = await fetchImpl(endpoint, {
    method: 'PUT',
    headers,
    body: file,
  });
  if (!response.ok) {
    const details = typeof response.text === 'function'
      ? await response.text().catch(() => '')
      : '';
    const code = details.match(/<Code>([^<]+)<\/Code>/)?.[1];
    const message = details.match(/<Message>([^<]+)<\/Message>/)?.[1];
    throw new Error(
      code || message
        ? `Ticket upload failed: ${code ? `${code}: ` : ''}${message || 'Unknown OSS error.'}`
        : `Ticket upload failed with HTTP ${response.status}.`,
    );
  }
  return `${config.domain.replace(/\/+$/, '')}/${objectName}`;
}

export function createPlantPictureUploader({
  getCredentials,
  fetchImpl = globalThis.fetch,
  config = DEFAULT_OSS,
} = {}) {
  return async files => {
    if (typeof getCredentials !== 'function') {
      throw new Error('The picture upload service is not available.');
    }
    const credentials = await getCredentials();
    return Promise.all(
      [...files].map(file => uploadPlantPictureFile({
        file,
        credentials,
        fetchImpl,
        config,
      })),
    );
  };
}

export async function uploadPlantPictureThroughLocalProxy({
  file,
  credentials,
  fetchImpl = globalThis.fetch,
}) {
  if (!(file instanceof Blob)) {
    throw new Error('Select a JPEG or PNG picture to upload.');
  }
  if (!ALLOWED_TYPES.has(file.type)) {
    throw new Error('Only JPEG and PNG pictures can be uploaded.');
  }
  if (file.size >= MAX_FILE_SIZE) {
    throw new Error('Each picture must be smaller than 10MB.');
  }
  const response = await fetchImpl('/dev/plant-picture-upload', {
    method: 'POST',
    headers: {
      'Content-Type': file.type,
      'X-WattDesk-File-Name': encodeURIComponent(file.name || 'plant-picture'),
      'X-WattDesk-OSS-Credentials': encodeURIComponent(JSON.stringify(credentials)),
    },
    body: file,
  });
  const payload = await response.json().catch(() => null);
  if (!response.ok || !payload?.url) {
    throw new Error(payload?.message || 'Plant picture upload failed.');
  }
  return payload.url;
}

export async function uploadAvatarThroughLocalProxy({
  file,
  credentials,
  fetchImpl = globalThis.fetch,
}) {
  if (!(file instanceof Blob)) {
    throw new Error('Select a JPEG or PNG picture to upload.');
  }
  if (!ALLOWED_TYPES.has(file.type)) {
    throw new Error('Only JPEG and PNG pictures can be uploaded.');
  }
  if (file.size >= MAX_FILE_SIZE) {
    throw new Error('Each picture must be smaller than 10MB.');
  }
  const response = await fetchImpl('/dev/avatar-upload', {
    method: 'POST',
    headers: {
      'Content-Type': file.type,
      'X-WattDesk-File-Name': encodeURIComponent(file.name || 'avatar'),
      'X-WattDesk-OSS-Credentials': encodeURIComponent(JSON.stringify(credentials)),
    },
    body: file,
  });
  const payload = await response.json().catch(() => null);
  if (!response.ok || !payload?.url) {
    throw new Error(payload?.message || 'Avatar upload failed.');
  }
  return payload.url;
}

export async function uploadServiceTicketFileThroughLocalProxy({
  file,
  credentials,
  fetchImpl = globalThis.fetch,
}) {
  if (!(file instanceof Blob)) {
    throw new Error('Select a ticket attachment to upload.');
  }
  if (file.size >= MAX_TICKET_FILE_SIZE) {
    throw new Error('Each ticket attachment must be smaller than 20MB.');
  }
  const response = await fetchImpl('/dev/ticket-file-upload', {
    method: 'POST',
    headers: {
      'Content-Type': file.type || 'application/octet-stream',
      'X-WattDesk-File-Name': encodeURIComponent(file.name || 'ticket-file'),
      'X-WattDesk-OSS-Credentials': encodeURIComponent(JSON.stringify(credentials)),
    },
    body: file,
  });
  const payload = await response.json().catch(() => null);
  if (!response.ok || !payload?.url) {
    throw new Error(payload?.message || 'Ticket file upload failed.');
  }
  return payload.url;
}

