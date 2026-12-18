import React from 'react';
import {
  Menu,
  Moon,
  Sun,
  RotateCcw,
  Wifi,
  AlertTriangle,
  CheckCircle2,
  ShieldCheck,
} from 'lucide-react';

export default function TopBar({
  darkMode,
  onToggleTheme,
  onReset,
  senderState,
  isRunning,
  onOpenMobile,
}) {
  const statusBadge = () => {
    if (senderState === 'TIMEOUT') {
      return {
        label: 'TIMEOUT RECOVERY',
        cls: 'bg-amber-500/15 text-amber-600 ring-amber-500/30 dark:text-amber-400',
        icon: AlertTriangle,
      };
    }
    if (senderState === 'COMPLETE') {
      return {
        label: 'TRANSMISSION COMPLETE',
        cls: 'bg-emerald-500/15 text-emerald-600 ring-emerald-500/30 dark:text-emerald-400',
        icon: CheckCircle2,
      };
    }
    if (isRunning) {
      return {
        label: 'LINK ACTIVE • TRANSMITTING',
        cls: 'bg-blue-500/15 text-blue-600 ring-blue-500/30 dark:text-blue-400',
        icon: Wifi,
      };
    }
    return {
      label: 'CONNECTED • STANDBY',
      cls: 'bg-slate-500/10 text-slate-600 ring-slate-500/20 dark:bg-white/5 dark:text-slate-300 dark:ring-white/10',
      icon: ShieldCheck,
    };
  };

  const badge = statusBadge();
  const StatusIcon = badge.icon;

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200/80 bg-white/80 px-4 backdrop-blur-xl dark:border-white/10 dark:bg-[#070d1f]/80 sm:px-6">
      <div className="flex items-center gap-3">
        <button
          onClick={onOpenMobile}
          className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/10 lg:hidden"
          aria-label="Open menu"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div>
          <h1 className="text-sm font-bold tracking-tight text-slate-900 dark:text-white sm:text-base">
            STOP-AND-WAIT ARQ SIMULATOR
          </h1>
          <p className="hidden text-xs text-slate-500 dark:text-slate-400 sm:block">
            Interactive Reliable Data Transmission & Error Control System
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2.5 sm:gap-3">
        {/* Connection Status */}
        <div
          className={`hidden items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ring-1 md:flex ${badge.cls}`}
        >
          <StatusIcon className="h-3.5 w-3.5" />
          <span className="font-mono tracking-tight">{badge.label}</span>
        </div>

        {/* Theme Toggle */}
        <button
          onClick={onToggleTheme}
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200/80 bg-white text-slate-600 transition hover:bg-slate-100 dark:border-white/10 dark:bg-white/5 dark:text-slate-300 dark:hover:bg-white/10"
          title={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          aria-label="Toggle theme"
        >
          {darkMode ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
        </button>

        {/* Reset Simulation */}
        <button
          onClick={() => onReset(null)}
          className="flex items-center gap-1.5 rounded-xl border border-slate-200/80 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-blue-500/40 hover:bg-blue-50 hover:text-blue-600 dark:border-white/10 dark:bg-white/5 dark:text-slate-200 dark:hover:border-blue-400/40 dark:hover:bg-blue-500/10 dark:hover:text-blue-400"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Reset Simulation</span>
        </button>
      </div>
    </header>
  );
}
