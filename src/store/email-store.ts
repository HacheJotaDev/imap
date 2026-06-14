import { create } from "zustand";

interface EmailState {
  // Auth
  isLoggedIn: boolean;
  userEmail: string;

  // Current view
  selectedFolder: string;
  selectedUid: string | null;

  // Settings
  allowedFrom: string;
  imapServer: string;

  // Mobile UI
  mobileView: "list" | "detail";

  // Actions
  setLoggedIn: (email: string) => void;
  setLoggedOut: () => void;
  setSelectedFolder: (folder: string) => void;
  setSelectedUid: (uid: string | null) => void;
  setAllowedFrom: (from: string) => void;
  setImapServer: (server: string) => void;
  setMobileView: (view: "list" | "detail") => void;
  reset: () => void;
}

const initialState = {
  isLoggedIn: false,
  userEmail: "",
  selectedFolder: "INBOX",
  selectedUid: null as string | null,
  allowedFrom: "",
  imapServer: "",
  mobileView: "list" as const,
};

export const useEmailStore = create<EmailState>((set) => ({
  ...initialState,

  setLoggedIn: (email: string) =>
    set({ isLoggedIn: true, userEmail: email }),

  setLoggedOut: () => set({ ...initialState }),

  setSelectedFolder: (folder: string) =>
    set({ selectedFolder: folder, selectedUid: null, mobileView: "list" }),

  setSelectedUid: (uid: string | null) =>
    set({ selectedUid: uid, mobileView: uid ? "detail" : "list" }),

  setAllowedFrom: (from: string) => set({ allowedFrom: from }),

  setImapServer: (server: string) => set({ imapServer: server }),

  setMobileView: (view: "list" | "detail") => set({ mobileView: view }),

  reset: () => set({ ...initialState }),
}));
