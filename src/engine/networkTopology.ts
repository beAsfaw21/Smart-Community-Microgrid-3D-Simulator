import {
  HourlySimulationStep,
  MicrogridAsset,
  SimulationParams,
} from '../types/microgrid';

export interface TransformerTelemetry {
  ratedKva: number;
  primaryVoltageKv: number;
  secondaryVoltageKv: number;
  activePowerKw: number;
  reactivePowerKvar: number;
  apparentPowerKva: number;
  loadingPct: number;
  oilTempC: number;
  efficiencyPct: number;
  lossesKw: number;
  connectedCircuits: string[];
  operatingStatus: 'Nominal' | 'High Load' | 'Disconnected' | 'Flood Isolated';
}

const POWER_FACTOR = 0.92;
const TAN_PHI = Math.tan(Math.acos(POWER_FACTOR)); // ~0.426

export function computeTransformerTelemetry(
  asset: MicrogridAsset,
  step: HourlySimulationStep,
  params: SimulationParams
): TransformerTelemetry {
  const ratedKva = asset.ratedKva ?? 500;
  const primaryVoltageKv = asset.primaryVoltageKv ?? 11;
  const secondaryVoltageKv = asset.secondaryVoltageKv ?? 0.4;

  // Determine active kW passing through this specific transformer based on its downstream circuit loads
  let activePowerKw = 0;
  let floodIsolated = false;

  if (asset.id === 'tx_main_11_04') {
    activePowerKw = step.gridConnected
      ? Math.abs(step.gridImportKw - step.gridExportKw)
      : 0;
  } else if (asset.id === 'substation_eeu') {
    activePowerKw = step.gridConnected
      ? Math.abs(step.gridImportKw - step.gridExportKw)
      : 0;
  } else {
    // Pole-mounted transformer serving specific downstream building assets
    const downstreamIds = asset.downstreamIds ?? [];
    const downstreamAllocs = step.allocations.filter((a) => downstreamIds.includes(a.assetId));
    activePowerKw = downstreamAllocs.reduce((sum, a) => sum + a.allocatedKw, 0);
    floodIsolated =
      params.floodSeverityActive &&
      (asset.floodExposed ||
        (downstreamAllocs.length > 0 && downstreamAllocs.every((a) => a.status === 'Flood Isolated')));
  }

  const reactivePowerKvar = Math.round(activePowerKw * TAN_PHI * 100) / 100;
  const apparentPowerKva = Math.round((activePowerKw / POWER_FACTOR) * 100) / 100;
  const loadingPct = Math.round((apparentPowerKva / ratedKva) * 1000) / 10;

  // Modelled transformer losses: no-load core loss (~0.28% of rated kVA when energized) + I²R copper loss (~1.1% at 100% load)
  const energized =
    !floodIsolated &&
    (asset.type === 'pole_transformer'
      ? activePowerKw > 0.1 || step.gridConnected
      : step.gridConnected);
  const coreLossKw = energized ? ratedKva * 0.0028 : 0;
  const loadRatio = loadingPct / 100;
  const copperLossKw = energized ? ratedKva * 0.011 * loadRatio * loadRatio : 0;
  const lossesKw = Math.round((coreLossKw + copperLossKw) * 100) / 100;
  const efficiencyPct =
    activePowerKw > 0.5
      ? Math.round((activePowerKw / (activePowerKw + lossesKw)) * 1000) / 10
      : energized
      ? 98.5
      : 0;

  // Modelled IEEE/IEC top-oil temperature estimate: ambient + core rise + load^1.6 copper rise
  const oilTempC = energized
    ? Math.round((params.ambientTempC + 10 + 36 * Math.pow(Math.min(1.4, loadRatio), 1.6)) * 10) / 10
    : Math.round(params.ambientTempC * 10) / 10;

  let operatingStatus: TransformerTelemetry['operatingStatus'] = 'Nominal';
  if (floodIsolated) {
    operatingStatus = 'Flood Isolated';
  } else if (!energized) {
    operatingStatus = 'Disconnected';
  } else if (loadingPct > 80) {
    operatingStatus = 'High Load';
  }

  const connectedCircuits = (asset.downstreamIds ?? []).map((id) => id.replace(/^bldg_|^tx_/, ''));

  return {
    ratedKva,
    primaryVoltageKv,
    secondaryVoltageKv,
    activePowerKw: Math.round(activePowerKw * 100) / 100,
    reactivePowerKvar,
    apparentPowerKva,
    loadingPct,
    oilTempC,
    efficiencyPct,
    lossesKw,
    connectedCircuits: connectedCircuits.length > 0 ? connectedCircuits : [asset.busId],
    operatingStatus,
  };
}

export function getConnectedAssetIds(
  selectedAssetId: string,
  assets: MicrogridAsset[]
): { upstream: Set<string>; downstream: Set<string> } {
  const byId = new Map(assets.map((a) => [a.id, a]));
  const upstream = new Set<string>();
  const downstream = new Set<string>();

  const walkUpstream = (id: string) => {
    const node = byId.get(id);
    if (!node?.upstreamIds) return;
    for (const up of node.upstreamIds) {
      if (!upstream.has(up)) {
        upstream.add(up);
        walkUpstream(up);
      }
    }
  };

  const walkDownstream = (id: string) => {
    const node = byId.get(id);
    if (!node?.downstreamIds) return;
    for (const down of node.downstreamIds) {
      if (!downstream.has(down)) {
        downstream.add(down);
        walkDownstream(down);
      }
    }
  };

  walkUpstream(selectedAssetId);
  walkDownstream(selectedAssetId);

  return { upstream, downstream };
}
