import React, { useState, useEffect } from 'react';
import { AppRoute } from './types/navigation';
import { AppShell } from './components/layout/AppShell';
import { DashboardPage } from './pages/DashboardPage';
import { ExerciseLibraryPage } from './pages/ExerciseLibraryPage';
import { LiveMonitoringPage } from './pages/LiveMonitoringPage';
import { SessionHistoryPage } from './pages/SessionHistoryPage';
import { ReportsPage } from './pages/ReportsPage';
import { DeviceConnectionsPage } from './pages/DeviceConnectionsPage';
import { SettingsPage } from './pages/SettingsPage';

export const App: React.FC = () => {
  // Sync state with URL hash
  const getInitialRoute = (): AppRoute => {
    const hash = window.location.hash.replace('#', '') as AppRoute;
    const validRoutes: AppRoute[] = [
      'dashboard',
      'exercises',
      'monitoring',
      'history',
      'reports',
      'devices',
      'settings',
    ];
    return validRoutes.includes(hash) ? hash : 'dashboard';
  };

  const [currentRoute, setCurrentRoute] = useState<AppRoute>(getInitialRoute);
  const [selectedExerciseId, setSelectedExerciseId] = useState<string | undefined>(undefined);
  const [isSidebarOpen, setIsSidebarOpen] = useState<boolean>(false);

  useEffect(() => {
    const handleHashChange = () => {
      const hash = window.location.hash.replace('#', '') as AppRoute;
      const validRoutes: AppRoute[] = [
        'dashboard',
        'exercises',
        'monitoring',
        'history',
        'reports',
        'devices',
        'settings',
      ];
      if (validRoutes.includes(hash)) {
        setCurrentRoute(hash);
      }
    };

    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const handleNavigate = (route: AppRoute) => {
    window.location.hash = route;
    setCurrentRoute(route);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectExerciseForMonitoring = (exerciseId: string) => {
    setSelectedExerciseId(exerciseId);
    handleNavigate('monitoring');
  };

  const renderActivePage = () => {
    switch (currentRoute) {
      case 'dashboard':
        return <DashboardPage onNavigate={handleNavigate} />;
      case 'exercises':
        return (
          <ExerciseLibraryPage
            onSelectExerciseForMonitoring={handleSelectExerciseForMonitoring}
            onNavigate={handleNavigate}
          />
        );
      case 'monitoring':
        return (
          <LiveMonitoringPage
            initialExerciseId={selectedExerciseId}
            onNavigate={handleNavigate}
            onOpenMenu={() => setIsSidebarOpen(true)}
          />
        );
      case 'history':
        return <SessionHistoryPage onNavigate={handleNavigate} />;
      case 'reports':
        return <ReportsPage onNavigate={handleNavigate} />;
      case 'devices':
        return <DeviceConnectionsPage />;
      case 'settings':
        return <SettingsPage />;
      default:
        return <DashboardPage onNavigate={handleNavigate} />;
    }
  };

  return (
    <AppShell
      currentRoute={currentRoute}
      onRouteChange={handleNavigate}
      isSidebarOpen={isSidebarOpen}
      onSidebarOpenChange={setIsSidebarOpen}
    >
      {renderActivePage()}
    </AppShell>
  );
};

export default App;
