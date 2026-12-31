import React from 'react';
import {
  LayoutDashboard,
  Dumbbell,
  Activity,
  History,
  BarChart3,
  Cpu,
  Settings,
  ChevronLeft,
  ChevronRight,
  X,
  ShieldCheck
} from 'lucide-react';
import { AppRoute, NavigationItem } from '../../types/navigation';

export interface SidebarProps {
  currentRoute: AppRoute;
  onRouteChange: (route: AppRoute) => void;
  isOpenMobile: boolean;
  onCloseMobile: () => void;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  overlayOnly?: boolean;
}

const NAV_ITEMS: NavigationItem[] = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    description: 'Protocol overview and daily metrics',
    iconName: 'LayoutDashboard',
  },
  {
    id: 'exercises',
    label: 'Exercise Library',
    description: 'Clinical movement protocols',
    iconName: 'Dumbbell',
    badge: '6',
  },
  {
    id: 'monitoring',
    label: 'Live Monitoring',
    description: 'Real-time biomechanical tracking',
    iconName: 'Activity',
    badge: 'Ready',
  },
  {
    id: 'history',
    label: 'Session History',
    description: 'Recorded patient trials & reps',
    iconName: 'History',
  },
  {
    id: 'reports',
    label: 'Reports & Analytics',
    description: 'Clinical compliance trends',
    iconName: 'BarChart3',
  },
  {
    id: 'devices',
    label: 'Device Connections',
    description: 'ESP32, EMG & MPU6050 telemetry',
    iconName: 'Cpu',
    badge: 'Standby',
  },
  {
    id: 'settings',
    label: 'Settings',
    description: 'Sensory preferences & tolerances',
    iconName: 'Settings',
  },
];

export const Sidebar: React.FC<SidebarProps> = ({
  currentRoute,
  onRouteChange,
  isOpenMobile,
  onCloseMobile,
  isCollapsed,
  onToggleCollapse,
  overlayOnly = false,
}) => {
  const renderIcon = (name: string, isActive: boolean) => {
    const iconClass = `w-4 h-4 shrink-0 transition-colors ${
      isActive ? 'text-teal-400' : 'text-slate-400 group-hover:text-slate-200'
    }`;

    switch (name) {
      case 'LayoutDashboard': return <LayoutDashboard className={iconClass} />;
      case 'Dumbbell': return <Dumbbell className={iconClass} />;
      case 'Activity': return <Activity className={iconClass} />;
      case 'History': return <History className={iconClass} />;
      case 'BarChart3': return <BarChart3 className={iconClass} />;
      case 'Cpu': return <Cpu className={iconClass} />;
      case 'Settings': return <Settings className={iconClass} />;
      default: return <Activity className={iconClass} />;
    }
  };

  return (
    <>
      {/* Mobile / Overlay Backdrop */}
      {isOpenMobile && (
        <div
          className={`fixed inset-0 z-40 bg-navy-950/80 backdrop-blur-xs ${
            overlayOnly ? '' : 'lg:hidden'
          }`}
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      {/* Sidebar Container */}
      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 bg-navy-950 border-r border-navy-800 flex flex-col transition-all duration-200 ease-in-out ${
          // Mobile / overlay transform
          isOpenMobile
            ? 'translate-x-0'
            : overlayOnly
            ? '-translate-x-full'
            : '-translate-x-full lg:translate-x-0'
        } ${
          // Desktop width (full drawer width in overlayOnly mode)
          overlayOnly ? 'w-64' : isCollapsed ? 'lg:w-16 w-64' : 'lg:w-60 w-64'
        }`}
        aria-label="Sidebar Navigation"
      >
        {/* Brand Header */}
        <div className="h-14 px-4 border-b border-navy-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5 overflow-hidden">
            <div className="w-7 h-7 rounded bg-teal-600 flex items-center justify-center text-white font-bold text-xs shrink-0 shadow-subtle">
              F
            </div>
            {!isCollapsed && (
              <div className="flex items-center gap-1.5 truncate">
                <span className="text-sm font-bold tracking-tight text-white">Flexaura</span>
                <span className="text-[10px] font-mono px-1 py-0.5 rounded bg-navy-850 text-teal-400 border border-navy-750">
                  PT
                </span>
              </div>
            )}
          </div>

          {/* Mobile / overlay close button */}
          <button
            onClick={onCloseMobile}
            className={`p-1 rounded text-slate-400 hover:text-white hover:bg-navy-850 ${
              overlayOnly ? '' : 'lg:hidden'
            }`}
            aria-label="Close navigation"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Items */}
        <nav className="flex-1 overflow-y-auto px-2.5 py-4 space-y-1">
          {!isCollapsed && (
            <div className="px-2 pb-1.5 text-[10px] font-semibold tracking-wider text-slate-400 uppercase font-mono">
              Clinical Workspace
            </div>
          )}

          {NAV_ITEMS.map((item) => {
            const isActive = currentRoute === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  onRouteChange(item.id);
                  onCloseMobile();
                }}
                title={isCollapsed ? item.label : undefined}
                className={`group w-full flex items-center gap-2.5 px-2.5 py-2 rounded-md text-left transition-colors relative ${
                  isActive
                    ? 'bg-navy-850 text-white font-medium border border-navy-750'
                    : 'text-slate-400 hover:text-slate-100 hover:bg-navy-900 border border-transparent'
                } ${isCollapsed ? 'justify-center' : ''}`}
                aria-current={isActive ? 'page' : undefined}
              >
                {/* Active Indicator bar */}
                {isActive && (
                  <span className="absolute left-0 top-1.5 bottom-1.5 w-0.5 bg-teal-400 rounded-r" />
                )}

                {renderIcon(item.iconName, isActive)}

                {!isCollapsed && (
                  <div className="flex-1 min-w-0 flex items-center justify-between">
                    <span className="text-xs truncate">{item.label}</span>
                    {item.badge && (
                      <span
                        className={`text-[10px] px-1.5 py-0.2 rounded font-mono ${
                          isActive
                            ? 'bg-teal-950/80 text-teal-300 border border-teal-800'
                            : 'bg-navy-850 text-slate-400'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </div>
                )}
              </button>
            );
          })}
        </nav>

        {/* Collapse toggle (Desktop standard mode only) */}
        {!overlayOnly && (
          <div className="p-2.5 border-t border-navy-800 hidden lg:flex items-center justify-between">
            {!isCollapsed && (
              <div className="flex items-center gap-1.5 text-[11px] text-slate-400 px-1 truncate">
                <ShieldCheck className="w-3.5 h-3.5 text-teal-400 shrink-0" />
                <span className="truncate">Client Engine Active</span>
              </div>
            )}
            <button
              onClick={onToggleCollapse}
              className={`p-1.5 rounded text-slate-400 hover:text-white hover:bg-navy-850 border border-navy-800 transition-colors ${
                isCollapsed ? 'mx-auto' : ''
              }`}
              title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {isCollapsed ? (
                <ChevronRight className="w-3.5 h-3.5" />
              ) : (
                <ChevronLeft className="w-3.5 h-3.5" />
              )}
            </button>
          </div>
        )}
      </aside>
    </>
  );
};
