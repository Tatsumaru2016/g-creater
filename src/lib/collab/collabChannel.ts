import { serializeProject, deserializeProject, type GcreatFileV1 } from "../projectFile";
import type { Project } from "../../types";

export const COLLAB_CHANNEL = "gcreater-collab-v1";

export type CollabMessage =
  | { type: "hello"; roomId: string; clientId: string }
  | {
      type: "snapshot";
      roomId: string;
      clientId: string;
      file: GcreatFileV1;
      revision: number;
    };

let clientId = `c_${Math.random().toString(36).slice(2, 10)}`;

export function getCollabClientId(): string {
  return clientId;
}

export function resetCollabClientId(): void {
  clientId = `c_${Math.random().toString(36).slice(2, 10)}`;
}

export function createCollabSnapshot(
  project: Project,
  playFps: number,
): GcreatFileV1 {
  return serializeProject(project, playFps);
}

export function applyCollabSnapshot(file: GcreatFileV1): {
  project: Project;
  playFps: number;
} {
  return deserializeProject(file);
}

export function openCollabChannel(roomId: string): BroadcastChannel | null {
  if (typeof BroadcastChannel === "undefined") return null;
  try {
    return new BroadcastChannel(`${COLLAB_CHANNEL}:${roomId}`);
  } catch {
    return null;
  }
}
