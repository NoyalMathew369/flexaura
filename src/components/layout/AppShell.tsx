import React, { useState } from 'react';
import { AppRoute } from '../../types/navigation';
import { Sidebar } from './Sidebar';
import { Header } from './Header';

export interface AppShellProps {
  currentRoute: AppRoute;
  onRouteChange: (route: AppRoute) => void;
  isSidebarOpen?: boolean;
  onSidebarOpenChange?: (open: boolean) => void;
  children: React.ReactNode;
}

export const AppShell: React.FC<AppShellProps> = ({
  currentRoute,
  onRouteChange,
  isSidebarOpen,
  onSidebarOpenChange,
  children,
}) => {
  const [internalSidebarOpen, setInternalSidebarOpen] = useState(false);
  const [isDesktopCollapsed, setIsDesktopCollapsed] = useState(false);

  const isImmersiveMonitoring = currentRoute === 'monitoring';
  const effectiveSidebarOpen =
    isSidebarOpen !== undefined ? isSidebarOpen : internalSidebarOpen;

  const setSidebarOpen = (open: boolean) => {
    setInternalSidebarOpen(open);
    onSidebarOpenChange?.(open);
  };

  return (
    <div
      className={`bg-navy-950 text-slate-100 flex flex-col ${
        isImmersiveMonitoring ? 'h-[100dvh] w-full overflow-hidden' : 'min-h-screen'
      }`}
    >
      {/* Sidebar Navigation */}
      <Sidebar
        currentRoute={currentRoute}
        onRouteChange={onRouteChange}
        isOpenMobile={effectiveSidebarOpen}
        onCloseMobile={() => setSidebarOpen(false)}
        isCollapsed={isDesktopCollapsed}
        onToggleCollapse={() => setIsDesktopCollapsed((prev) => !prev)}
        overlayOnly={isImmersiveMonitoring}
      />

      {/* Main Content Area */}
      <div
        className={`flex-1 flex flex-col min-w-0 transition-all duration-200 ease-in-out ${
          isImmersiveMonitoring
            ? 'h-[100dvh] w-full overflow-hidden'
            : `min-h-screen ${isDesktopCollapsed ? 'lg:pl-16' : 'lg:pl-60'}`
        }`}
      >
        {!isImmersiveMonitoring && (
          <Header
            currentRoute={currentRoute}
            onOpenMobileSidebar={() => setSidebarOpen(true)}
            onNavigateToMonitoring={() => onRouteChange('monitoring')}
            onNavigateToDevices={() => onRouteChange('devices')}
            onNavigateToSettings={() => onRouteChange('settings')}
          />
        )}

        <main
          className={
            isImmersiveMonitoring
              ? 'flex-1 w-full h-full overflow-hidden p-0 m-0'
              : 'flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto'
          }
        >
          {children}
        </main>
      </div>
    </div>
  );
};
