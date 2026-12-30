import {
  ClipboardList,
  FolderKanban,
  LayoutDashboard,
  Network,
  Video,
  X,
} from 'lucide-react';
import type { ActiveView, Person } from '../types';

interface SidebarProps {
  activeView: ActiveView;
  onSelectView: (view: ActiveView) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  topLead: Person | undefined;
  counts: {
    units: number;
    projects: number;
    videos: number;
    meetings: number;
  };
}

const NAV_ITEMS: Array<{
  id: ActiveView;
  label: string;
  icon: typeof LayoutDashboard;
}> = [
  { id: 'overview', label: 'Genel Bakış', icon: LayoutDashboard },
  { id: 'hierarchy', label: 'A / B Şeması', icon: Network },
  { id: 'projects', label: 'Projeler', icon: FolderKanban },
  { id: 'videos', label: 'Tanıtım Videoları', icon: Video },
  { id: 'meetings', label: 'Toplantılar', icon: ClipboardList },
];

export function Sidebar({
  activeView,
  onSelectView,
  mobileOpen,
  onCloseMobile,
  topLead,
  counts,
}: SidebarProps) {
  const getCount = (id: ActiveView): number | null => {
    switch (id) {
      case 'hierarchy':
        return counts.units;
      case 'projects':
        return counts.projects;
      case 'videos':
        return counts.videos;
      case 'meetings':
        return counts.meetings;
      default:
        return null;
    }
  };

  const navContent = (
    <div className="flex h-full flex-col bg-gradient-to-b from-[#1E1B4B] via-[#1E2558] to-[#172554] text-indigo-100">
      <div className="flex h-16 items-center justify-between border-b border-indigo-400/20 px-6">
        <button
          type="button"
          onClick={() => {
            onSelectView('overview');
            onCloseMobile();
          }}
          className="font-display text-xl font-bold tracking-tight text-white whitespace-nowrap shrink-0"
        >
          Koordine
        </button>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Menüyü kapat"
          className="flex h-9 w-9 items-center justify-center rounded-md text-indigo-200 hover:bg-white/10 hover:text-white lg:hidden"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <nav className="flex-1 space-y-1 px-3 py-5" aria-label="Ana menü">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeView === item.id;
          const count = getCount(item.id);
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelectView(item.id);
                onCloseMobile();
              }}
              className={`flex w-full items-center justify-between gap-3 rounded-md px-3.5 py-2.5 text-left text-sm font-medium transition-colors whitespace-nowrap ${
                active
                  ? 'bg-gradient-to-r from-indigo-500 to-blue-600 text-white shadow-sm'
                  : 'text-indigo-100/85 hover:bg-white/10 hover:text-white'
              }`}
            >
              <span className="flex min-w-0 items-center gap-3">
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    active ? 'text-white' : 'text-indigo-300'
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </span>
              {count !== null && (
                <span
                  className={`font-mono text-xs tabular-nums ${
                    active ? 'text-indigo-100' : 'text-indigo-300/80'
                  }`}
                >
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="border-t border-indigo-400/20 px-4 py-4">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-teal-500 font-mono text-xs font-semibold text-white">
            {topLead?.code || 'A1'}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-white">
              {topLead?.fullName || 'Genel Koordinatör'}
            </p>
            <p className="truncate text-xs text-indigo-200/80">
              A Birimi · Genel Koordinatör
            </p>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block lg:w-60 no-print">
        {navContent}
      </aside>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden no-print"
          role="dialog"
          aria-modal="true"
        >
          <div
            className="fixed inset-0 bg-indigo-950/60"
            onClick={onCloseMobile}
          />
          <aside className="relative z-10 w-60 max-w-[82vw]">{navContent}</aside>
        </div>
      )}
    </>
  );
}
