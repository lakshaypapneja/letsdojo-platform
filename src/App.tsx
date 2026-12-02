import { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  COMPLIANCE_CHECKS,
  DEFAULT_RUBRIC,
  DRIFT_ALERTS,
  INITIAL_ROLEPLAY_HISTORY,
  LIVE_CALL_SCENARIOS,
  ROLEPLAY_SCENARIOS,
  SCORED_CALLS,
  VOICE_QA_MEMBERS,
} from './data/mockData';
import type {
  DriftAlert,
  ExecutivePersona,
  PageId,
  RoleplaySessionRecord,
  RubricConfig,
  ScoredCall,
  ThemeMode,
} from './types/letsdojo';
import { storage } from './utils/storage';
import { Sidebar } from './components/layout/Sidebar';
import { Topbar } from './components/layout/Topbar';
import { CommandPalette } from './components/ui/CommandPalette';
import { ToastContainer, type ToastItem } from './components/ui/Toast';
import { DIRECTOR_TOUR_STEPS, DirectorTourBar } from './components/ui/DirectorTourBar';
import { OverviewPage } from './pages/OverviewPage';
import { RoleplayPage } from './pages/RoleplayPage';
import { CallScoringPage } from './pages/CallScoringPage';
import { CopilotPage } from './pages/CopilotPage';
import { VoiceQaPage } from './pages/VoiceQaPage';
import { RubricsPage } from './pages/RubricsPage';

export default function App() {
  const [theme, setTheme] = useState<ThemeMode>(() => storage.loadTheme());
  const [persona, setPersona] = useState<ExecutivePersona>(() => storage.loadPersona());
  const [activePage, setActivePage] = useState<PageId>('overview');

  const [rubric, setRubric] = useState<RubricConfig>(() => storage.loadRubric(DEFAULT_RUBRIC));
  const [roleplayHistory, setRoleplayHistory] = useState<RoleplaySessionRecord[]>(() =>
    storage.loadRoleplayHistory(INITIAL_ROLEPLAY_HISTORY)
  );
  const [customCalls, setCustomCalls] = useState<ScoredCall[]>(() => storage.loadCustomCalls());
  const [alertStates, setAlertStates] = useState<Record<string, DriftAlert['severity']>>(() =>
    storage.loadAlertStates()
  );

  const [selectedRoleplayId, setSelectedRoleplayId] = useState(ROLEPLAY_SCENARIOS[0].id);
  const [selectedCallId, setSelectedCallId] = useState(SCORED_CALLS[0].id);
  const [elgOpen, setElgOpen] = useState(false);

  const [commandOpen, setCommandOpen] = useState(false);
  const [tourIndex, setTourIndex] = useState<number | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const notify = useCallback((message: string, type: ToastItem['type'] = 'success') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3000);
  }, []);

  // Sync dark/light class onto <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    storage.saveTheme(theme);
  }, [theme]);

  // Global keyboard shortcuts: Cmd/Ctrl+K + 1-6 page navigation
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen((v) => !v);
        return;
      }

      const target = e.target as HTMLElement | null;
      const isInput =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.tagName === 'SELECT' ||
        target?.isContentEditable;
      if (isInput || commandOpen) return;

      const map: Record<string, PageId> = {
        '1': 'overview',
        '2': 'roleplay',
        '3': 'scoring',
        '4': 'copilot',
        '5': 'voice-qa',
        '6': 'rubrics',
      };
      if (map[e.key]) {
        setActivePage(map[e.key]);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [commandOpen]);

  const allCalls = useMemo(() => [...customCalls, ...SCORED_CALLS], [customCalls]);

  const alerts = useMemo(
    () =>
      DRIFT_ALERTS.map((a) => ({
        ...a,
        severity: alertStates[a.id] ?? a.severity,
      })),
    [alertStates]
  );

  const openAlertsCount = alerts.filter((a) => a.severity !== 'resolved').length;

  const handleToggleTheme = useCallback(() => {
    setTheme((t) => (t === 'dark' ? 'light' : 'dark'));
  }, []);

  const handleChangePersona = useCallback((p: ExecutivePersona) => {
    setPersona(p);
    storage.savePersona(p);
  }, []);

  const handleChangeRubric = useCallback((next: RubricConfig) => {
    setRubric(next);
    storage.saveRubric(next);
  }, []);

  const handleSaveRoleplay = useCallback((record: RoleplaySessionRecord) => {
    setRoleplayHistory((prev) => {
      const next = [record, ...prev];
      storage.saveRoleplayHistory(next);
      return next;
    });
  }, []);

  const handleAddGradedCall = useCallback((call: ScoredCall) => {
    setCustomCalls((prev) => {
      const next = [call, ...prev];
      storage.saveCustomCalls(next);
      return next;
    });
  }, []);

  const handleResolveAlert = useCallback(
    (alertId: string) => {
      setAlertStates((prev) => {
        const next: Record<string, DriftAlert['severity']> = {
          ...prev,
          [alertId]: 'resolved',
        };
        storage.saveAlertStates(next);
        return next;
      });
      notify('Guardrail patch deployed to production AI voice fleet', 'success');
    },
    [notify]
  );

  const handleLaunchRoleplay = useCallback((scenarioId: string) => {
    setSelectedRoleplayId(scenarioId);
    setActivePage('roleplay');
  }, []);

  const handleInspectCall = useCallback((callId: string) => {
    setSelectedCallId(callId);
    setElgOpen(false);
    setActivePage('scoring');
  }, []);

  const handleOpenElgSandbox = useCallback(() => {
    setElgOpen(true);
    setActivePage('scoring');
  }, []);

  const handleResetDemo = useCallback(() => {
    storage.resetAll();
    setRubric(DEFAULT_RUBRIC);
    setRoleplayHistory(INITIAL_ROLEPLAY_HISTORY);
    setCustomCalls([]);
    setAlertStates({});
    setSelectedCallId(SCORED_CALLS[0].id);
    setSelectedRoleplayId(ROLEPLAY_SCENARIOS[0].id);
    setElgOpen(false);
    notify('Restored default Letsdojo demo state', 'info');
  }, [notify]);

  const handleTourStep = useCallback((idx: number) => {
    const clamped = Math.max(0, Math.min(DIRECTOR_TOUR_STEPS.length - 1, idx));
    setTourIndex(clamped);
    const step = DIRECTOR_TOUR_STEPS[clamped];
    if (step) {
      setActivePage(step.page);
      if (step.page === 'scoring') setElgOpen(false);
    }
  }, []);

  return (
    <div className="flex h-screen w-full overflow-hidden bg-zinc-50 dark:bg-[#09090b] text-zinc-900 dark:text-zinc-100">
      <Sidebar
        activePage={activePage}
        onNavigate={setActivePage}
        openAlertsCount={openAlertsCount}
        roleplayCount={roleplayHistory.length}
        scoredCallCount={allCalls.length}
      />

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <Topbar
          activePage={activePage}
          theme={theme}
          onToggleTheme={handleToggleTheme}
          persona={persona}
          onChangePersona={handleChangePersona}
          onOpenCommand={() => setCommandOpen(true)}
          onStartDirectorTour={() => handleTourStep(0)}
        />

        <main className="dojo-grid-bg flex-1 overflow-y-auto px-5 py-5 pb-20">
          <AnimatePresence mode="wait">
            <motion.div
              key={activePage}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16, ease: 'easeOut' }}
            >
              {activePage === 'overview' && (
                <OverviewPage
                  persona={persona}
                  rubric={rubric}
                  calls={allCalls}
                  roleplayHistory={roleplayHistory}
                  members={VOICE_QA_MEMBERS}
                  alerts={alerts}
                  onNavigate={setActivePage}
                  onLaunchRoleplay={handleLaunchRoleplay}
                  onInspectCall={handleInspectCall}
                  onOpenElgSandbox={handleOpenElgSandbox}
                />
              )}

              {activePage === 'roleplay' && (
                <RoleplayPage
                  scenarios={ROLEPLAY_SCENARIOS}
                  selectedScenarioId={selectedRoleplayId}
                  onSelectScenario={setSelectedRoleplayId}
                  history={roleplayHistory}
                  onSaveSession={handleSaveRoleplay}
                  onNotify={notify}
                />
              )}

              {activePage === 'scoring' && (
                <CallScoringPage
                  calls={allCalls}
                  selectedCallId={selectedCallId}
                  onSelectCall={setSelectedCallId}
                  elgOpen={elgOpen}
                  onToggleElg={setElgOpen}
                  rubric={rubric}
                  onAddGradedCall={handleAddGradedCall}
                  onPracticeInRoleplay={handleLaunchRoleplay}
                  onNotify={notify}
                />
              )}

              {activePage === 'copilot' && (
                <CopilotPage scenarios={LIVE_CALL_SCENARIOS} onNotify={notify} />
              )}

              {activePage === 'voice-qa' && (
                <VoiceQaPage
                  members={VOICE_QA_MEMBERS}
                  alerts={alerts}
                  complianceChecks={COMPLIANCE_CHECKS}
                  rubric={rubric}
                  onResolveAlert={handleResolveAlert}
                  onInspectCall={handleInspectCall}
                  onNotify={notify}
                />
              )}

              {activePage === 'rubrics' && (
                <RubricsPage
                  rubric={rubric}
                  calls={allCalls}
                  onChangeRubric={handleChangeRubric}
                  onNotify={notify}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      <CommandPalette
        open={commandOpen}
        onClose={() => setCommandOpen(false)}
        onNavigate={setActivePage}
        onLaunchRoleplay={handleLaunchRoleplay}
        onInspectCall={handleInspectCall}
        onOpenElgSandbox={handleOpenElgSandbox}
        onToggleTheme={handleToggleTheme}
        onResetDemo={handleResetDemo}
        theme={theme}
        scenarios={ROLEPLAY_SCENARIOS}
        calls={allCalls}
      />

      {tourIndex !== null && (
        <DirectorTourBar
          stepIndex={tourIndex}
          onStep={handleTourStep}
          onClose={() => setTourIndex(null)}
        />
      )}

      <ToastContainer
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
      />
    </div>
  );
}
