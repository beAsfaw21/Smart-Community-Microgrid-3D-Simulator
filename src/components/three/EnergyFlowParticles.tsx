import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Line } from '@react-three/drei';
import { HourlySimulationStep, MicrogridAsset } from '../../types/microgrid';

export const FLOW_COLORS = {
  pvToLoads: '#F59E0B',      // Solar Amber
  windToLoads: '#34D399',    // Wind Emerald-Mint
  pvToBess: '#10B981',       // Charge Emerald
  bessToLoads: '#06B6D4',    // BESS Discharge Cyan
  gridToLoads: '#3B82F6',    // Grid Import Blue
  gridExport: '#A855F7',     // Grid Export Violet
  curtailed: '#FB923C',      // Curtailed Orange
  unserved: '#EF4444',       // Unserved / Outage Red
  comms: '#C084FC',          // SCADA Comms Telemetry Link
};

interface FlowPath {
  id: string;
  points: [number, number, number][];
  color: string;
  powerKw: number;
  reverse?: boolean;
}

const _vecA = new THREE.Vector3();
const _vecB = new THREE.Vector3();
const _pos = new THREE.Vector3();
const _dummy = new THREE.Object3D();

function samplePolyline(points: [number, number, number][], t: number, out: THREE.Vector3): void {
  const segCount = points.length - 1;
  if (segCount <= 0) return;
  const scaled = Math.max(0, Math.min(0.9999, t)) * segCount;
  const idx = Math.floor(scaled);
  const localT = scaled - idx;
  _vecA.set(...points[idx]);
  _vecB.set(...points[idx + 1]);
  out.lerpVectors(_vecA, _vecB, localT);
}

const AnimatedFlowTrack: React.FC<{ path: FlowPath; speedMult: number; isPlaying: boolean }> = ({
  path,
  speedMult,
  isPlaying,
}) => {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const particleCount = 4;
  const phaseRef = useRef(0);

  useFrame((_, delta) => {
    if (!meshRef.current || path.powerKw <= 0.2) return;
    if (isPlaying) {
      const kwSpeed = 0.2 + Math.min(1.0, path.powerKw / 180) * 0.55;
      phaseRef.current = (phaseRef.current + delta * kwSpeed * Math.min(speedMult, 3)) % 1;
    }

    for (let i = 0; i < particleCount; i++) {
      let t = (phaseRef.current + i / particleCount) % 1;
      if (path.reverse) t = 1 - t;
      samplePolyline(path.points, t, _pos);
      _dummy.position.copy(_pos);
      const scale = 0.15 + Math.min(0.14, path.powerKw / 480);
      _dummy.scale.setScalar(scale);
      _dummy.updateMatrix();
      meshRef.current.setMatrixAt(i, _dummy.matrix);
    }
    meshRef.current.instanceMatrix.needsUpdate = true;
  });

  if (path.powerKw <= 0.2) return null;

  return (
    <group>
      <Line
        points={path.points}
        color={path.color}
        lineWidth={Math.min(2.6, 1.2 + path.powerKw / 120)}
        transparent
        opacity={0.74}
      />
      <instancedMesh
        ref={meshRef}
        args={[undefined, undefined, particleCount]}
        frustumCulled={false}
      >
        <sphereGeometry args={[0.85, 8, 8]} />
        <meshBasicMaterial color={path.color} />
      </instancedMesh>
    </group>
  );
};

// Toggleable SCADA & AI-EMS Communication Telemetry Overlay
export const CommunicationNetworkOverlay: React.FC<{
  assets: MicrogridAsset[];
  visible: boolean;
  floodActive: boolean;
  isPlaying: boolean;
}> = ({ assets, visible, floodActive, isPlaying }) => {
  const hubPos: [number, number, number] = [-11.8, 7.2, 8.8];
  const packetMeshRef = useRef<THREE.InstancedMesh>(null);
  const phaseRef = useRef(0);

  const links = useMemo(() => {
    return assets
      .filter((a) => a.id !== 'control_centre' && (a.commsConnected || a.type === 'sensor'))
      .map((a) => {
        const yOff = a.type === 'wind_turbine' ? 24.8 : a.type === 'sensor' ? 2.6 : a.footprint[1] * 0.75 + 0.6;
        const target: [number, number, number] = [a.position[0], yOff, a.position[2]];
        const mid: [number, number, number] = [
          (hubPos[0] + target[0]) / 2,
          Math.max(hubPos[1], target[1]) + 2.4,
          (hubPos[2] + target[2]) / 2,
        ];
        const faulted = floodActive && a.floodExposed;
        return {
          id: a.id,
          points: [target, mid, hubPos] as [number, number, number][],
          color: faulted ? '#F59E0B' : FLOW_COLORS.comms,
        };
      });
  }, [assets, floodActive]);

  useFrame((_, delta) => {
    if (!visible || !packetMeshRef.current || links.length === 0) return;
    if (isPlaying) {
      phaseRef.current = (phaseRef.current + Math.min(delta, 0.05) * 0.48) % 1;
    }
    for (let i = 0; i < links.length; i++) {
      const t = (phaseRef.current + (i * 0.19) % 1) % 1;
      samplePolyline(links[i].points, t, _pos);
      _dummy.position.copy(_pos);
      _dummy.scale.setScalar(0.14);
      _dummy.updateMatrix();
      packetMeshRef.current.setMatrixAt(i, _dummy.matrix);
    }
    packetMeshRef.current.instanceMatrix.needsUpdate = true;
  });

  if (!visible || links.length === 0) return null;

  return (
    <group>
      {links.map((lk) => (
        <Line
          key={`comms_${lk.id}`}
          points={lk.points}
          color={lk.color}
          lineWidth={1.1}
          dashed
          dashSize={0.9}
          gapSize={0.65}
          transparent
          opacity={0.55}
        />
      ))}
      <instancedMesh ref={packetMeshRef} args={[undefined, undefined, links.length]} frustumCulled={false}>
        <sphereGeometry args={[0.75, 6, 6]} />
        <meshBasicMaterial color={FLOW_COLORS.comms} />
      </instancedMesh>
    </group>
  );
};

export const EnergyFlowParticles: React.FC<{
  step: HourlySimulationStep;
  speedMult: number;
  floodActive: boolean;
  isPlaying?: boolean;
}> = ({ step, speedMult, floodActive, isPlaying = true }) => {
  const isPowered = (id: string): boolean => {
    const found = step.allocations.find((a) => a.assetId === id);
    return found ? found.allocatedKw > 0.2 : false;
  };

  const paths = useMemo<FlowPath[]>(() => {
    const list: FlowPath[] = [];

    // 1. HV Transmission Corridor -> EEU Substation -> Main 500 kVA Tx -> Control Bus
    if (step.gridConnected && step.flowGridToLoadsKw > 0.2) {
      list.push({
        id: 'hv_to_substation',
        points: [
          [-56, 10.2, -52],
          [-56, 10.2, -37],
          [-56, 6.1, -27.4],
          [-56, 5.2, -18.8],
        ],
        color: FLOW_COLORS.gridToLoads,
        powerKw: step.flowGridToLoadsKw,
      });
      list.push({
        id: 'grid_import',
        points: [
          [-56, 5.2, -18.8],
          [-38, 3.3, -22],
          [-14, 3.8, 10],
        ],
        color: FLOW_COLORS.gridToLoads,
        powerKw: step.flowGridToLoadsKw,
      });
    }
    if (step.gridConnected && step.flowGridExportKw > 0.2) {
      list.push({
        id: 'grid_export',
        points: [
          [-31, 1.8, 22],
          [-20, 2.6, 18],
          [-38, 3.3, -22],
          [-56, 5.2, -18.8],
        ],
        color: FLOW_COLORS.gridExport,
        powerKw: step.flowGridExportKw,
      });
    }

    // 2. Solar PV -> BESS & Control AC Bus
    if (step.flowPvToBatteryKw > 0.2) {
      list.push({
        id: 'pv_to_bess',
        points: [
          [-31, 1.8, 22],
          [-25.5, 2.2, 20],
          [-20, 2.6, 18],
        ],
        color: FLOW_COLORS.pvToBess,
        powerKw: step.flowPvToBatteryKw,
      });
    }

    if (step.flowPvToLoadsKw > 0.2) {
      list.push({
        id: 'pv_to_hub',
        points: [
          [-31, 1.8, 22],
          [-20, 2.6, 18],
          [-14, 3.8, 10],
        ],
        color: FLOW_COLORS.pvToLoads,
        powerKw: step.flowPvToLoadsKw,
      });
    }

    // 3. Wind Turbine -> Control AC Bus & Wind -> BESS Charging
    if (step.flowWindToLoadsKw > 0.2) {
      list.push({
        id: 'wind_to_hub',
        points: [
          [45.1, 2.0, -41.8],
          [28, 4.4, -22],
          [-14, 3.8, 10],
        ],
        color: FLOW_COLORS.windToLoads,
        powerKw: step.flowWindToLoadsKw,
      });
    }
    if (step.flowWindToBatteryKw > 0.2) {
      list.push({
        id: 'wind_to_bess',
        points: [
          [45.1, 2.0, -41.8],
          [28, 4.4, -22],
          [-14, 3.8, 10],
          [-20, 2.6, 18],
        ],
        color: FLOW_COLORS.pvToBess,
        powerKw: step.flowWindToBatteryKw,
      });
    }

    // 4. BESS -> Control AC Bus
    if (step.flowBatteryToLoadsKw > 0.2) {
      list.push({
        id: 'bess_to_hub',
        points: [
          [-20, 2.6, 18],
          [-17, 3.2, 14],
          [-14, 3.8, 10],
        ],
        color: FLOW_COLORS.bessToLoads,
        powerKw: step.flowBatteryToLoadsKw,
      });
    }

    const totalRenewToLoads = step.flowPvToLoadsKw + step.flowWindToLoadsKw;
    const feederColor =
      totalRenewToLoads >= step.flowBatteryToLoadsKw && totalRenewToLoads >= step.flowGridToLoadsKw
        ? step.flowWindToLoadsKw > step.flowPvToLoadsKw
          ? FLOW_COLORS.windToLoads
          : FLOW_COLORS.pvToLoads
        : step.flowBatteryToLoadsKw >= step.flowGridToLoadsKw
        ? FLOW_COLORS.bessToLoads
        : FLOW_COLORS.gridToLoads;

    const totalDownstreamKw = step.totalServedKw;

    // 5. Control Bus -> Health Centre & North/South Homes & Shelter
    if (isPowered('bldg_health_centre')) {
      list.push({
        id: 'hub_to_health',
        points: [
          [-14, 3.8, 10],
          [-15, 4.0, -3],
          [-16, 4.0, -16],
        ],
        color: feederColor,
        powerKw: totalDownstreamKw * 0.22,
      });
    }
    if (isPowered('bldg_res_north')) {
      list.push({
        id: 'health_to_res_n',
        points: [
          [-16, 4.0, -16],
          [-14, 3.8, -26],
          [-14, 3.4, -37],
        ],
        color: feederColor,
        powerKw: totalDownstreamKw * 0.14,
      });
    }
    if (isPowered('bldg_res_south')) {
      list.push({
        id: 'hub_to_res_s',
        points: [
          [-14, 3.8, 10],
          [-14, 3.6, 24],
          [-14, 3.4, 38],
        ],
        color: feederColor,
        powerKw: totalDownstreamKw * 0.14,
      });
    }
    if (isPowered('bldg_emergency_shelter')) {
      list.push({
        id: 'hub_to_shelter',
        points: [
          [-14, 3.8, 10],
          [0, 4.1, -2],
          [15, 3.5, -15],
        ],
        color: feederColor,
        powerKw: totalDownstreamKw * 0.16,
      });
    }

    // 6. Pole Transformer T2 (160 kVA) -> Community, School, Market
    if (isPowered('bldg_community_centre') || isPowered('bldg_school') || (!floodActive && isPowered('bldg_marketplace'))) {
      list.push({
        id: 'hub_to_t2',
        points: [
          [-14, 3.8, 10],
          [-2, 4.0, 9],
          [9, 4.1, 8],
        ],
        color: feederColor,
        powerKw: totalDownstreamKw * 0.28,
      });
    }
    if (isPowered('bldg_community_centre')) {
      list.push({
        id: 't2_to_comm',
        points: [
          [9, 4.1, 8],
          [15, 3.4, 15],
        ],
        color: feederColor,
        powerKw: totalDownstreamKw * 0.14,
      });
    }
    if (isPowered('bldg_school')) {
      list.push({
        id: 't2_to_school',
        points: [
          [9, 4.1, 8],
          [24, 3.8, 14],
          [38, 3.4, 18],
        ],
        color: feederColor,
        powerKw: totalDownstreamKw * 0.14,
      });
    }
    if (!floodActive && isPowered('bldg_marketplace')) {
      list.push({
        id: 't2_to_market',
        points: [
          [9, 4.1, 8],
          [12, 3.8, 24],
          [16, 3.4, 34],
        ],
        color: feederColor,
        powerKw: totalDownstreamKw * 0.16,
      });
    }

    // 7. Pole Transformer T3 (100 kVA) -> Water Pump & East Residential (Disabled when flood-isolated!)
    if (!floodActive && (isPowered('bldg_water_pump') || isPowered('bldg_res_east'))) {
      list.push({
        id: 'mv_to_t3',
        points: [
          [-4, 5.4, 0],
          [26, 5.4, -10],
        ],
        color: feederColor,
        powerKw: totalDownstreamKw * 0.24,
      });
    }
    if (!floodActive && isPowered('bldg_water_pump')) {
      list.push({
        id: 't3_to_water',
        points: [
          [26, 4.1, -10],
          [36, 3.4, -24],
        ],
        color: feederColor,
        powerKw: totalDownstreamKw * 0.18,
      });
    }
    if (!floodActive && isPowered('bldg_res_east')) {
      list.push({
        id: 't3_to_res_e',
        points: [
          [26, 4.1, -10],
          [40, 3.4, -4],
        ],
        color: feederColor,
        powerKw: totalDownstreamKw * 0.14,
      });
    }

    return list;
  }, [step, floodActive]);

  return (
    <group>
      {paths.map((path) => (
        <AnimatedFlowTrack key={path.id} path={path} speedMult={speedMult} isPlaying={isPlaying} />
      ))}
    </group>
  );
};
