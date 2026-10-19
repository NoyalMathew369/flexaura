export type AppRoute =
  | 'dashboard'
  | 'exercises'
  | 'monitoring'
  | 'history'
  | 'reports'
  | 'devices'
  | 'settings';

export interface NavigationItem {
  id: AppRoute;
  label: string;
  description: string;
  iconName: string;
  badge?: string;
}
