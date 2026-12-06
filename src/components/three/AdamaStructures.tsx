import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import {
  AssetHourAllocation,
  HourlySimulationStep,
  MicrogridAsset,
  SimulationParams,
  SpatialLayerClass,
} from '../../types/microgrid';
import { computeTransformerTelemetry } from '../../engine/networkTopology';
import {
  CommunityCentreModel,
  HealthCentreModel,
  MarketplaceModel,
  PrimarySchoolModel,
  ResidentialClusterModel,
  ShelterModel,
  WaterStationModel,
} from './EthiopianBuildings';
import {
  BessFacilityModel,
  ControlCentreModel,
  MainTransformerModel,
  PoleTransformerModel,
  SolarPvParkModel,
  SubstationModel,
} from './ElectricalEquipment';

export const LAYER_CLASS_COLORS: Record<SpatialLayerClass, string> = {
  'Actual geographic data': '#10B981',
  'Modelled infrastructure': '#06B6D4',
  'Assumed buildings and loads': '#F59E0B',
  'Proposed future infrastructure': '#A855F7',
};

const LabelSprite: React.FC<{
  title: string;
  subtitle: string;
  accentColor: string;
  selected: boolean;
  positionY: number;
}> = ({ title, subtitle, accentColor, selected, positionY }) => {
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 420;
    canvas.height = 92;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = selected ? 'rgba(9, 24, 42, 0.94)' : 'rgba(11, 15, 23, 0.88)';
      ctx.strokeStyle = selected ? '#22D3EE' : '#334155';
      ctx.lineWidth = selected ? 3 : 2;
      ctx.beginPath();
      ctx.roundRect(4, 4, canvas.width - 8, canvas.height - 8, 10);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#F1F5F9';
      ctx.font = '600 22px system-ui, -apple-system, sans-serif';
      ctx.fillText(title.slice(0, 30), 18, 38);

      if (subtitle) {
        ctx.fillStyle = accentColor;
        ctx.font = '500 18px ui-monospace, monospace';
        ctx.fillText(subtitle, 18, 68);
      }
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, [title, subtitle, accentColor, selected]);

  useEffect(() => {
    return () => {
      texture.dispose();
    };
  }, [texture]);

  return (
    <sprite position={[0, positionY, 0]} scale={[8.6, 1.9, 1]} renderOrder={10}>
      <spriteMaterial map={texture} transparent depthTest={false} />
    </sprite>
  );
};

interface Asset3DModelProps {
  asset: MicrogridAsset;
  allocation?: AssetHourAllocation;
  step: HourlySimulationStep;
  params: SimulationParams;
  selected: boolean;
  hovered: boolean;
  isUpstream: boolean;
  isDownstream: boolean;
  showLabels: boolean;
  showProvenanceRings: boolean;
  showBuildings: boolean;
  isNight: boolean;
  onSelect: (id: string) => void;
  onHover: (id: string | null) => void;
}

export const Asset3DModel: React.FC<Asset3DModelProps> = ({
  asset,
  allocation,
  step,
  params,
  selected,
  hovered,
  isUpstream,
  isDownstream,
  showLabels,
  showProvenanceRings,
  showBuildings,
  isNight,
  onSelect,
  onHover,
}) => {
  const [x, y, z] = asset.position;
  const [w, h, d] = asset.footprint;

  // Hide non-electrical buildings when Infrastructure View isolates the electrical network
  if (asset.type === 'building' && !showBuildings) {
    return null;
  }

  const isFloodIsolated =
    allocation?.status === 'Flood Isolated' ||
    (asset.type === 'pole_transformer' && params.floodSeverityActive && asset.floodExposed);
  const isDisconnected = allocation?.status === 'Disconnected';
  const isCurtailed = allocation?.status === 'Curtailed';
  const isPowered = allocation ? allocation.allocatedKw > 0.1 : asset.type !== 'substation' || step.gridConnected;

  const statusColor = isFloodIsolated
    ? '#EF4444'
    : isDisconnected
    ? '#EF4444'
    : isCurtailed
    ? '#F59E0B'
    : '#10B981';

  const layerColor = LAYER_CLASS_COLORS[asset.layerClass];
  const windowEmissive = isNight && isPowered ? '#FBBF24' : isPowered ? '#38BDF8' : '#0F172A';
  const windowEmissiveIntensity = isNight && isPowered ? 1.25 : isPowered ? 0.12 : 0;

  const handlePointerOver = (e: { stopPropagation: () => void }) => {
    e.stopPropagation();
    onHover(asset.id);
    document.body.style.cursor = 'pointer';
  };
  const handlePointerOut = () => {
    onHover(null);
    document.body.style.cursor = 'default';
  };
  const handleClick = (e: { stopPropagation: () => void }) => {
    e.stopPropagation();
    onSelect(asset.id);
  };

  let labelSub = '';
  let labelColor = '#94A3B8';
  const txTelemetry =
    asset.type === 'transformer' || asset.type === 'pole_transformer'
      ? computeTransformerTelemetry(asset, step, params)
      : null;

  if (allocation) {
    labelSub = `${allocation.allocatedKw.toFixed(0)}/${allocation.demandKw.toFixed(0)} kW · P${allocation.priority}`;
    labelColor = statusColor;
  } else if (asset.type === 'solar_pv') {
    labelSub = `PV ${step.pvGenerationKw.toFixed(0)} kW`;
    labelColor = '#FBBF24';
  } else if (asset.type === 'bess') {
    labelSub = `SoC ${step.batterySocPct.toFixed(0)}%`;
    labelColor = '#22D3EE';
  } else if (txTelemetry) {
    labelSub = `${txTelemetry.ratedKva} kVA · Load ${txTelemetry.loadingPct.toFixed(0)}%`;
    labelColor =
      txTelemetry.operatingStatus === 'Flood Isolated'
        ? '#EF4444'
        : txTelemetry.loadingPct > 80
        ? '#F59E0B'
        : '#60A5FA';
  } else if (asset.type === 'substation') {
    labelSub = step.gridConnected ? `Grid ${step.gridImportKw.toFixed(0)} kW` : 'GRID OUTAGE';
    labelColor = step.gridConnected ? '#60A5FA' : '#EF4444';
  } else if (asset.type === 'control_centre') {
    labelSub = step.gridConnected ? 'Sync · Grid-Tied' : 'Islanded Mode';
    labelColor = step.gridConnected ? '#10B981' : '#F59E0B';
  }

  const ringColor = selected
    ? '#22D3EE'
    : isUpstream
    ? '#3B82F6'
    : isDownstream
    ? '#10B981'
    : hovered
    ? '#F8FAFC'
    : layerColor;

  const showRing = selected || hovered || isUpstream || isDownstream || showProvenanceRings;

  return (
    <group
      position={[x, y, z]}
      onPointerOver={handlePointerOver}
      onPointerOut={handlePointerOut}
      onClick={handleClick}
    >
      {/* Selection / Upstream / Downstream / Provenance Ground Ring */}
      {showRing && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, 0]}>
          <ringGeometry
            args={[
              Math.max(w, d) * 0.56,
              Math.max(w, d) * 0.56 + (selected || isUpstream || isDownstream ? 0.62 : 0.3),
              36,
            ]}
          />
          <meshBasicMaterial
            color={ringColor}
            transparent
            opacity={selected ? 0.95 : isUpstream || isDownstream ? 0.85 : hovered ? 0.72 : 0.36}
            side={THREE.DoubleSide}
          />
        </mesh>
      )}

      {/* Hazard / Curtailed Ring */}
      {(isFloodIsolated || isDisconnected || isCurtailed) && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.06, 0]}>
          <ringGeometry args={[Math.max(w, d) * 0.48, Math.max(w, d) * 0.53, 32]} />
          <meshBasicMaterial color={statusColor} transparent opacity={0.85} side={THREE.DoubleSide} />
        </mesh>
      )}

      {/* Composite Procedural Model per Asset Type */}
      {asset.type === 'solar_pv' && <SolarPvParkModel step={step} />}
      {asset.type === 'bess' && <BessFacilityModel step={step} />}
      {asset.type === 'substation' && <SubstationModel gridOnline={step.gridConnected} />}
      {asset.type === 'transformer' && (
        <MainTransformerModel
          loadingPct={txTelemetry?.loadingPct ?? step.transformerLoadingPct}
          gridOnline={step.gridConnected}
        />
      )}
      {asset.type === 'pole_transformer' && (
        <PoleTransformerModel
          ratedKva={asset.ratedKva ?? 160}
          loadingPct={txTelemetry?.loadingPct ?? 0}
          isFloodIsolated={isFloodIsolated}
        />
      )}
      {asset.type === 'control_centre' && (
        <ControlCentreModel isPowered={true} gridOnline={step.gridConnected} />
      )}
      {asset.type === 'building' && asset.sector === 'health' && (
        <HealthCentreModel windowEmissive={windowEmissive} windowIntensity={windowEmissiveIntensity} />
      )}
      {asset.type === 'building' && asset.sector === 'water' && (
        <WaterStationModel isPowered={isPowered} isFloodIsolated={isFloodIsolated} />
      )}
      {asset.type === 'building' && asset.sector === 'shelter' && (
        <ShelterModel windowEmissive={windowEmissive} windowIntensity={windowEmissiveIntensity} />
      )}
      {asset.type === 'building' && asset.sector === 'community' && (
        <CommunityCentreModel windowEmissive={windowEmissive} windowIntensity={windowEmissiveIntensity} />
      )}
      {asset.type === 'building' && asset.sector === 'school' && (
        <PrimarySchoolModel windowEmissive={windowEmissive} windowIntensity={windowEmissiveIntensity} />
      )}
      {asset.type === 'building' && asset.sector === 'business' && (
        <MarketplaceModel windowEmissive={windowEmissive} windowIntensity={windowEmissiveIntensity} />
      )}
      {asset.type === 'building' && asset.sector === 'residential' && (
        <ResidentialClusterModel
          windowEmissive={windowEmissive}
          windowIntensity={windowEmissiveIntensity}
          variant={asset.id}
        />
      )}

      {/* Crisp 3D Sprite Label */}
      {(showLabels || selected || isUpstream || isDownstream) && (
        <LabelSprite
          title={asset.name.split('(')[0].trim()}
          subtitle={labelSub}
          accentColor={labelColor}
          selected={selected}
          positionY={h + 2.3}
        />
      )}
    </group>
  );
};
