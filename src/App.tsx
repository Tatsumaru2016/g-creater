import { useState } from "react";

import { CanvasWorkspace } from "./components/CanvasWorkspace";
import { TopBar } from "./components/TopBar";
import { LeftRail } from "./components/LeftRail";
import { TimelinePanel } from "./components/TimelinePanel";
import { NewProjectModal } from "./components/NewProjectModal";
import { useKeyboardShortcuts } from "./hooks/useKeyboardShortcuts";
import { useApplyUiTheme } from "./hooks/useApplyUiTheme";
import { useRestorePngSaveHandle } from "./hooks/useRestorePngSaveHandle";
import { useProjectAutosave } from "./hooks/useProjectAutosave";
import { useProjectRestore } from "./hooks/useProjectRestore";
import { useRestoreGcreatHandle } from "./hooks/useRestoreGcreatHandle";
import { useDocumentLocale } from "./hooks/useDocumentLocale";
import { useUnsavedChangesGuard } from "./hooks/useUnsavedChangesGuard";
import { ToastHost } from "./components/ToastHost";
import { AlignmentReportModal } from "./components/AlignmentReportModal";
import { ShortcutsHelpModal } from "./components/ShortcutsHelpModal";
import { TierBanner } from "./components/TierBanner";
import { LicenseModal } from "./components/LicenseModal";
import { useUiThemeStore } from "./store/uiThemeStore";
import { useCollabSync } from "./hooks/useCollabSync";
import { usePopoutPreviewSync } from "./hooks/usePopoutPreviewSync";
import { useWindowLayoutSync } from "./hooks/useWindowLayoutSync";
import { AiGenerateModal } from "./components/AiGenerateModal";
import { featureEnabled } from "./lib/featureGate";
import { isLicenseGateSkipped } from "./lib/license";
import { isFullApp } from "./lib/productTier";
import { useLicenseStore } from "./store/licenseStore";

export default function App() {
  const [newOpen, setNewOpen] = useState(false);
  const [aiGenerateOpen, setAiGenerateOpen] = useState(false);
  const shortcutsHelpOpen = useUiThemeStore((s) => s.shortcutsHelpOpen);
  const setShortcutsHelpOpen = useUiThemeStore((s) => s.setShortcutsHelpOpen);
  const licenseActivated = useLicenseStore((s) => s.activated);
  const fullNeedsLicense =
    isFullApp() && !isLicenseGateSkipped() && !licenseActivated;

  useKeyboardShortcuts();
  useApplyUiTheme();
  useRestorePngSaveHandle();
  useRestoreGcreatHandle();
  useDocumentLocale();
  useUnsavedChangesGuard();
  useProjectAutosave();
  useProjectRestore();
  useCollabSync();
  usePopoutPreviewSync();
  useWindowLayoutSync();

  return (
    <div className="app-shell">
      <header className="app-shell-header">
        <TierBanner />
        <TopBar
          onNewProject={() => setNewOpen(true)}
          onAiGenerate={
            featureEnabled("aiGenerate")
              ? () => setAiGenerateOpen(true)
              : undefined
          }
        />
      </header>

      <div
        className={`app-main app-main--no-sidebar${fullNeedsLicense ? " app-main--locked" : ""}`}
      >
        <LeftRail />
        <CanvasWorkspace />
      </div>

      <TimelinePanel />

      <NewProjectModal open={newOpen} onClose={() => setNewOpen(false)} />

      <ToastHost />

      <ShortcutsHelpModal
        open={shortcutsHelpOpen}
        onClose={() => setShortcutsHelpOpen(false)}
      />

      <AlignmentReportModal />

      {featureEnabled("aiGenerate") && (
        <AiGenerateModal
          open={aiGenerateOpen}
          onClose={() => setAiGenerateOpen(false)}
        />
      )}

      <LicenseModal open={fullNeedsLicense} blocking />
    </div>
  );
}
