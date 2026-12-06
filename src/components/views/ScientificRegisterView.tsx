import React, { useEffect, useState } from 'react';
import { Download, Server, ShieldCheck } from 'lucide-react';
import {
  ASSUMPTIONS_REGISTER,
  DATA_SOURCES_REGISTER,
} from '../../data/adamaDefaults';
import {
  ResearchMember,
  ResearchTask,
  SimulationParams,
  SimulationResult,
} from '../../types/microgrid';
import {
  exportParametersJson,
  exportResearchProgressReport,
  exportSimulationCsv,
} from '../../utils/exportUtils';

interface ScientificRegisterViewProps {
  params: SimulationParams;
  result: SimulationResult;
  members: ResearchMember[];
  tasks: ResearchTask[];
}

export const ScientificRegisterView: React.FC<ScientificRegisterViewProps> = ({
  params,
  result,
  members,
  tasks,
}) => {
  const [backendInfo, setBackendInfo] = useState<{
    activeEngine: string;
    pythonFastApiConfigured: boolean;
    message: string;
  } | null>(null);

  useEffect(() => {
    fetch('/api/backend-status')
      .then((r) => r.json())
      .then((data) => setBackendInfo(data))
      .catch(() =>
        setBackendInfo({
          activeEngine: 'Browser Prototype TS Solver',
          pythonFastApiConfigured: false,
          message: 'Running local deterministic browser prototype model.',
        })
      );
  }, []);

  return (
    <div className="h-full overflow-y-auto p-4 lg:p-6 space-y-6 bg-[#07090E]">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-100">
            Scientific Integrity, Provenance Registers & Export Center
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Transparent classification of all inputs, assumptions, prototype limitations, Python simulation backend bridge, and reproducible data exports.
          </p>
        </div>
      </div>

      {/* Export Center & Model Engine Disclosure */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <section className="bg-[#0B0F17] border border-slate-800 rounded-md p-4 space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>Model Validation & Engine Status</span>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            This interactive platform runs a <strong>Prototype Physics & Equity-Dispatch Model</strong> in TypeScript so researchers can explore scenarios instantaneously without commercial software. It explicitly classifies every input and <strong>never presents simulated values as measured Adama field data</strong>.
          </p>
          <div className="bg-[#07090E] border border-slate-800 rounded p-3 text-xs space-y-1.5">
            <div className="flex items-center gap-2 text-cyan-300 font-medium">
              <Server className="w-3.5 h-3.5" />
              <span>Backend Simulation Engine Status</span>
            </div>
            <div className="text-slate-300">
              Active Engine: <span className="font-mono-tabular">{backendInfo?.activeEngine ?? result.engineLabel}</span>
            </div>
            <div className="text-slate-400 text-[11px]">
              {backendInfo?.message ?? 'Python FastAPI service (backend/main.py) provides PyPSA, pandapower, Pyomo + HiGHS, and scikit-learn endpoints when hosted in a Python environment.'}
            </div>
          </div>
        </section>

        <section className="bg-[#0B0F17] border border-slate-800 rounded-md p-4 space-y-3">
          <h3 className="text-sm font-semibold text-slate-100">Reproducible Research Exports</h3>
          <p className="text-xs text-slate-400">
            Download complete hourly simulation outputs, parameter configurations, or research milestone reports for thesis documentation and peer review.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => exportSimulationCsv(result)}
              className="px-3 py-2 bg-cyan-600 hover:bg-cyan-500 text-white rounded text-xs font-medium flex items-center justify-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Simulation Results (CSV)</span>
            </button>
            <button
              type="button"
              onClick={() => exportParametersJson(params, result.scenarioId)}
              className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 rounded text-xs font-medium flex items-center justify-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5 text-cyan-400" />
              <span>Parameter Config (JSON)</span>
            </button>
            <button
              type="button"
              onClick={() => exportResearchProgressReport(members, tasks)}
              className="sm:col-span-2 px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 rounded text-xs font-medium flex items-center justify-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5 text-emerald-400" />
              <span>Three-Member Progress Report (Markdown)</span>
            </button>
          </div>
        </section>
      </div>

      {/* Five-Tier Scientific Classification Taxonomy */}
      <section className="bg-[#0B0F17] border border-slate-800 rounded-md p-4 space-y-2.5">
        <h3 className="text-sm font-semibold text-slate-200">
          Mandatory Scientific & Engineering Classification Tags
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
          {[
            { tag: 'Existing infrastructure — verified data', desc: 'Assets imported directly from verified QGIS/GeoJSON utility or municipal records.' },
            { tag: 'Proposed infrastructure — research design', desc: 'Proposed Solar PV park, 60 kW Wind Turbine, BESS, AI Control Station, and smart grid sensors.' },
            { tag: 'Assumed infrastructure — illustrative model', desc: 'Representative 132/15/11/0.4 kV substation, transformer ratings, and synthetic neighborhood buildings.' },
            { tag: 'Simulated values — model output', desc: 'All hourly power flows, SoC trajectories, bus voltages, and sensor time series generated by the solver.' },
            { tag: 'Measured values — actual measurements', desc: 'Reserved exclusively for validated field meter, SCADA, or anemometer logger uploads (none pre-loaded).' },
          ].map((item) => (
            <div key={item.tag} className="bg-[#07090E] border border-slate-800 rounded p-2.5 space-y-1">
              <div className="font-medium text-amber-300">{item.tag}</div>
              <div className="text-[11px] text-slate-400 leading-snug">{item.desc}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Data-Source Register */}
      <section className="bg-[#0B0F17] border border-slate-800 rounded-md p-4 space-y-3">
        <h3 className="text-sm font-semibold text-slate-200">Data-Source Provenance Register</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400">
                <th className="py-2 pr-3 font-medium">Dataset</th>
                <th className="py-2 px-2 font-medium">Domain</th>
                <th className="py-2 px-2 font-medium">Classification</th>
                <th className="py-2 px-2 font-medium">Origin / Citation</th>
                <th className="py-2 px-2 font-medium">Resolution</th>
                <th className="py-2 pl-2 font-medium">Validation Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {DATA_SOURCES_REGISTER.map((ds) => (
                <tr key={ds.id}>
                  <td className="py-2.5 pr-3 font-medium text-slate-100">{ds.dataset}</td>
                  <td className="py-2.5 px-2 text-slate-300 whitespace-nowrap">{ds.domain}</td>
                  <td className="py-2.5 px-2 text-cyan-300 whitespace-nowrap">{ds.provenance}</td>
                  <td className="py-2.5 px-2 text-slate-300">{ds.citationOrOrigin}</td>
                  <td className="py-2.5 px-2 text-slate-400 whitespace-nowrap">{ds.spatialOrTemporalResolution}</td>
                  <td className="py-2.5 pl-2 text-amber-300">{ds.validationStatus}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Assumptions Register */}
      <section className="bg-[#0B0F17] border border-slate-800 rounded-md p-4 space-y-3">
        <h3 className="text-sm font-semibold text-slate-200">Engineering & Economic Assumptions Register</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400">
                <th className="py-2 pr-3 font-medium">Parameter</th>
                <th className="py-2 px-2 font-medium text-right">Value</th>
                <th className="py-2 px-2 font-medium">Classification</th>
                <th className="py-2 px-2 font-medium">Engineering Basis</th>
                <th className="py-2 pl-2 font-medium">Known Limitation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {ASSUMPTIONS_REGISTER.map((asm) => (
                <tr key={asm.id}>
                  <td className="py-2.5 pr-3 font-medium text-slate-100">{asm.parameter}</td>
                  <td className="py-2.5 px-2 text-right font-mono-tabular text-cyan-300 whitespace-nowrap">
                    {asm.value} {asm.unit}
                  </td>
                  <td className="py-2.5 px-2 text-slate-300 whitespace-nowrap">{asm.provenance}</td>
                  <td className="py-2.5 px-2 text-slate-300">{asm.basis}</td>
                  <td className="py-2.5 pl-2 text-slate-400">{asm.limitation}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
