import { AppSettings, DEFAULT_SETTINGS } from '../types/settings';
import { SessionRecord } from '../types/session';

const SETTINGS_KEY = 'flexaura_settings_v1';
const SESSIONS_KEY = 'flexaura_sessions_v1';

export const storageService = {
  getSettings(): AppSettings {
    try {
      const stored = localStorage.getItem(SETTINGS_KEY);
      if (!stored) return { ...DEFAULT_SETTINGS };
      return { ...DEFAULT_SETTINGS, ...JSON.parse(stored) };
    } catch {
      return { ...DEFAULT_SETTINGS };
    }
  },

  saveSettings(settings: AppSettings): void {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch (e) {
      console.error('Failed to persist settings:', e);
    }
  },

  resetSettings(): AppSettings {
    try {
      localStorage.removeItem(SETTINGS_KEY);
    } catch (e) {
      console.error('Failed to reset settings:', e);
    }
    return { ...DEFAULT_SETTINGS };
  },

  getSessions(): SessionRecord[] {
    try {
      const stored = localStorage.getItem(SESSIONS_KEY);
      if (!stored) return [];
      return JSON.parse(stored);
    } catch {
      return [];
    }
  },

  saveSession(session: SessionRecord): void {
    try {
      const sessions = this.getSessions();
      sessions.unshift(session);
      localStorage.setItem(SESSIONS_KEY, JSON.stringify(sessions));
    } catch (e) {
      console.error('Failed to save session:', e);
    }
  },

  clearSessions(): void {
    try {
      localStorage.removeItem(SESSIONS_KEY);
    } catch (e) {
      console.error('Failed to clear sessions:', e);
    }
  },

  deleteSession(sessionId: string): void {
    try {
      const sessions = this.getSessions().filter(s => s.id !== sessionId);
      localStorage.setItem(SESSIONS_KEY, JSON.stringify(sessions));
    } catch (e) {
      console.error('Failed to delete session:', e);
    }
  }
};
