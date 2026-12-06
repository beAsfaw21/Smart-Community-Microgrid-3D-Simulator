import { useEffect, useMemo, useState } from 'react';
import {
  ADAMA_ASSETS,
  DEFAULT_SIMULATION_PARAMS,
  INITIAL_RESEARCH_TASKS,
  RESEARCH_MEMBERS,
  SCENARIOS,
} from './data/adamaDefaults';
import { runMicrogridSimulation } from './engine/microgridEngine';
import {
  AppView,
  ImportedGeoFeature,
  ResearchTask,
  ScenarioDefinition,
  ScenarioId,
  SimulationParams,
} from './types/microgrid';
import { TopTelemetryBar } from './components/TopTelemetryBar';
import { LeftSidebar } from './components/LeftSidebar';
import { RightInspectorPanel } from './components/RightInspectorPanel';
import { BottomSimulationDock } from './components/BottomSimulationDock';
import { AdamaNeighborhoodScene } from './components/three/AdamaNeighborhoodScene';
import { GisMapView } from './components/views/GisMapView';
import { ElectricalNetworkView } from './components/views/ElectricalNetworkView';
import { ScenariosView } from './components/views/ScenariosView';
import { AiOptimizationView } from './components/views/AiOptimizationView';
import { ResearchAnalyticsView } from './components/views/ResearchAnalyticsView';
import { TeamProgressView } from './components/views/TeamProgressView';
import { ScientificRegisterView } from './components/views/ScientificRegisterView';
import { exportSimulationCsv } from './utils/exportUtils';

const TEAM_STORAGE_KEY = 'adama_microgrid_team_tasks_v1';

export default function App() {
  const [activeView, setActiveView] = useState<AppView>('twin_3d');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [mobileInspectorOpen, setMobileInspectorOpen] = useState(false);

  const [activeScenarioId, setActiveScenarioId] = useState<ScenarioId>('A');
  const [params, setParams] = useState<SimulationParams>(DEFAULT_SIMULATION_PARAMS);
  const [selectedAssetId, setSelectedAssetId] = useState<string>('solar_pv_park');

  // Playback state
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [speedMult, setSpeedMult] = useState<number>(2);
  const [currentHourIndex, setCurrentHourIndex] = useState<number>(11); // Start at 11:00 EAT Adama midday

  // GIS State
  const [importedGeoFeatures, setImportedGeoFeatures] = useState<ImportedGeoFeature[]>([]);
  const [gisCentroid, setGisCentroid] = useState<[number, number] | null>(null);
  const [showActualGisLayer, setShowActualGisLayer] = useState<boolean>(true);

  // Team Progress State
  const [researchTasks, setResearchTasks] = useState<ResearchTask[]>(() => {
    try {
      const saved = localStorage.getItem(TEAM_STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore storage errors
    }
    return INITIAL_RESEARCH_TASKS;
  });

  // Sync team tasks to localStorage + backend API if available
  useEffect(() => {
    try {
      localStorage.setItem(TEAM_STORAGE_KEY, JSON.stringify(researchTasks));
    } catch {
      // ignore
    }
  }, [researchTasks]);

  const simulationResult = useMemo(
    () => runMicrogridSimulation(params, activeScenarioId, ADAMA_ASSETS),
    [params, activeScenarioId]
  );

  // Clamp hour index when duration changes (24h <-> 72h)
  useEffect(() => {
    if (currentHourIndex >= simulationResult.steps.length) {
      setCurrentHourIndex(0);
    }
  }, [simulationResult.steps.length, currentHourIndex]);

  // Simulation Playback Loop
  useEffect(() => {
    if (!isPlaying) return;
    const stepMs = Math.max(180, Math.round(900 / speedMult));
    const timer = window.setInterval(() => {
      setCurrentHourIndex((prev) => (prev + 1) % simulationResult.steps.length);
    }, stepMs);
    return () => window.clearInterval(timer);
  }, [isPlaying, speedMult, simulationResult.steps.length]);

  const currentStep =
    simulationResult.steps[currentHourIndex] ?? simulationResult.steps[0];
  const activeScenario =
    SCENARIOS.find((s) => s.id === activeScenarioId) ?? SCENARIOS[0];

  const handleUpdateParams = (patch: Partial<SimulationParams>) => {
    setParams((prev) => ({ ...prev, ...patch }));
  };

  const handleSelectScenario = (scenario: ScenarioDefinition) => {
    setActiveScenarioId(scenario.id);
    setParams((prev) => ({
      ...prev,
      ...scenario.patchParams,
    }));
    setCurrentHourIndex(
      scenario.patchParams.outageStartHour !== undefined &&
        scenario.patchParams.outageDurationHours &&
        scenario.patchParams.outageDurationHours < 24
        ? scenario.patchParams.outageStartHour
        : 12
    );
  };

  const handleRunHorizon = (hours: 24 | 72) => {
    setParams((prev) => ({
      ...prev,
      durationHours: hours,
      outageDurationHours:
        hours === 72 && prev.outageDurationHours > 0
          ? 72
          : Math.min(prev.outageDurationHours, hours),
    }));
    setCurrentHourIndex(0);
    setIsPlaying(true);
  };

  const handleReset = () => {
    setIsPlaying(false);
    setActiveScenarioId('A');
    setParams(DEFAULT_SIMULATION_PARAMS);
    setCurrentHourIndex(11);
  };

  const handleUpdateTask = (taskId: string, patch: Partial<ResearchTask>) => {
    setResearchTasks((prev) => {
      const next = prev.map((t) => (t.id === taskId ? { ...t, ...patch } : t));
      fetch('/api/team-progress', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tasks: next }),
      }).catch(() => {});
      return next;
    });
  };

  return (
    <div
      className="h-screen w-screen flex flex-col bg-[#07090E] text-slate-100 overflow-hidden"
      data-scenario={activeScenarioId}
      data-playing={String(isPlaying)}
    >
      <TopTelemetryBar
        activeScenario={activeScenario}
        currentStep={currentStep}
        strategy={params.strategy}
        engineLabel={simulationResult.engineLabel}
        onExportCsv={() => exportSimulationCsv(simulationResult)}
        onToggleMobileNav={() => setMobileNavOpen((v) => !v)}
        onToggleMobileInspector={() => setMobileInspectorOpen((v) => !v)}
      />

      <div className="flex-1 flex min-h-0 overflow-hidden">
        <LeftSidebar
          activeView={activeView}
          onSelectView={setActiveView}
          mobileOpen={mobileNavOpen}
          onCloseMobile={() => setMobileNavOpen(false)}
        />

        <main className="flex-1 min-w-0 min-h-0 relative overflow-hidden">
          <div className={activeView === 'twin_3d' ? 'w-full h-full' : 'hidden'}>
            <AdamaNeighborhoodScene
              assets={ADAMA_ASSETS}
              step={currentStep}
              allSteps={simulationResult.steps}
              params={params}
              onUpdateParams={handleUpdateParams}
              selectedAssetId={selectedAssetId}
              onSelectAsset={setSelectedAssetId}
              cloudCoverPct={params.cloudCoverPct}
              floodActive={params.floodSeverityActive}
              speedMult={speedMult}
              isPlaying={isPlaying && activeView === 'twin_3d'}
              importedFeatures={importedGeoFeatures}
              showActualGisLayer={showActualGisLayer}
            />
          </div>

          {activeView === 'gis_map' && (
            <GisMapView
              assets={ADAMA_ASSETS}
              importedFeatures={importedGeoFeatures}
              centroid={gisCentroid}
              onImportFeatures={(features, centroid) => {
                setImportedGeoFeatures(features);
                setGisCentroid(centroid);
              }}
              showActualGisLayer={showActualGisLayer}
              onToggleActualGisLayer={setShowActualGisLayer}
              onSelectAsset={(id) => {
                setSelectedAssetId(id);
              }}
              floodActive={params.floodSeverityActive}
            />
          )}

          {activeView === 'network' && (
            <ElectricalNetworkView
              step={currentStep}
              params={params}
              assets={ADAMA_ASSETS}
              onSelectAsset={setSelectedAssetId}
            />
          )}

          {activeView === 'scenarios' && (
            <ScenariosView
              activeScenarioId={activeScenarioId}
              params={params}
              onSelectScenario={handleSelectScenario}
            />
          )}

          {activeView === 'ai_optimization' && (
            <AiOptimizationView
              params={params}
              activeScenarioId={activeScenarioId}
              result={simulationResult}
              onUpdateParams={handleUpdateParams}
            />
          )}

          {activeView === 'analytics' && (
            <ResearchAnalyticsView result={simulationResult} params={params} />
          )}

          {activeView === 'team_progress' && (
            <TeamProgressView tasks={researchTasks} onUpdateTask={handleUpdateTask} />
          )}

          {activeView === 'scientific_register' && (
            <ScientificRegisterView
              params={params}
              result={simulationResult}
              members={RESEARCH_MEMBERS}
              tasks={researchTasks}
            />
          )}
        </main>

        <RightInspectorPanel
          assets={ADAMA_ASSETS}
          selectedAssetId={selectedAssetId}
          onSelectAsset={setSelectedAssetId}
          params={params}
          onUpdateParams={handleUpdateParams}
          currentStep={currentStep}
          allSteps={simulationResult.steps}
          mobileOpen={mobileInspectorOpen}
          onCloseMobile={() => setMobileInspectorOpen(false)}
        />
      </div>

      <BottomSimulationDock
        isPlaying={isPlaying}
        onTogglePlay={() => setIsPlaying((v) => !v)}
        onReset={handleReset}
        speedMult={speedMult}
        onChangeSpeed={setSpeedMult}
        currentHourIndex={currentHourIndex}
        totalHours={simulationResult.steps.length}
        onSeekHour={(h) => {
          setIsPlaying(false);
          setCurrentHourIndex(h);
        }}
        params={params}
        onUpdateParams={handleUpdateParams}
        onRunHorizon={handleRunHorizon}
        currentStep={currentStep}
      />
    </div>
  );
}
