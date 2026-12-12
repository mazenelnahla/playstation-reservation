import React, { createContext, useCallback, useContext, useEffect, useState, ReactNode } from "react";

interface AppShellContextValue {
  sidebarOpen: boolean;
  setSidebarOpen: React.Dispatch<React.SetStateAction<boolean>>;
  toggleSidebar: () => void;
}

const AppShellContext = createContext<AppShellContextValue | null>(null);

const SIDEBAR_STORAGE_KEY = "app-shell:sidebar-open";

function getInitialSidebarState(): boolean {
  if (typeof window === "undefined") return true;
  if (window.innerWidth < 1024) return false;
  const saved = localStorage.getItem(SIDEBAR_STORAGE_KEY);
  return saved === null ? true : saved === "true";
}

export function AppShellProvider({ children }: { children: ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(getInitialSidebarState);

  const toggleSidebar = useCallback(() => {
    setSidebarOpen((prev) => {
      const next = !prev;
      if (window.innerWidth >= 1024) {
        localStorage.setItem(SIDEBAR_STORAGE_KEY, String(next));
      }
      return next;
    });
  }, []);

  // Responsive breakpoint sync
  useEffect(() => {
    let wasDesktop = window.innerWidth >= 1024;

    const handleResize = () => {
      const isDesktop = window.innerWidth >= 1024;

      if (isDesktop !== wasDesktop) {
        wasDesktop = isDesktop;
        if (isDesktop) {
          const saved = localStorage.getItem(SIDEBAR_STORAGE_KEY);
          setSidebarOpen(saved === null ? true : saved === "true");
        } else {
          setSidebarOpen(false);
        }
      }
    };

    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // Global keyboard shortcut: [ (Left Sidebar)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable);

      if (isTyping || e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key === "[") {
        e.preventDefault();
        toggleSidebar();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [toggleSidebar]);

  return (
    <AppShellContext.Provider
      value={{
        sidebarOpen,
        setSidebarOpen,
        toggleSidebar,
      }}
    >
      {children}
    </AppShellContext.Provider>
  );
}

export function useAppShell(): AppShellContextValue {
  const ctx = useContext(AppShellContext);
  if (!ctx) {
    throw new Error("useAppShell must be used within an AppShellProvider");
  }
  return ctx;
}
