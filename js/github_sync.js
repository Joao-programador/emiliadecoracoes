// =============================================================================
// SINCRONIZACAO EM NUVEM VIA GITHUB API (state/studio_state.json)
// =============================================================================
import { STORAGE_KEY } from './constants.js';
import { CUSTOM_CATALOG_STORAGE } from './ai_config.js';
import { normalizeCustomItem } from './custom_catalog.js';

export const GH_OWNER = 'Joao-programador';
export const GH_REPO = 'emiliadecoracoes';
export const GH_BRANCH = 'main';
export const GH_STATE_PATH = 'state/studio_state.json';
export const GH_PAGES_URL = 'https://joao-programador.github.io/emiliadecoracoes/';
export const GH_TOKEN_STORAGE = 'minha_casa_3d_gh_token';
export const GH_SYNC_TS_STORAGE = 'minha_casa_3d_sync_ts';

const CONTENTS_API = `https://api.github.com/repos/${GH_OWNER}/${GH_REPO}/contents/${GH_STATE_PATH}`;
const RAW_URL = `https://raw.githubusercontent.com/${GH_OWNER}/${GH_REPO}/${GH_BRANCH}/${GH_STATE_PATH}`;

function encodeBase64Utf8(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin);
}

function decodeBase64Utf8(b64) {
  const clean = String(b64 || '').replace(/\s+/g, '');
  const bin = atob(clean);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

export function getGithubToken() {
  try {
    return (localStorage.getItem(GH_TOKEN_STORAGE) || '').trim();
  } catch {
    return '';
  }
}

export function setGithubToken(token) {
  try {
    const clean = (token || '').trim();
    if (clean) localStorage.setItem(GH_TOKEN_STORAGE, clean);
    else localStorage.removeItem(GH_TOKEN_STORAGE);
  } catch {}
}

function getLastSyncTs() {
  try {
    return (localStorage.getItem(GH_SYNC_TS_STORAGE) || '').trim();
  } catch {
    return '';
  }
}

function setLastSyncTs(ts) {
  try {
    if (ts) localStorage.setItem(GH_SYNC_TS_STORAGE, ts);
  } catch {}
}

function makeHeaders(token, hasJsonBody = false) {
  const h = { Accept: 'application/vnd.github+json' };
  if (token) h.Authorization = `Bearer ${token}`;
  if (hasJsonBody) h['Content-Type'] = 'application/json';
  return h;
}

export async function fetchCloudState(token = getGithubToken()) {
  const apiUrl = `${CONTENTS_API}?ref=${encodeURIComponent(GH_BRANCH)}&t=${Date.now()}`;
  try {
    const res = await fetch(apiUrl, { headers: makeHeaders(token), cache: 'no-store' });
    if (res.ok) {
      const json = await res.json();
      const decoded = decodeBase64Utf8(json.content || '');
      return { sha: json.sha || null, data: JSON.parse(decoded) };
    }
    if (res.status === 404) {
      return { sha: null, data: null };
    }
    if (res.status === 403 || res.status === 429) {
      const rawRes = await fetch(`${RAW_URL}?t=${Date.now()}`, { cache: 'no-store' });
      if (rawRes.ok) {
        return { sha: null, data: await rawRes.json() };
      }
      throw new Error('Limite temporario da API do GitHub atingido. Tente novamente em instantes.');
    }
    if (res.status === 401) {
      throw new Error('Token do GitHub invalido ou expirado. Atualize o token em Nuvem.');
    }
    throw new Error(`Erro ao ler estado no GitHub (HTTP ${res.status}).`);
  } catch (err) {
    if (err instanceof TypeError) {
      const rawRes = await fetch(`${RAW_URL}?t=${Date.now()}`, { cache: 'no-store' }).catch(() => null);
      if (rawRes && rawRes.ok) {
        return { sha: null, data: await rawRes.json() };
      }
      throw new Error('Erro de rede ao conectar com o GitHub. Verifique sua internet.');
    }
    throw err;
  }
}

async function fetchCurrentSha(token) {
  const res = await fetch(`${CONTENTS_API}?ref=${encodeURIComponent(GH_BRANCH)}&t=${Date.now()}`, {
    headers: makeHeaders(token),
    cache: 'no-store'
  });
  if (res.status === 404) return null;
  if (res.status === 401) throw new Error('Token do GitHub invalido ou expirado.');
  if (!res.ok) throw new Error(`Falha ao verificar versao no GitHub (HTTP ${res.status}).`);
  const json = await res.json();
  return json.sha || null;
}

export async function pushCloudState({ snapshot, customCatalog }) {
  const token = getGithubToken();
  if (!token) {
    throw new Error('Configure seu token do GitHub antes de enviar alteracoes.');
  }

  const updatedAt = new Date().toISOString();
  const payload = {
    version: 1,
    updatedAt,
    snapshot,
    customCatalog: Array.isArray(customCatalog) ? customCatalog : []
  };
  const encodedContent = encodeBase64Utf8(JSON.stringify(payload, null, 2));

  const putOnce = async (sha) => {
    const body = {
      message: 'chore(sync): atualizar estado salvo',
      content: encodedContent,
      branch: GH_BRANCH
    };
    if (sha) body.sha = sha;
    return fetch(CONTENTS_API, {
      method: 'PUT',
      headers: makeHeaders(token, true),
      body: JSON.stringify(body)
    });
  };

  try {
    let sha = await fetchCurrentSha(token);
    let res = await putOnce(sha);
    if (res.status === 409) {
      sha = await fetchCurrentSha(token);
      res = await putOnce(sha);
    }
    if (res.status === 401) {
      throw new Error('Token invalido ou expirado. Gere um novo Fine-Grained Token.');
    }
    if (res.status === 403) {
      throw new Error('Token sem permissao Contents: Read and write neste repositorio.');
    }
    if (!res.ok) {
      let msg = '';
      try { msg = (await res.json())?.message || ''; } catch {}
      throw new Error(msg ? `Erro do GitHub (${res.status}): ${msg}` : `Erro ao gravar no GitHub (HTTP ${res.status}).`);
    }
    setLastSyncTs(updatedAt);
    return { updatedAt };
  } catch (err) {
    if (err instanceof TypeError) {
      throw new Error('Erro de rede ao gravar no GitHub. Tente novamente em instantes.');
    }
    throw err;
  }
}

export function createGithubSyncUi(deps) {
  const {
    getSnapshot,
    getCustomItems,
    hydrateCustomCatalog,
    saveCustomCatalog,
    restoreFromSnapshot,
    renderInventory,
    showToast
  } = deps;

  const modalEl = document.getElementById('gh-sync-modal');
  const statusEl = document.getElementById('gh-sync-status');
  const tokenInput = document.getElementById('gh-token-input');
  const pushBtn = document.getElementById('gh-push-now');
  const pullBtn = document.getElementById('gh-pull-now');

  function formatTs(iso) {
    if (!iso) return 'ainda sem envio';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
  }

  function refreshStatus(customMsg = null) {
    if (!statusEl) return;
    if (customMsg) {
      statusEl.textContent = customMsg;
      return;
    }
    const hasTok = Boolean(getGithubToken());
    const last = formatTs(getLastSyncTs());
    statusEl.textContent = hasTok
      ? `Token configurado neste navegador. Ultima sincronizacao: ${last}.`
      : `Modo leitura ativo (sem token). Ultima sincronizacao: ${last}.`;
  }

  function applyCloudPayload(data) {
    if (!data || !data.snapshot) return false;
    const rawCustom = Array.isArray(data.customCatalog) ? data.customCatalog : [];
    const seen = new Set();
    const cleanCustom = [];
    for (const entry of rawCustom) {
      const norm = normalizeCustomItem({ ...entry, id: entry?.id }, seen);
      if (norm) {
        seen.add(norm.id);
        cleanCustom.push(norm);
      }
    }
    try {
      localStorage.setItem(CUSTOM_CATALOG_STORAGE, JSON.stringify(cleanCustom));
    } catch {}
    hydrateCustomCatalog(cleanCustom);
    saveCustomCatalog(getCustomItems());
    restoreFromSnapshot(data.snapshot);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data.snapshot));
    } catch {}
    if (data.updatedAt) setLastSyncTs(data.updatedAt);
    renderInventory();
    return true;
  }

  function openModal() {
    if (!modalEl) return;
    if (tokenInput) tokenInput.value = getGithubToken();
    refreshStatus();
    modalEl.classList.remove('hidden');
    modalEl.classList.add('flex');
    tokenInput?.focus();
  }

  function closeModal() {
    if (!modalEl) return;
    modalEl.classList.add('hidden');
    modalEl.classList.remove('flex');
  }

  async function pushNow(silent = false) {
    if (pushBtn) pushBtn.disabled = true;
    try {
      refreshStatus('Enviando para o GitHub...');
      const { updatedAt } = await pushCloudState({
        snapshot: getSnapshot(),
        customCatalog: getCustomItems()
      });
      refreshStatus(`Sincronizado com o GitHub em ${formatTs(updatedAt)}.`);
      showToast('Estado enviado para o GitHub');
      return true;
    } catch (err) {
      const msg = err && err.message ? err.message : 'Nao foi possivel enviar para o GitHub.';
      refreshStatus(msg);
      if (!silent) showToast(msg);
      return false;
    } finally {
      if (pushBtn) pushBtn.disabled = false;
    }
  }

  async function pullNow() {
    if (pullBtn) pullBtn.disabled = true;
    try {
      refreshStatus('Buscando versao mais recente no GitHub...');
      const { data } = await fetchCloudState();
      if (!data || !data.snapshot) {
        refreshStatus('Nenhum estado salvo na nuvem ainda.');
        showToast('Nuvem ainda sem estado salvo');
        return false;
      }
      applyCloudPayload(data);
      refreshStatus(`Estado carregado do GitHub (${formatTs(data.updatedAt)}).`);
      showToast('Estado carregado do GitHub');
      return true;
    } catch (err) {
      const msg = err && err.message ? err.message : 'Nao foi possivel baixar do GitHub.';
      refreshStatus(msg);
      showToast(msg);
      return false;
    } finally {
      if (pullBtn) pullBtn.disabled = false;
    }
  }

  async function autoLoadOnBoot() {
    try {
      const { data } = await fetchCloudState();
      if (!data || !data.snapshot) return false;
      const hasLocal = Boolean(localStorage.getItem(STORAGE_KEY));
      const localTs = getLastSyncTs();
      const cloudNewer = Boolean(data.updatedAt && data.updatedAt > localTs);
      if (!hasLocal || cloudNewer) {
        applyCloudPayload(data);
        showToast('Estado carregado do GitHub');
        return true;
      }
      return false;
    } catch {
      return false;
    }
  }

  document.getElementById('btn-github-sync')?.addEventListener('click', openModal);
  document.getElementById('gh-sync-close')?.addEventListener('click', closeModal);
  document.getElementById('gh-sync-close-footer')?.addEventListener('click', closeModal);
  modalEl?.addEventListener('click', (e) => {
    if (e.target.id === 'gh-sync-modal') closeModal();
  });

  document.getElementById('gh-save-token')?.addEventListener('click', () => {
    setGithubToken(tokenInput ? tokenInput.value : '');
    refreshStatus();
    showToast(getGithubToken() ? 'Token salvo neste navegador' : 'Token removido');
  });

  document.getElementById('gh-clear-token')?.addEventListener('click', () => {
    setGithubToken('');
    if (tokenInput) tokenInput.value = '';
    refreshStatus();
    showToast('Token removido deste navegador');
  });

  pushBtn?.addEventListener('click', () => pushNow(false));
  pullBtn?.addEventListener('click', () => pullNow());

  return {
    openModal,
    closeModal,
    isOpen: () => Boolean(modalEl && !modalEl.classList.contains('hidden')),
    hasToken: () => Boolean(getGithubToken()),
    pushNow,
    pullNow,
    autoLoadOnBoot
  };
}
