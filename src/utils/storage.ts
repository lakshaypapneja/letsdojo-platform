import type {
  DriftAlert,
  ExecutivePersona,
  RoleplaySessionRecord,
  RubricConfig,
  ScoredCall,
  ThemeMode,
} from '../types/letsdojo';

const KEYS = {
  theme: 'letsdojo_theme_v1',
  persona: 'letsdojo_persona_v1',
  rubric: 'letsdojo_rubric_v1',
  roleplayHistory: 'letsdojo_roleplay_history_v1',
  customCalls: 'letsdojo_custom_calls_v1',
  resolvedAlerts: 'letsdojo_resolved_alerts_v1',
};

function safeRead<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWrite<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore quota/storage errors in private contexts
  }
}

export const storage = {
  loadTheme: (): ThemeMode => safeRead<ThemeMode>(KEYS.theme, 'dark'),
  saveTheme: (theme: ThemeMode) => safeWrite(KEYS.theme, theme),

  loadPersona: (): ExecutivePersona => safeRead<ExecutivePersona>(KEYS.persona, 'cro'),
  savePersona: (persona: ExecutivePersona) => safeWrite(KEYS.persona, persona),

  loadRubric: (fallback: RubricConfig): RubricConfig => safeRead<RubricConfig>(KEYS.rubric, fallback),
  saveRubric: (rubric: RubricConfig) => safeWrite(KEYS.rubric, rubric),

  loadRoleplayHistory: (fallback: RoleplaySessionRecord[]): RoleplaySessionRecord[] =>
    safeRead<RoleplaySessionRecord[]>(KEYS.roleplayHistory, fallback),
  saveRoleplayHistory: (items: RoleplaySessionRecord[]) => safeWrite(KEYS.roleplayHistory, items),

  loadCustomCalls: (): ScoredCall[] => safeRead<ScoredCall[]>(KEYS.customCalls, []),
  saveCustomCalls: (items: ScoredCall[]) => safeWrite(KEYS.customCalls, items),

  loadAlertStates: (): Record<string, DriftAlert['severity']> =>
    safeRead<Record<string, DriftAlert['severity']>>(KEYS.resolvedAlerts, {}),
  saveAlertStates: (states: Record<string, DriftAlert['severity']>) =>
    safeWrite(KEYS.resolvedAlerts, states),

  resetAll: () => {
    Object.values(KEYS).forEach((k) => {
      try {
        window.localStorage.removeItem(k);
      } catch {
        // Ignore
      }
    });
  },
};
