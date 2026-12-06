import React, { useMemo } from 'react';
import * as THREE from 'three';
import { Line } from '@react-three/drei';
import { HourlySimulationStep } from '../../types/microgrid';
import {
  getBessContainerMaterial,
  getCopperMaterial,
  getGalvanizedSteelMaterial,
  getGravelPadMaterial,
  getPorcelainInsulatorMaterial,
  getSafetySignTexture,
  getSolarPanelMaterial,
  getSpunConcretePoleMaterial,
  getStuccoMaterial,
  getTransformerNameplateTexture,
  getTransformerTankMaterial,
  getWoodPoleMaterial,
} from './proceduralMaterials';

// Shared 3-rib porcelain bushing insulator
const PorcelainBushing: React.FC<{ position: [number, number, number]; height?: number; radius?: number }> = ({
  position,
  height = 0.65,
  radius = 0.08,
}) => {
  const porcelainMat = useMemo(() => getPorcelainInsulatorMaterial(), []);
  return (
    <group position={position}>
      <mesh position={[0, height / 2, 0]} castShadow>
        <cylinderGeometry args={[radius * 0.72, radius, height, 10]} />
        <primitive object={porcelainMat} attach="material" />
      </mesh>
      {[0.25, 0.55, 0.8].map((frac, idx) => (
        <mesh key={idx} position={[0, height * frac, 0]}>
          <cylinderGeometry args={[radius * 1.35, radius * 1.35, height * 0.1, 10]} />
          <primitive object={porcelainMat} attach="material" />
        </mesh>
      ))}
    </group>
  );
};

// 1. Detailed EEU 15/11 kV Distribution Substation
export const SubstationModel: React.FC<{ gridOnline: boolean }> = ({ gridOnline }) => {
  const gravelMat = useMemo(() => getGravelPadMaterial(), []);
  const steelMat = useMemo(() => getGalvanizedSteelMaterial(), []);
  const tankMat = useMemo(() => getTransformerTankMaterial(), []);
  const stuccoMat = useMemo(() => getStuccoMaterial('#D4D8DD'), []);
  const copperMat = useMemo(() => getCopperMaterial(), []);
  const dangerTex = useMemo(() => getSafetySignTexture('DANGER 15 kV', 'EEU SUBSTATION'), []);

  return (
    <group>
      {/* Compacted Crushed-Stone Substation Yard */}
      <mesh position={[0, 0.12, 0]} receiveShadow>
        <boxGeometry args={[12.4, 0.24, 12.4]} />
        <primitive object={gravelMat} attach="material" />
      </mesh>

      {/* Perimeter Chain-Link Security Fence Posts & Top Rail */}
      {[
        [-6.0, 0, 12.0, 0.08, 0],
        [6.0, 0, 12.0, 0.08, 0],
        [0, -6.0, 12.0, 0.08, Math.PI / 2],
        [-3.6, 6.0, 4.8, 0.08, Math.PI / 2],
        [3.6, 6.0, 4.8, 0.08, Math.PI / 2],
      ].map(([fx, fz, len, thick, rotY], i) => (
        <mesh key={i} position={[fx, 1.15, fz]} rotation={[0, rotY, 0]}>
          <boxGeometry args={[thick, 2.0, len]} />
          <meshStandardMaterial color="#64748B" transparent opacity={0.42} metalness={0.6} roughness={0.4} />
        </mesh>
      ))}
      {/* Substation Safety Warning Sign */}
      <mesh position={[-3.2, 1.35, 6.08]}>
        <planeGeometry args={[1.4, 0.7]} />
        <meshBasicMaterial map={dangerTex} />
      </mesh>

      {/* Relay & Switchgear Control House */}
      <mesh position={[-3.2, 1.5, -3.2]} castShadow receiveShadow>
        <boxGeometry args={[4.2, 2.6, 3.8]} />
        <primitive object={stuccoMat} attach="material" />
      </mesh>
      <mesh position={[-3.2, 2.9, -3.2]} castShadow>
        <boxGeometry args={[4.6, 0.22, 4.2]} />
        <meshStandardMaterial color="#334155" roughness={0.55} />
      </mesh>
      {/* Steel entry door & status indicator */}
      <mesh position={[-3.2, 1.2, -1.27]}>
        <boxGeometry args={[1.0, 2.0, 0.06]} />
        <meshStandardMaterial color="#475569" metalness={0.5} roughness={0.4} />
      </mesh>
      <mesh position={[-1.8, 2.2, -1.27]}>
        <boxGeometry args={[0.25, 0.25, 0.06]} />
        <meshStandardMaterial
          color={gridOnline ? '#10B981' : '#EF4444'}
          emissive={gridOnline ? '#10B981' : '#EF4444'}
          emissiveIntensity={1.1}
        />
      </mesh>

      {/* 2 Power Transformer Bays */}
      {[-1.5, 2.5].map((txX, bayIdx) => (
        <group key={bayIdx} position={[txX, 0.24, -2.5]}>
          <mesh position={[0, 0.1, 0]} receiveShadow>
            <boxGeometry args={[2.8, 0.2, 2.4]} />
            <meshStandardMaterial color="#64748B" roughness={0.9} />
          </mesh>
          <mesh position={[0, 1.15, 0]} castShadow>
            <boxGeometry args={[1.7, 1.9, 1.4]} />
            <primitive object={tankMat} attach="material" />
          </mesh>
          {/* Radiator Fin Banks */}
          {[-1.02, 1.02].map((rx, ri) => (
            <mesh key={ri} position={[rx, 1.15, 0]} castShadow>
              <boxGeometry args={[0.28, 1.45, 1.15]} />
              <primitive object={steelMat} attach="material" />
            </mesh>
          ))}
          {/* Conservator Drum */}
          <mesh position={[0, 2.38, -0.3]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.24, 0.24, 1.35, 12]} />
            <primitive object={tankMat} attach="material" />
          </mesh>
          {/* 3 Porcelain Bushings */}
          {[-0.45, 0, 0.45].map((bx, bi) => (
            <PorcelainBushing key={bi} position={[bx, 2.1, 0.25]} height={0.58} radius={0.07} />
          ))}
        </group>
      ))}

      {/* Steel H-Frame Gantry & Tubular Aluminum Busbars */}
      {[-3.6, 3.6].map((gx, i) => (
        <mesh key={i} position={[gx, 2.95, 2.4]} castShadow>
          <boxGeometry args={[0.28, 5.4, 0.28]} />
          <primitive object={steelMat} attach="material" />
        </mesh>
      ))}
      <mesh position={[0, 5.3, 2.4]} castShadow>
        <boxGeometry args={[8.0, 0.28, 0.28]} />
        <primitive object={steelMat} attach="material" />
      </mesh>
      {/* 3-Phase Overhead Tubular Busbars on Post Insulators */}
      {[-2.2, 0, 2.2].map((bx, i) => (
        <group key={i} position={[bx, 0.24, 1.4]}>
          {/* SF6 / Vacuum Circuit Breaker Pole */}
          <mesh position={[0, 1.0, 0.8]} castShadow>
            <boxGeometry args={[0.38, 1.5, 0.38]} />
            <meshStandardMaterial color="#475569" roughness={0.5} />
          </mesh>
          <PorcelainBushing position={[0, 1.75, 0.8]} height={0.75} radius={0.08} />
          {/* Surge Arrester & CT/VT Column */}
          <mesh position={[0, 0.8, -0.6]} castShadow>
            <cylinderGeometry args={[0.08, 0.1, 1.4, 8]} />
            <primitive object={steelMat} attach="material" />
          </mesh>
          <PorcelainBushing position={[0, 1.5, -0.6]} height={0.65} radius={0.07} />
          {/* Busbar span */}
          <mesh position={[0, 2.55, 0.1]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.04, 0.04, 2.4, 8]} />
            <primitive object={steelMat} attach="material" />
          </mesh>
          {/* Gantry top insulator */}
          <PorcelainBushing position={[0, 5.2, 1.0]} height={0.75} radius={0.09} />
        </group>
      ))}

      {/* Copper Earthing Riser Bar */}
      <mesh position={[4.5, 0.7, -3.5]}>
        <boxGeometry args={[0.06, 1.1, 0.06]} />
        <primitive object={copperMat} attach="material" />
      </mesh>
    </group>
  );
};

// 2. Pad-Mounted 500 kVA Distribution Transformer (Detailed Tank, Fins, Conservator, HV/LV Bushings, Nameplate)
export const MainTransformerModel: React.FC<{ loadingPct: number; gridOnline: boolean }> = ({
  loadingPct,
  gridOnline,
}) => {
  const tankMat = useMemo(() => getTransformerTankMaterial(), []);
  const steelMat = useMemo(() => getGalvanizedSteelMaterial(), []);
  const copperMat = useMemo(() => getCopperMaterial(), []);
  const nameplateTex = useMemo(() => getTransformerNameplateTexture(500, 11, 0.4), []);
  const indicator = !gridOnline ? '#EF4444' : loadingPct > 80 ? '#F59E0B' : '#10B981';

  return (
    <group>
      {/* Concrete Mounting Plinth */}
      <mesh position={[0, 0.15, 0]} receiveShadow>
        <boxGeometry args={[5.4, 0.3, 5.4]} />
        <meshStandardMaterial color="#64748B" roughness={0.92} />
      </mesh>
      {/* Main Oil-Immersed Steel Tank */}
      <mesh position={[0, 1.45, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.5, 2.2, 2.0]} />
        <primitive object={tankMat} attach="material" />
      </mesh>
      {/* Individual Cooling Radiator Fin Banks (Left & Right) */}
      {[-1.52, 1.52].map((fx, sideIdx) => (
        <group key={sideIdx} position={[fx, 1.4, 0]}>
          {[-0.7, -0.35, 0, 0.35, 0.7].map((fz, finIdx) => (
            <mesh key={finIdx} position={[0, 0, fz]} castShadow>
              <boxGeometry args={[0.48, 1.75, 0.08]} />
              <primitive object={steelMat} attach="material" />
            </mesh>
          ))}
        </group>
      ))}
      {/* Cylindrical Oil Conservator + Buchholz Pipe + Breather */}
      <mesh position={[0, 2.95, -0.45]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.32, 0.32, 1.85, 14]} />
        <primitive object={tankMat} attach="material" />
      </mesh>
      <mesh position={[0.6, 2.6, -0.45]}>
        <cylinderGeometry args={[0.07, 0.07, 0.4, 8]} />
        <primitive object={steelMat} attach="material" />
      </mesh>
      {/* Silica-gel breather */}
      <mesh position={[0.98, 2.75, -0.45]}>
        <cylinderGeometry args={[0.08, 0.08, 0.26, 10]} />
        <meshStandardMaterial color="#38BDF8" transparent opacity={0.75} roughness={0.2} />
      </mesh>
      {/* 3x HV 11 kV Porcelain Bushings */}
      {[-0.7, 0, 0.7].map((bx, i) => (
        <PorcelainBushing key={`hv_${i}`} position={[bx, 2.55, 0.45]} height={0.72} radius={0.09} />
      ))}
      {/* 4x LV 0.4 kV Side Terminal Bushings & Copper Drop Bus */}
      {[-0.54, -0.18, 0.18, 0.54].map((lx, i) => (
        <group key={`lv_${i}`} position={[lx, 2.25, -1.08]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.06, 0.08, 0.32, 8]} />
            <meshStandardMaterial color="#5C3326" roughness={0.25} />
          </mesh>
          <mesh position={[0, -0.4, -0.18]}>
            <cylinderGeometry args={[0.03, 0.03, 0.8, 6]} />
            <primitive object={copperMat} attach="material" />
          </mesh>
        </group>
      ))}
      {/* Industrial Nameplate */}
      <mesh position={[0, 1.55, 1.02]}>
        <planeGeometry args={[1.2, 0.6]} />
        <meshBasicMaterial map={nameplateTex} />
      </mesh>
      {/* Grounding Strap & Rod */}
      <mesh position={[-1.3, 0.6, 0.85]}>
        <boxGeometry args={[0.06, 1.0, 0.06]} />
        <primitive object={copperMat} attach="material" />
      </mesh>
      {/* Operating Status Lamp */}
      <mesh position={[0, 3.45, -0.45]}>
        <sphereGeometry args={[0.16, 10, 10]} />
        <meshStandardMaterial color={indicator} emissive={indicator} emissiveIntensity={0.85} />
      </mesh>
    </group>
  );
};

// 3. H-Frame Pole-Mounted Distribution Transformer (160 kVA / 100 kVA)
export const PoleTransformerModel: React.FC<{
  ratedKva: number;
  loadingPct: number;
  isFloodIsolated: boolean;
}> = ({ ratedKva, loadingPct, isFloodIsolated }) => {
  const poleMat = useMemo(() => getSpunConcretePoleMaterial(), []);
  const steelMat = useMemo(() => getGalvanizedSteelMaterial(), []);
  const tankMat = useMemo(() => getTransformerTankMaterial(), []);
  const copperMat = useMemo(() => getCopperMaterial(), []);
  const nameplateTex = useMemo(() => getTransformerNameplateTexture(ratedKva, 11, 0.4), [ratedKva]);
  const statusColor = isFloodIsolated ? '#EF4444' : loadingPct > 80 ? '#F59E0B' : '#10B981';

  return (
    <group>
      {/* Twin Spun-Concrete H-Frame Poles */}
      {[-0.9, 0.9].map((px, i) => (
        <mesh key={i} position={[px, 3.1, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.12, 0.17, 6.2, 10]} />
          <primitive object={poleMat} attach="material" />
        </mesh>
      ))}
      {/* Galvanized Steel Mounting Cradle & Platform */}
      <mesh position={[0, 3.25, 0]} castShadow>
        <boxGeometry args={[2.3, 0.14, 0.9]} />
        <primitive object={steelMat} attach="material" />
      </mesh>
      {/* Upper HV Crossarm */}
      <mesh position={[0, 5.4, 0]} castShadow>
        <boxGeometry args={[2.6, 0.14, 0.14]} />
        <primitive object={steelMat} attach="material" />
      </mesh>
      {/* 3 HV Pin Insulators & Expulsion Fuse Cutouts */}
      {[-0.85, 0, 0.85].map((bx, i) => (
        <group key={i} position={[bx, 5.47, 0]}>
          <PorcelainBushing position={[0, 0, 0]} height={0.34} radius={0.055} />
          <mesh position={[0, -0.3, 0.25]} rotation={[0.35, 0, 0]}>
            <cylinderGeometry args={[0.03, 0.03, 0.45, 6]} />
            <meshStandardMaterial color="#CBD5E1" roughness={0.3} />
          </mesh>
        </group>
      ))}
      {/* Pole-Mounted Transformer Tank + Fins */}
      <mesh position={[0, 3.95, 0.08]} castShadow>
        <boxGeometry args={[1.15, 1.25, 0.95]} />
        <primitive object={tankMat} attach="material" />
      </mesh>
      {[-0.64, 0.64].map((fx, i) => (
        <mesh key={i} position={[fx, 3.95, 0.08]} castShadow>
          <boxGeometry args={[0.16, 0.95, 0.72]} />
          <primitive object={steelMat} attach="material" />
        </mesh>
      ))}
      {/* HV Bushings on Pole Tank */}
      {[-0.32, 0, 0.32].map((bx, i) => (
        <PorcelainBushing key={i} position={[bx, 4.58, 0.15]} height={0.42} radius={0.055} />
      ))}
      {/* LV Side Terminations & Weatherhead Drop */}
      {[-0.28, 0, 0.28].map((lx, i) => (
        <mesh key={i} position={[lx, 4.15, -0.45]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.04, 0.05, 0.22, 8]} />
          <meshStandardMaterial color="#5C3326" roughness={0.25} />
        </mesh>
      ))}
      {/* Earthing Down-Conductor along Pole */}
      <mesh position={[0.98, 2.1, 0.1]}>
        <cylinderGeometry args={[0.018, 0.018, 4.2, 6]} />
        <primitive object={copperMat} attach="material" />
      </mesh>
      {/* Nameplate & Status Beacon */}
      <mesh position={[0, 3.95, 0.57]}>
        <planeGeometry args={[0.85, 0.42]} />
        <meshBasicMaterial map={nameplateTex} />
      </mesh>
      <mesh position={[0, 4.75, 0.45]}>
        <sphereGeometry args={[0.11, 8, 8]} />
        <meshStandardMaterial color={statusColor} emissive={statusColor} emissiveIntensity={0.85} />
      </mesh>
    </group>
  );
};

// 4. Solar PV Array Park (12 Tilted Monocrystalline Tables + DC Combiner Boxes + Central String Inverters + AC Board)
export const SolarPvParkModel: React.FC<{ step: HourlySimulationStep }> = ({ step }) => {
  const pvActive = step.pvGenerationKw > 1;
  const pvMat = useMemo(() => getSolarPanelMaterial(pvActive), [pvActive]);
  const gravelMat = useMemo(() => getGravelPadMaterial(), []);
  const steelMat = useMemo(() => getGalvanizedSteelMaterial(), []);

  return (
    <group>
      <mesh position={[0, 0.08, 0]} receiveShadow>
        <boxGeometry args={[25.6, 0.16, 17.6]} />
        <primitive object={gravelMat} attach="material" />
      </mesh>

      {[-5.5, 0, 5.5].map((rz, ri) =>
        [-8.5, -2.8, 2.8, 8.5].map((rx, ci) => (
          <group key={`${ri}_${ci}`} position={[rx, 0.16, rz]}>
            {[-1.5, 1.5].map((px, pi) => (
              <mesh key={pi} position={[px, 0.65, 0]} castShadow>
                <cylinderGeometry args={[0.075, 0.075, 1.3, 8]} />
                <primitive object={steelMat} attach="material" />
              </mesh>
            ))}
            {/* Horizontal torque tube */}
            <mesh position={[0, 1.25, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.06, 0.06, 3.8, 8]} />
              <primitive object={steelMat} attach="material" />
            </mesh>
            {/* Tilted Aluminum Frame + Monocrystalline Silicon Module Grid */}
            <group position={[0, 1.35, 0]} rotation={[0.21, 0, 0]}>
              <mesh castShadow receiveShadow>
                <boxGeometry args={[4.8, 0.08, 3.2]} />
                <primitive object={steelMat} attach="material" />
              </mesh>
              <mesh position={[0, 0.055, 0]}>
                <boxGeometry args={[4.6, 0.03, 3.0]} />
                <primitive object={pvMat} attach="material" />
              </mesh>
            </group>
            {/* DC Combiner Box on East Pier of each row */}
            {ci === 3 && (
              <mesh position={[2.0, 0.95, 0.3]} castShadow>
                <boxGeometry args={[0.38, 0.48, 0.25]} />
                <meshStandardMaterial color="#E2E8F0" roughness={0.4} metalness={0.3} />
              </mesh>
            )}
          </group>
        ))
      )}

      {/* String Inverter Skids & AC Distribution Switchboard */}
      {[-4.5, 4.5].map((iz, i) => (
        <group key={i} position={[11.2, 1.0, iz]}>
          <mesh castShadow>
            <boxGeometry args={[1.6, 1.7, 2.2]} />
            <meshStandardMaterial color="#E2E8F0" roughness={0.42} metalness={0.35} />
          </mesh>
          {/* DC isolator rotary switch */}
          <mesh position={[-0.82, 0.1, 0]}>
            <boxGeometry args={[0.08, 0.3, 0.3]} />
            <meshStandardMaterial color="#DC2626" roughness={0.4} />
          </mesh>
        </group>
      ))}
    </group>
  );
};

// 5. Realistic Containerized LiFePO4 BESS (ISO Container + Inspection Bay with Visible Racks + PCS + HVAC + Fire Suppression)
export const BessFacilityModel: React.FC<{ step: HourlySimulationStep }> = ({ step }) => {
  const containerMat = useMemo(() => getBessContainerMaterial(), []);
  const steelMat = useMemo(() => getGalvanizedSteelMaterial(), []);
  const copperMat = useMemo(() => getCopperMaterial(), []);
  const socRatio = Math.max(0.05, Math.min(1, step.batterySocPct / 100));
  const isCharging = step.batteryPowerKw > 0.5;
  const isDischarging = step.batteryPowerKw < -0.5;
  const meterColor = isCharging ? '#10B981' : isDischarging ? '#06B6D4' : '#64748B';

  return (
    <group>
      {/* Concrete Pad */}
      <mesh position={[0, 0.15, 0]} receiveShadow>
        <boxGeometry args={[10.6, 0.3, 4.8]} />
        <meshStandardMaterial color="#64748B" roughness={0.92} />
      </mesh>
      {/* Main 20ft ISO Container Left & Right Shells leaving center cutaway inspection window */}
      <mesh position={[-2.9, 1.75, 0]} castShadow receiveShadow>
        <boxGeometry args={[3.4, 2.9, 3.4]} />
        <primitive object={containerMat} attach="material" />
      </mesh>
      <mesh position={[1.1, 1.75, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.2, 2.9, 3.4]} />
        <primitive object={containerMat} attach="material" />
      </mesh>
      {/* Roof & Rear Frame around Inspection Bay */}
      <mesh position={[-0.6, 3.05, 0]} castShadow>
        <boxGeometry args={[2.4, 0.3, 3.4]} />
        <primitive object={containerMat} attach="material" />
      </mesh>
      <mesh position={[-0.6, 1.75, -1.55]} castShadow>
        <boxGeometry args={[2.4, 2.9, 0.3]} />
        <primitive object={containerMat} attach="material" />
      </mesh>
      {/* Internal LiFePO4 Battery Racks & Modules Visible Inside Cutaway Bay */}
      {[-1.1, -0.55, 0.0].map((rx, idx) => (
        <group key={idx} position={[rx, 1.55, 0.1]}>
          <mesh castShadow>
            <boxGeometry args={[0.42, 2.2, 1.4]} />
            <meshStandardMaterial color="#1E293B" roughness={0.45} metalness={0.5} />
          </mesh>
          {/* Stacked LiFePO4 Cell Modules */}
          {[-0.7, -0.35, 0, 0.35, 0.7].map((my, mi) => (
            <mesh key={mi} position={[0, my, 0.72]}>
              <boxGeometry args={[0.36, 0.22, 0.04]} />
              <meshStandardMaterial color="#334155" roughness={0.3} />
            </mesh>
          ))}
        </group>
      ))}
      {/* Fire Suppression Cylinder inside Container */}
      <mesh position={[0.42, 1.0, 0.9]}>
        <cylinderGeometry args={[0.14, 0.14, 1.4, 10]} />
        <meshStandardMaterial color="#DC2626" roughness={0.35} />
      </mesh>
      {/* Protective Glazed Inspection Window */}
      <mesh position={[-0.6, 1.65, 1.66]}>
        <planeGeometry args={[2.1, 2.2]} />
        <meshStandardMaterial color="#93C5FD" transparent opacity={0.18} roughness={0.1} metalness={0.4} />
      </mesh>

      {/* Rooftop HVAC Chiller Units */}
      {[-2.8, 0.8].map((hx, idx) => (
        <mesh key={idx} position={[hx, 3.48, 0]} castShadow>
          <boxGeometry args={[1.6, 0.55, 1.8]} />
          <primitive object={steelMat} attach="material" />
        </mesh>
      ))}

      {/* Bidirectional PCS Inverter & AC Switchgear Cabinet */}
      <mesh position={[3.6, 1.55, 0]} castShadow>
        <boxGeometry args={[1.8, 2.5, 2.8]} />
        <meshStandardMaterial color="#475569" roughness={0.48} metalness={0.5} />
      </mesh>
      {/* Technical SoC Bar on PCS Front Panel */}
      <mesh position={[3.6, 1.75, 1.42]}>
        <boxGeometry args={[1.3, 0.32, 0.04]} />
        <meshStandardMaterial color="#0F172A" roughness={0.3} />
      </mesh>
      <mesh position={[3.6 - (1.2 * (1 - socRatio)) / 2, 1.75, 1.45]}>
        <boxGeometry args={[1.2 * socRatio, 0.18, 0.04]} />
        <meshStandardMaterial color={meterColor} emissive={meterColor} emissiveIntensity={0.9} />
      </mesh>
      {/* Container Grounding Strap */}
      <mesh position={[4.55, 0.65, 1.2]}>
        <boxGeometry args={[0.06, 1.0, 0.06]} />
        <primitive object={copperMat} attach="material" />
      </mesh>
    </group>
  );
};

// 6. Microgrid Control, Protection & AC Bus Hub
export const ControlCentreModel: React.FC<{ isPowered: boolean; gridOnline: boolean }> = ({
  isPowered,
  gridOnline,
}) => {
  const stuccoMat = useMemo(() => getStuccoMaterial('#CBD5E1'), []);
  const steelMat = useMemo(() => getGalvanizedSteelMaterial(), []);

  return (
    <group>
      <mesh position={[0, 0.15, 0]} receiveShadow>
        <boxGeometry args={[7.2, 0.3, 6.2]} />
        <meshStandardMaterial color="#64748B" roughness={0.92} />
      </mesh>
      <mesh position={[0, 1.85, 0]} castShadow receiveShadow>
        <boxGeometry args={[6.2, 3.1, 5.2]} />
        <primitive object={stuccoMat} attach="material" />
      </mesh>
      <mesh position={[0, 3.55, 0]} castShadow>
        <boxGeometry args={[6.6, 0.3, 5.6]} />
        <meshStandardMaterial color="#334155" roughness={0.5} metalness={0.4} />
      </mesh>
      {/* Exterior Switchgear, Protection Relay & Smart Metering Cabinet Bank */}
      {[-1.8, 0, 1.8].map((cx, i) => (
        <mesh key={i} position={[cx, 1.5, 2.66]} castShadow>
          <boxGeometry args={[1.2, 2.1, 0.25]} />
          <meshStandardMaterial color="#475569" metalness={0.45} roughness={0.45} />
        </mesh>
      ))}
      {/* ATS Islanding / Grid-Synchronization Breaker Indicator */}
      <mesh position={[0, 2.25, 2.8]}>
        <boxGeometry args={[0.7, 0.22, 0.05]} />
        <meshStandardMaterial
          color={gridOnline ? '#10B981' : isPowered ? '#F59E0B' : '#EF4444'}
          emissive={gridOnline ? '#10B981' : isPowered ? '#F59E0B' : '#EF4444'}
          emissiveIntensity={0.8}
        />
      </mesh>
      {/* SCADA Comms Mast & Dish */}
      <mesh position={[2.0, 4.6, -1.2]}>
        <cylinderGeometry args={[0.09, 0.13, 2.2, 8]} />
        <primitive object={steelMat} attach="material" />
      </mesh>
      <mesh position={[2.0, 5.5, -1.0]} rotation={[0.5, 0, 0]}>
        <cylinderGeometry args={[0.52, 0.14, 0.22, 16]} />
        <meshStandardMaterial color="#E2E8F0" metalness={0.45} roughness={0.3} />
      </mesh>
    </group>
  );
};

// 7. Overhead MV (11 kV) & LV (0.4 kV) Utility Poles & Sagged Conductor Network
export interface FeederSpanSpec {
  id: string;
  start: [number, number, number];
  end: [number, number, number];
  voltageClass: 'MV' | 'LV';
  fromAssetId: string;
  toAssetId: string;
}

export const OVERHEAD_FEEDER_SPANS: FeederSpanSpec[] = [
  // 11 kV Medium-Voltage Feeder Spans (Substation -> Transformers)
  { id: 'mv_sub_t1', start: [-56, 5.2, -20], end: [-38, 3.3, -22], voltageClass: 'MV', fromAssetId: 'substation_eeu', toAssetId: 'tx_main_11_04' },
  { id: 'mv_sub_p1', start: [-56, 5.2, -20], end: [-30, 5.4, -20], voltageClass: 'MV', fromAssetId: 'substation_eeu', toAssetId: 'tx_pole_b2_community' },
  { id: 'mv_p1_p2', start: [-30, 5.4, -20], end: [-4, 5.4, 0], voltageClass: 'MV', fromAssetId: 'substation_eeu', toAssetId: 'tx_pole_b2_community' },
  { id: 'mv_p2_t2', start: [-4, 5.4, 0], end: [9, 5.4, 8], voltageClass: 'MV', fromAssetId: 'substation_eeu', toAssetId: 'tx_pole_b2_community' },
  { id: 'mv_p2_t3', start: [-4, 5.4, 0], end: [26, 5.4, -10], voltageClass: 'MV', fromAssetId: 'substation_eeu', toAssetId: 'tx_pole_b3_east' },

  // 0.4 kV Low-Voltage Distribution Spans (Matching simulation topology)
  { id: 'lv_t1_ctrl', start: [-38, 2.3, -23], end: [-14, 3.8, 10], voltageClass: 'LV', fromAssetId: 'tx_main_11_04', toAssetId: 'control_centre' },
  { id: 'lv_pv_bess', start: [-31, 1.8, 22], end: [-20, 2.6, 18], voltageClass: 'LV', fromAssetId: 'solar_pv_park', toAssetId: 'bess_container' },
  { id: 'lv_bess_ctrl', start: [-20, 2.6, 18], end: [-14, 3.8, 10], voltageClass: 'LV', fromAssetId: 'bess_container', toAssetId: 'control_centre' },
  { id: 'lv_ctrl_health', start: [-14, 3.8, 10], end: [-16, 4.0, -16], voltageClass: 'LV', fromAssetId: 'control_centre', toAssetId: 'bldg_health_centre' },
  { id: 'lv_health_resN', start: [-16, 4.0, -16], end: [-14, 3.4, -37], voltageClass: 'LV', fromAssetId: 'bldg_health_centre', toAssetId: 'bldg_res_north' },
  { id: 'lv_ctrl_resS', start: [-14, 3.8, 10], end: [-14, 3.4, 38], voltageClass: 'LV', fromAssetId: 'control_centre', toAssetId: 'bldg_res_south' },
  { id: 'lv_ctrl_shelt', start: [-14, 3.8, 10], end: [15, 3.5, -15], voltageClass: 'LV', fromAssetId: 'control_centre', toAssetId: 'bldg_emergency_shelter' },
  { id: 'lv_ctrl_t2', start: [-14, 3.8, 10], end: [9, 4.1, 8], voltageClass: 'LV', fromAssetId: 'control_centre', toAssetId: 'tx_pole_b2_community' },
  { id: 'lv_t2_comm', start: [9, 4.1, 8], end: [15, 3.4, 15], voltageClass: 'LV', fromAssetId: 'tx_pole_b2_community', toAssetId: 'bldg_community_centre' },
  { id: 'lv_t2_school', start: [9, 4.1, 8], end: [38, 3.4, 18], voltageClass: 'LV', fromAssetId: 'tx_pole_b2_community', toAssetId: 'bldg_school' },
  { id: 'lv_t2_mkt', start: [9, 4.1, 8], end: [16, 3.4, 34], voltageClass: 'LV', fromAssetId: 'tx_pole_b2_community', toAssetId: 'bldg_marketplace' },
  { id: 'lv_t3_water', start: [26, 4.1, -10], end: [36, 3.4, -24], voltageClass: 'LV', fromAssetId: 'tx_pole_b3_east', toAssetId: 'bldg_water_pump' },
  { id: 'lv_t3_resE', start: [26, 4.1, -10], end: [40, 3.4, -4], voltageClass: 'LV', fromAssetId: 'tx_pole_b3_east', toAssetId: 'bldg_res_east' },
];

export const OverheadDistributionNetwork: React.FC<{
  selectedAssetId: string;
  upstreamIds: Set<string>;
  downstreamIds: Set<string>;
  visible: boolean;
}> = ({ selectedAssetId, upstreamIds, downstreamIds, visible }) => {
  const concretePoleMat = useMemo(() => getSpunConcretePoleMaterial(), []);
  const woodPoleMat = useMemo(() => getWoodPoleMaterial(), []);
  const steelMat = useMemo(() => getGalvanizedSteelMaterial(), []);
  const porcelainMat = useMemo(() => getPorcelainInsulatorMaterial(), []);

  // Concrete MV poles vs treated-wood LV poles
  const mvPoles: { x: number; z: number; stay?: boolean }[] = [
    { x: -48, z: -20 },
    { x: -30, z: -20, stay: true },
    { x: -16, z: -8 },
    { x: -4, z: 0, stay: true },
    { x: 18, z: -4 },
  ];
  const lvPoles: [number, number][] = [
    [-25, 14],
    [-14, 24],
    [-14, -26],
    [24, 14],
    [12, 24],
    [32, -16],
  ];

  if (!visible) return null;

  return (
    <group>
      {/* Spun-Concrete MV 11 kV Poles with Steel Crossarms, Pin Insulators & Stay Wires */}
      {mvPoles.map((p, idx) => (
        <group key={`mv_${idx}`} position={[p.x, 0, p.z]}>
          <mesh position={[0, 3.0, 0]} castShadow>
            <cylinderGeometry args={[0.1, 0.15, 6.0, 8]} />
            <primitive object={concretePoleMat} attach="material" />
          </mesh>
          <mesh position={[0, 5.5, 0]} castShadow>
            <boxGeometry args={[1.9, 0.12, 0.12]} />
            <primitive object={steelMat} attach="material" />
          </mesh>
          {[-0.75, 0, 0.75].map((ix, i) => (
            <mesh key={i} position={[ix, 5.65, 0]}>
              <cylinderGeometry args={[0.045, 0.06, 0.24, 8]} />
              <primitive object={porcelainMat} attach="material" />
            </mesh>
          ))}
          {/* Pole-mounted cutout bracket */}
          {p.stay && (
            <mesh position={[1.1, 2.6, 0]} rotation={[0, 0, 0.36]}>
              <cylinderGeometry args={[0.015, 0.015, 5.2, 6]} />
              <primitive object={steelMat} attach="material" />
            </mesh>
          )}
        </group>
      ))}

      {/* Wood LV 0.4 kV Poles with Vertical Spool Racks */}
      {lvPoles.map(([lx, lz], idx) => (
        <group key={`lv_${idx}`} position={[lx, 0, lz]}>
          <mesh position={[0, 2.35, 0]} castShadow>
            <cylinderGeometry args={[0.08, 0.11, 4.7, 7]} />
            <primitive object={woodPoleMat} attach="material" />
          </mesh>
          <mesh position={[0, 4.2, 0.1]}>
            <boxGeometry args={[0.12, 0.65, 0.14]} />
            <primitive object={steelMat} attach="material" />
          </mesh>
        </group>
      ))}

      {/* Sagged 11 kV MV & 0.4 kV LV Overhead Conductor Spans with Upstream/Downstream Highlighting */}
      {OVERHEAD_FEEDER_SPANS.map((span) => {
        const touchesSelected =
          span.fromAssetId === selectedAssetId ||
          span.toAssetId === selectedAssetId ||
          ((upstreamIds.has(span.fromAssetId) || span.fromAssetId === selectedAssetId) &&
            (upstreamIds.has(span.toAssetId) || span.toAssetId === selectedAssetId)) ||
          ((downstreamIds.has(span.fromAssetId) || span.fromAssetId === selectedAssetId) &&
            (downstreamIds.has(span.toAssetId) || span.toAssetId === selectedAssetId));

        const mid: [number, number, number] = [
          (span.start[0] + span.end[0]) / 2,
          Math.min(span.start[1], span.end[1]) - (span.voltageClass === 'MV' ? 0.45 : 0.3),
          (span.start[2] + span.end[2]) / 2,
        ];

        const baseColor = span.voltageClass === 'MV' ? '#38BDF8' : '#94A3B8';
        const lineColor = touchesSelected ? '#22D3EE' : baseColor;
        const lineWidth = touchesSelected ? 3.0 : span.voltageClass === 'MV' ? 1.8 : 1.15;

        return (
          <Line
            key={span.id}
            points={[span.start, mid, span.end]}
            color={lineColor}
            lineWidth={lineWidth}
            transparent={!touchesSelected}
            opacity={touchesSelected ? 0.95 : 0.72}
          />
        );
      })}
    </group>
  );
};
