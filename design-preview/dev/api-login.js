import {readApiConfig, setApiDataSource} from '../src/services/api-config.js';
import {tryCreateApiClient} from '../src/services/api-client.js';
import {apiUserMessage} from '../src/services/api-errors.js';
import {clearPlantsCache} from '../src/services/plants-cache.js';
import {clearPlantDetailCache} from '../src/services/plant-detail-cache.js';

const form = document.querySelector('#login-form');
const status = document.querySelector('#status');
const sessionBox = document.querySelector('#session');
const button = form.querySelector('button');
setApiDataSource('test');
const config = readApiConfig();
const client = tryCreateApiClient({config});
const nextValue = new URLSearchParams(location.search).get('next') || '/plants';
const nextPath = nextValue.startsWith('/') && !nextValue.startsWith('//') ? nextValue : '/plants';

function setMessage(message, error = false) {
  status.textContent = message;
  status.style.color = error ? '#b42318' : '#2563eb';
}

if (!config.live) {
  button.disabled = true;
  setMessage('Start the preview with npm run dev:test before signing in.', true);
} else if (!client) {
  button.disabled = true;
  setMessage('The API client is unavailable for this build.', true);
} else if (client.hasSession()) {
  form.hidden = true;
  sessionBox.hidden = false;
  sessionBox.textContent = 'A test session is already active in this tab.';
  const open = document.createElement('button');
  open.type = 'button';
  open.textContent = 'Open Plants';
  open.style.marginLeft = '12px';
  open.addEventListener('click', () => location.assign(nextPath));
  const clear = document.createElement('button');
  clear.type = 'button';
  clear.textContent = 'Clear session';
  clear.style.marginLeft = '8px';
  clear.style.background = '#52525b';
  const sample = document.createElement('button');
  sample.type = 'button';
  sample.textContent = 'Use sample data';
  sample.style.marginLeft = '8px';
  sample.style.background = '#52525b';
  clear.addEventListener('click', () => {
    client.clearSession();
    clearPlantsCache();
    clearPlantDetailCache();
    location.reload();
  });
  sample.addEventListener('click', () => {
    client.clearSession();
    clearPlantsCache();
    clearPlantDetailCache();
    setApiDataSource('stub');
    location.assign('/plants');
  });
  sessionBox.append(open, clear, sample);
}

form.addEventListener('submit', async event => {
  event.preventDefault();
  if (!client || !config.live) return;
  const data = new FormData(form);
  const username = String(data.get('username') || '').trim();
  const password = String(data.get('password') || '');
  if (!username || !password) {
    setMessage('Enter the test email and password.', true);
    return;
  }
  form.querySelector('input[type="password"]').value = '';
  button.disabled = true;
  setMessage('Signing in…');
  try {
    await client.login(username, password);
    clearPlantsCache();
    clearPlantDetailCache();
    setMessage('Signed in. Opening Plants…');
    location.assign(nextPath);
  } catch (error) {
    setMessage(apiUserMessage(error), true);
  } finally {
    button.disabled = false;
  }
});
