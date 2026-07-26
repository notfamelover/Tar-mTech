import { APP_SHELL } from "./constants";
import type { AppShellProps } from "./types";

export function AppShell({ sidebar, children }: AppShellProps) {
  return (
    <div className="flex h-screen w-screen overflow-hidden bg-brand-950">
      <aside
        className={`${APP_SHELL.sidebarWidth} shrink-0 border-r border-brand-700/40 bg-brand-950 text-brand-50`}
      >
        {sidebar}
      </aside>
      <main className="relative min-w-0 flex-1">{children}</main>
    </div>
  );
}
