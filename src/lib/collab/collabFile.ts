import { createCollabSnapshot, applyCollabSnapshot } from "./collabChannel";
import type { Project } from "../../types";

export async function exportCollabBundle(
  project: Project,
  playFps: number,
): Promise<void> {
  const file = createCollabSnapshot(project, playFps);
  const blob = new Blob([JSON.stringify(file, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `collab_${Date.now()}.gcreat.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export async function importCollabBundle(): Promise<{
  project: Project;
  playFps: number;
} | null> {
  return new Promise((resolve, reject) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ".json,.gcreat,application/json";
    input.onchange = async () => {
      const f = input.files?.[0];
      if (!f) {
        resolve(null);
        return;
      }
      try {
        const text = await f.text();
        const data = JSON.parse(text) as { project?: unknown; version?: number };
        if (data.version === 1 && data.project) {
          resolve(applyCollabSnapshot(data as Parameters<typeof applyCollabSnapshot>[0]));
        } else {
          reject(new Error("errors.projectInvalid"));
        }
      } catch (e) {
        reject(e);
      }
    };
    input.click();
  });
}
