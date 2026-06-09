import { create } from "zustand";
import { persist } from "zustand/middleware";

interface CollabState {
  enabled: boolean;
  roomId: string;
  isHost: boolean;
  remoteRevision: number;
  setEnabled: (on: boolean) => void;
  setRoomId: (id: string) => void;
  setIsHost: (host: boolean) => void;
  setRemoteRevision: (n: number) => void;
}

export const useCollabStore = create<CollabState>()(
  persist(
    (set) => ({
      enabled: false,
      roomId: "studio",
      isHost: true,
      remoteRevision: 0,
      setEnabled: (enabled) => set({ enabled }),
      setRoomId: (roomId) => set({ roomId: roomId.trim() || "studio" }),
      setIsHost: (isHost) => set({ isHost }),
      setRemoteRevision: (remoteRevision) => set({ remoteRevision }),
    }),
    { name: "gcreater-collab-v1" },
  ),
);
