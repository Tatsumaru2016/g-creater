/** Full-app license (mock). Replace with server validation later. */

const STORAGE_KEY = "gcreater-license-v1";

const MOCK_KEYS = new Set([
  "GCREAT-FULL-DEV",
  "GCREAT-FULL-0000-TEST",
]);

export interface StoredLicense {
  key: string;
  activatedAt: string;
}

export function normalizeLicenseKey(raw: string): string {
  return raw.trim().toUpperCase().replace(/\s+/g, "");
}

export function isValidLicenseKey(key: string): boolean {
  const n = normalizeLicenseKey(key);
  if (MOCK_KEYS.has(n)) return true;
  return /^GCREAT-FULL-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(n);
}

export function readStoredLicense(): StoredLicense | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredLicense;
    if (!parsed?.key || !isValidLicenseKey(parsed.key)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function writeStoredLicense(key: string): StoredLicense {
  const stored: StoredLicense = {
    key: normalizeLicenseKey(key),
    activatedAt: new Date().toISOString(),
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(stored));
  return stored;
}

export function clearStoredLicense(): void {
  localStorage.removeItem(STORAGE_KEY);
}

/** true = 販売開始前。フル版でもキー入力・ロックを出さない（ロジックは温存）。 */
export function isLicenseGateSkipped(): boolean {
  return import.meta.env.VITE_SKIP_LICENSE === "true";
}

export function isFullAppLicensed(): boolean {
  if (isLicenseGateSkipped()) return true;
  return readStoredLicense() != null;
}
