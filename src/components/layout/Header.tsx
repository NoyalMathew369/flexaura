import { Menu, Activity, Cpu, Settings } from 'lucide-react';
import { AppRoute } from '../../types/navigation';
import { Button } from '../common/Button';

export interface HeaderProps {
  currentRoute: AppRoute;
  onOpenMobileSidebar: () => void;
  onNavigateToMonitoring: () => void;
  onNavigateToDevices: () => void;
  onNavigateToSettings: () => void;
}

const ROUTE_META: Record<AppRoute, { title: string; category: string }> = {
  dashboard: { title: 'Dashboard', category: 'Overview' },
  exercises: { title: 'Exercise Library', category: 'Protocols' },
  monitoring: { title: 'Live Monitoring', category: 'Clinical Tracking' },
  history: { title: 'Session History', category: 'Records' },
  reports: { title: 'Reports & Analytics', category: 'Progress' },
  devices: { title: 'Device Connections', category: 'Hardware' },
  settings: { title: 'Settings', category: 'Configuration' },
};

export const Header: React.FC<HeaderProps> = ({
  currentRoute,
  onOpenMobileSidebar,
  onNavigateToMonitoring,
  onNavigateToDevices,
  onNavigateToSettings,
}) => {
  const meta = ROUTE_META[currentRoute] || ROUTE_META.dashboard;

  return (
    <header className="h-14 bg-navy-950/90 border-b border-navy-800 px-4 sm:px-6 flex items-center justify-between sticky top-0 z-30 backdrop-blur-xs">
      <div className="flex items-center gap-3">
        {/* Mobile menu trigger */}
        <button
          onClick={onOpenMobileSidebar}
          className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-navy-850 border border-navy-800 lg:hidden"
          aria-label="Open navigation menu"
        >
          <Menu className="w-4 h-4" />
        </button>

        {/* Compact Breadcrumb & Page Title */}
        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-400 hidden sm:inline font-mono">
            {meta.category} /
          </span>
          <h1 className="text-sm sm:text-base font-semibold text-white tracking-tight">
            {meta.title}
          </h1>
        </div>
      </div>

      {/* Header Actions & Status Area */}
      <div className="flex items-center gap-2.5">
        {/* Device Status Area */}
        <button
          onClick={onNavigateToDevices}
          className="flex items-center gap-2 px-2.5 py-1 rounded bg-navy-900 border border-navy-800 hover:border-navy-750 text-xs text-slate-300 transition-colors"
          title="Inspect ESP32 & sensor hardware connection"
          aria-label="Hardware status: ESP32 Standby"
        >
          <Cpu className="w-3.5 h-3.5 text-teal-400 shrink-0" />
          <span className="font-mono text-[11px] hidden sm:inline">ESP32</span>
          <span className="inline-flex items-center gap-1 font-mono text-[10px] text-amber-400">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
            <span>STANDBY</span>
          </span>
        </button>

        {/* Start Exercise Session Quick Action */}
        {currentRoute !== 'monitoring' && (
          <Button
            variant="primary"
            size="sm"
            onClick={onNavigateToMonitoring}
            leftIcon={<Activity className="w-3.5 h-3.5" />}
          >
            Start Session
          </Button>
        )}

        {/* Workstation Profile / Settings Quick Access */}
        <button
          onClick={onNavigateToSettings}
          className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-navy-850 border border-navy-800 transition-colors"
          title="Clinical Station Preferences"
          aria-label="Station Preferences"
        >
          <Settings className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
};
