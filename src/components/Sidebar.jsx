import React from 'react';
import {
  LayoutDashboard,
  PlayCircle,
  Network,
  Activity,
  BarChart3,
  BookOpen,
  Info,
  Radio,
  X,
} from 'lucide-react';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'simulation', label: 'Live Simulation', icon: PlayCircle, badge: 'LIVE' },
  { id: 'topology', label: 'Network Topology', icon: Network },
  { id: 'monitor', label: 'Packet Monitor', icon: Activity },
  { id: 'statistics', label: 'Statistics', icon: BarChart3 },
  { id: 'learn', label: 'Learn Protocol', icon: BookOpen },
  { id: 'about', label: 'About Project', icon: Info },
];

export default function Sidebar({
  activeTab,
  onSelectTab,
  isRunning,
  senderState,
  mobileOpen,
  onCloseMobile,
}) {
  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden"
          onClick={onCloseMobile}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-slate-200/80 bg-white/90 backdrop-blur-xl transition-transform duration-300 dark:border-white/10 dark:bg-[#070d1f]/95 lg:static lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand Header */}
        <div className="flex h-16 items-center justify-between border-b border-slate-200/80 px-5 dark:border-white/10">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-violet-600 text-white shadow-lg shadow-blue-500/25">
              <Radio className="h-5 w-5" />
            </div>
            <div>
              <div className="text-sm font-bold tracking-tight text-slate-900 dark:text-white">
                ARQ<span className="text-blue-500">Sim</span>
              </div>
              <div className="text-[10px] font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Stop-and-Wait v2.0
              </div>
            </div>
          </div>
          <button
            onClick={onCloseMobile}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-white/10 lg:hidden"
            aria-label="Close navigation"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Navigation List */}
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          <div className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
            Workspace
          </div>
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  onSelectTab(item.id);
                  onCloseMobile();
                }}
                className={`group flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-150 ${
                  active
                    ? 'bg-gradient-to-r from-blue-600/15 to-violet-600/15 text-blue-600 ring-1 ring-blue-500/30 dark:from-blue-500/20 dark:to-violet-500/15 dark:text-blue-400 dark:ring-blue-400/30'
                    : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/5 dark:hover:text-slate-200'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon
                    className={`h-4 w-4 transition-colors ${
                      active
                        ? 'text-blue-600 dark:text-blue-400'
                        : 'text-slate-400 group-hover:text-slate-700 dark:text-slate-500 dark:group-hover:text-slate-300'
                    }`}
                  />
                  {item.label}
                </span>
                {item.badge && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold tracking-wide ${
                      isRunning
                        ? 'bg-emerald-500/20 text-emerald-500 ring-1 ring-emerald-500/40'
                        : 'bg-blue-500/10 text-blue-500 dark:bg-blue-500/20 dark:text-blue-300'
                    }`}
                  >
                    {isRunning ? 'ACTIVE' : item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Bottom Protocol Status Card */}
        <div className="border-t border-slate-200/80 p-4 dark:border-white/10">
          <div className="rounded-xl border border-slate-200/80 bg-slate-50/80 p-3 dark:border-white/10 dark:bg-white/[0.03]">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-500 dark:text-slate-400">
                Link Layer
              </span>
              <span className="flex items-center gap-1.5 font-mono text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                <span
                  className={`h-2 w-2 rounded-full ${
                    senderState === 'TIMEOUT'
                      ? 'animate-ping bg-amber-400'
                      : isRunning
                      ? 'animate-pulse bg-emerald-400'
                      : 'bg-blue-400'
                  }`}
                />
                {senderState}
              </span>
            </div>
            <p className="mt-1.5 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
              1-bit sliding window (Seq 0 / 1) with timeout retransmission.
            </p>
          </div>
        </div>
      </aside>
    </>
  );
}
