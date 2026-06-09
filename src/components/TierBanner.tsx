import { useTranslation } from "../hooks/useTranslation";
import {
  isFullApp,
  isTrialApp,
  isWebDemo,
  PRODUCT_TIER,
  TRIAL_DOWNLOAD_URL,
} from "../lib/productTier";
import { isLicenseGateSkipped } from "../lib/license";
import { useLicenseStore } from "../store/licenseStore";

export function TierBanner() {
  const { t } = useTranslation();
  const activated = useLicenseStore((s) => s.activated);

  if (isWebDemo()) {
    return (
      <div className="tier-banner tier-banner-web">
        <p>{t("tier.webDemoLead")}</p>
        <a className="btn primary tier-banner-cta" href={TRIAL_DOWNLOAD_URL}>
          {t("tier.downloadTrial")}
        </a>
      </div>
    );
  }

  if (isTrialApp()) {
    return (
      <div className="tier-banner tier-banner-trial">
        <p>{t("tier.trialLead")}</p>
        <a className="btn ghost tier-banner-cta" href="#purchase-full">
          {t("tier.buyFull")}
        </a>
      </div>
    );
  }

  if (isFullApp() && !isLicenseGateSkipped() && !activated) {
    return (
      <div className="tier-banner tier-banner-full-lock">
        <p>{t("tier.fullNeedsLicense")}</p>
      </div>
    );
  }

  if (import.meta.env.DEV && import.meta.env.MODE === "development") {
    return (
      <div className="tier-banner tier-banner-dev" title={PRODUCT_TIER}>
        {t("tier.devBadge", { tier: PRODUCT_TIER })}
      </div>
    );
  }

  return null;
}
