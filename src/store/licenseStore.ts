import { create } from "zustand";
import {
  clearStoredLicense,
  isFullAppLicensed,
  isValidLicenseKey,
  readStoredLicense,
  writeStoredLicense,
} from "../lib/license";

interface LicenseState {
  activated: boolean;
  licenseKey: string | null;
  refresh: () => void;
  activate: (key: string) => boolean;
  deactivate: () => void;
}

export const useLicenseStore = create<LicenseState>((set) => ({
  activated: isFullAppLicensed(),
  licenseKey: readStoredLicense()?.key ?? null,
  refresh: () => {
    const stored = readStoredLicense();
    set({
      activated: stored != null,
      licenseKey: stored?.key ?? null,
    });
  },
  activate: (key) => {
    if (!isValidLicenseKey(key)) return false;
    const stored = writeStoredLicense(key);
    set({ activated: true, licenseKey: stored.key });
    return true;
  },
  deactivate: () => {
    clearStoredLicense();
    set({ activated: false, licenseKey: null });
  },
}));
