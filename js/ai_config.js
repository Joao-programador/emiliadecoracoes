// =============================================================================
// CONFIGURACAO DA ARQUITETA IA (GEMINI API + OVERRIDE OPCIONAL EM LOCALSTORAGE)
// =============================================================================

export const DEFAULT_GEMINI_MODEL = 'gemini-helium';
export const GEMINI_MODELS = [
  { id: 'gemini-helium', label: 'Gemini Helium (Recomendado)' },
  { id: 'gemini-4-hydrogen', label: 'Gemini 4 Hydrogen' },
  { id: 'gemini-3.5-flash-lite', label: 'Gemini 3.5 Flash-Lite' }
];

export const GEMINI_KEY_STORAGE = 'minha_casa_3d_gemini_key';
export const GEMINI_MODEL_STORAGE = 'minha_casa_3d_gemini_model';
export const CUSTOM_CATALOG_STORAGE = 'minha_casa_3d_custom_catalog_v1';

export async function loadDefaultApiKey() {
  try {
    const mod = await import('./ai_config.local.js');
    const key = (mod && typeof mod.GEMINI_API_KEY === 'string') ? mod.GEMINI_API_KEY.trim() : '';
    if (key && key !== 'COLA_SUA_CHAVE_DE_API_AQUI') return key;
    return '';
  } catch {
    return '';
  }
}

export function getOverrideApiKey() {
  try {
    return (localStorage.getItem(GEMINI_KEY_STORAGE) || '').trim();
  } catch {
    return '';
  }
}

export function setOverrideApiKey(key) {
  try {
    const clean = (key || '').trim();
    if (clean) localStorage.setItem(GEMINI_KEY_STORAGE, clean);
    else localStorage.removeItem(GEMINI_KEY_STORAGE);
  } catch {}
}

export function getActiveApiKey(defaultKey = '') {
  return getOverrideApiKey() || defaultKey || '';
}

export function getActiveModel() {
  try {
    const saved = (localStorage.getItem(GEMINI_MODEL_STORAGE) || '').trim();
    if (saved && GEMINI_MODELS.some(m => m.id === saved)) return saved;
  } catch {}
  return DEFAULT_GEMINI_MODEL;
}

export function setActiveModel(modelId) {
  try {
    if (GEMINI_MODELS.some(m => m.id === modelId)) {
      localStorage.setItem(GEMINI_MODEL_STORAGE, modelId);
    }
  } catch {}
}
