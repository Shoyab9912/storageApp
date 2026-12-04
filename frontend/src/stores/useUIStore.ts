import { create } from "zustand";
import { persist } from "zustand/middleware";

export type ViewMode = "grid" | "list";

export type ActiveModal =
  | { type: "newFolder"; parentDirId?: string }
  | {
      type: "rename";
      resourceType: "file" | "directory";
      id: string;
      currentName: string;
      extension?: string;
    }
  | {
      type: "move";
      fileId: string;
      currentName: string;
      currentDirId: string;
    }
  | {
      type: "share";
      resourceType: "file" | "directory";
      id: string;
      name: string;
    }
  | { type: "preview"; fileId: string; name: string; extension: string }
  | {
      type: "confirmDelete";
      resourceType: "file" | "directory";
      id: string;
      name: string;
      parentDirId?: string;
    }
  | null;

interface UIState {
  viewMode: ViewMode;
  sidebarCollapsed: boolean;
  mobileSidebarOpen: boolean;
  activeModal: ActiveModal;
  setViewMode: (mode: ViewMode) => void;
  toggleViewMode: () => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  toggleSidebarCollapsed: () => void;
  setMobileSidebarOpen: (open: boolean) => void;
  openModal: (modal: Exclude<ActiveModal, null>) => void;
  closeModal: () => void;
}

export const useUIStore = create<UIState>()(
  persist(
    (set) => ({
      viewMode: "grid",
      sidebarCollapsed: false,
      mobileSidebarOpen: false,
      activeModal: null,

      setViewMode: (viewMode) => set({ viewMode }),
      toggleViewMode: () =>
        set((state) => ({
          viewMode: state.viewMode === "grid" ? "list" : "grid",
        })),

      setSidebarCollapsed: (sidebarCollapsed) => set({ sidebarCollapsed }),
      toggleSidebarCollapsed: () =>
        set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),

      setMobileSidebarOpen: (mobileSidebarOpen) => set({ mobileSidebarOpen }),

      openModal: (activeModal) => set({ activeModal }),
      closeModal: () => set({ activeModal: null }),
    }),
    {
      name: "cloud-drive-ui",
      partialize: (state) => ({
        viewMode: state.viewMode,
        sidebarCollapsed: state.sidebarCollapsed,
      }),
    },
  ),
);