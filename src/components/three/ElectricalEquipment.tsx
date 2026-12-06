import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Line } from '@react-three/drei';
import { HourlySimulationStep, SensorKind } from '../../types/microgrid';
import {
  drawScadaWallCanvas,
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
  getWindTowerMaterial,
  getWoodPoleMaterial,
} from './proceduralMaterials';

// Shared 3-rib porcelain bushing insulator
const PorcelainBushing: React.FC<{
  position: [number, number, number];
  height?: number;
  radius?: number;
  rotation?: [number, number, number];
}> = ({ position, height = 0.65, radius = 0.08, rotation = [0, 0, 0] }) => {
  const porcelainMat = useMemo(() => getPorcelainInsulatorMaterial(), []);
  return (
    <group position={position} rotation={rotation}>
      <mesh position={[0, height / 2, 0]} castShadow>
        <cylinderGeometry args={[radius * 0.72, radius, height, 10]} />
        <primitive object={porcelainMat} attach="material" />
      </mesh>
      {[0.25, 0.55, 0.8].map((frac, idx) => (
        <mesh key={idx} position={[0, height * frac, 0]}>
          <cylinderGeometry args={[radius * 1.38, radius * 1.38, height * 0.1, 10]} />
          <primitive object={porcelainMat} attach="material" />
        </mesh>
      ))}
    </group>
  );
};

// 1. 132/66 kV Regional HV Transmission Lattice Towers & Catenary Corridor (hv_corridor_132 at [-56, 0, -52])
export const HvTransmissionCorridorModel: React.FC<{ gridOnline: boolean }> = ({ gridOnline }) => {
  const steelMat = useMemo(() => getGalvanizedSteelMaterial(), []);
  const porcelainMat = useMemo(() => getPorcelainInsulatorMaterial(), []);
  const gravelMat = useMemo(() => getGravelPadMaterial(), []);
  const signTex = useMemo(() => getSafetySignTexture('132/66 kV HV', 'CORRIDOR LINE'), []);

  // Two lattice towers in corridor leading south into EEU Substation at z = -22 (local z = +30)
  const towerOffsetsZ = [0, 15];
  const crossarmHeights = [11.2, 13.8];

  const renderTower = (tz: number, idx: number) => (
    <group key={idx} position={[0, 0, tz]}>
      {/* Gravel Maintenance Footing */}
      <mesh position={[0, 0.06, 0]} receiveShadow>
        <boxGeometry args={[5.4, 0.12, 5.4]} />
        <primitive object={gravelMat} attach="material" />
      </mesh>
      {/* 4 Concrete Pier Footings */}
      {[
        [-1.6, -1.6],
        [1.6, -1.6],
        [-1.6, 1.6],
        [1.6, 1.6],
      ].map(([fx, fz], fi) => (
        <mesh key={fi} position={[fx, 0.28, fz]} castShadow receiveShadow>
          <boxGeometry args={[0.62, 0.56, 0.62]} />
          <meshStandardMaterial color="#71717A" roughness={0.92} />
        </mesh>
      ))}

      {/* 4 Tapered Lattice Legs */}
      {[
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1],
      ].map(([sx, sz], li) => (
        <mesh
          key={li}
          position={[sx * 1.05, 7.6, sz * 1.05]}
          rotation={[sz * -0.072, 0, sx * 0.072]}
          castShadow
        >
          <boxGeometry args={[0.14, 15.0, 0.14]} />
          <primitive object={steelMat} attach="material" />
        </mesh>
      ))}

      {/* Horizontal Lattice Girts & Diagonal X-Bracing */}
      {[2.6, 5.4, 8.2, 11.0, 13.8].map((hy, ti) => {
        const w = 3.0 - ti * 0.42;
        return (
          <group key={ti} position={[0, hy, 0]}>
            <mesh position={[0, 0, w / 2]}>
              <boxGeometry args={[w, 0.1, 0.1]} />
              <primitive object={steelMat} attach="material" />
            </mesh>
            <mesh position={[0, 0, -w / 2]}>
              <boxGeometry args={[w, 0.1, 0.1]} />
              <primitive object={steelMat} attach="material" />
            </mesh>
            <mesh position={[w / 2, 0, 0]}>
              <boxGeometry args={[0.1, 0.1, w]} />
              <primitive object={steelMat} attach="material" />
            </mesh>
            <mesh position={[-w / 2, 0, 0]}>
              <boxGeometry args={[0.1, 0.1, w]} />
              <primitive object={steelMat} attach="material" />
            </mesh>
            {ti < 4 && (
              <>
                <mesh position={[0, 1.35, w / 2]} rotation={[0, 0, 0.68]}>
                  <boxGeometry args={[0.07, 3.1, 0.07]} />
                  <primitive object={steelMat} attach="material" />
                </mesh>
                <mesh position={[0, 1.35, -w / 2]} rotation={[0, 0, -0.68]}>
                  <boxGeometry args={[0.07, 3.1, 0.07]} />
                  <primitive object={steelMat} attach="material" />
                </mesh>
              </>
            )}
          </group>
        );
      })}

      {/* Earth-Shield Peak Spire */}
      {[
        [-0.45, 0],
        [0.45, 0],
      ].map(([px, pz], pi) => (
        <mesh key={pi} position={[px, 15.2, pz]} rotation={[0, 0, px > 0 ? 0.2 : -0.2]} castShadow>
          <boxGeometry args={[0.09, 2.2, 0.09]} />
          <primitive object={steelMat} attach="material" />
        </mesh>
      ))}

      {/* Dual Crossarm Tiers with Suspension Insulator Strings */}
      {crossarmHeights.map((cy, ci) => {
        const spanW = ci === 0 ? 6.8 : 5.4;
        return (
          <group key={ci} position={[0, cy, 0]}>
            <mesh castShadow>
              <boxGeometry args={[spanW, 0.18, 0.22]} />
              <primitive object={steelMat} attach="material" />
            </mesh>
            {[-spanW * 0.44, spanW * 0.44].map((ix, ii) => (
              <mesh key={ii} position={[ix, -0.58, 0]} castShadow>
                <cylinderGeometry args={[0.07, 0.09, 1.05, 8]} />
                <primitive object={porcelainMat} attach="material" />
              </mesh>
            ))}
          </group>
        );
      })}

      {/* Safety Sign on Tower 1 */}
      {idx === 0 && (
        <mesh position={[0, 2.2, 1.56]}>
          <planeGeometry args={[1.4, 0.7]} />
          <meshBasicMaterial map={signTex} />
        </mesh>
      )}
    </group>
  );

  const conductorColor = gridOnline ? '#60A5FA' : '#64748B';

  return (
    <group>
      {towerOffsetsZ.map((tz, i) => renderTower(tz, i))}

      {/* 3-Phase Overhead Bundled Conductors (North incoming -> Tower 1 -> Tower 2 -> EEU Substation North Gantry) */}
      {[
        [-3.0, 10.1],
        [3.0, 10.1],
        [-2.4, 12.7],
        [2.4, 12.7],
      ].map(([cx, cy], idx) => (
        <React.Fragment key={idx}>
          <Line
            points={[
              [cx, cy, -12],
              [cx, cy - 0.55, -6],
              [cx, cy, 0],
            ]}
            color={conductorColor}
            lineWidth={1.6}
          />
          <Line
            points={[
              [cx, cy, 0],
              [cx, cy - 0.55, 7.5],
              [cx, cy, 15],
            ]}
            color={conductorColor}
            lineWidth={1.6}
          />
        </React.Fragment>
      ))}
      {/* Drop-down 3-phase span from Tower 2 into Substation Incoming Gantry (world z = -27.4 => local z = 24.6) */}
      {[
        [-2.6, 10.1, -2.4, 6.1],
        [0, 12.7, 0, 6.1],
        [2.6, 10.1, 2.4, 6.1],
      ].map(([x1, y1, x2, y2], i) => (
        <Line
          key={`drop_${i}`}
          points={[
            [x1, y1, 15],
            [(x1 + x2) / 2, (y1 + y2) / 2 - 0.85, 19.8],
            [x2, y2, 24.6],
          ]}
          color={conductorColor}
          lineWidth={2.0}
        />
      ))}
      {/* Overhead Earth Shield Wire */}
      <Line
        points={[
          [0, 16.2, -12],
          [0, 16.2, 0],
          [0, 16.2, 15],
          [0, 6.6, 24.6],
        ]}
        color="#94A3B8"
        lineWidth={1.1}
      />
    </group>
  );
};

// 2. Detailed EEU 15/11 kV Distribution Substation (substation_eeu at [-56, 0, -22])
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
        <boxGeometry args={[13.6, 0.24, 13.6]} />
        <primitive object={gravelMat} attach="material" />
      </mesh>

      {/* Perimeter Security Fence Panels & Corner Posts */}
      {[
        [-6.6, 0, 13.2, 0.08, 0],
        [6.6, 0, 13.2, 0.08, 0],
        [0, -6.6, 13.2, 0.08, Math.PI / 2],
        [-4.0, 6.6, 5.2, 0.08, Math.PI / 2],
        [4.0, 6.6, 5.2, 0.08, Math.PI / 2],
      ].map(([fx, fz, len, thick, rotY], i) => (
        <mesh key={i} position={[fx, 1.18, fz]} rotation={[0, rotY, 0]}>
          <boxGeometry args={[thick, 2.1, len]} />
          <meshStandardMaterial color="#64748B" transparent opacity={0.42} metalness={0.65} roughness={0.4} />
        </mesh>
      ))}
      {[
        [-6.6, -6.6],
        [6.6, -6.6],
        [-6.6, 6.6],
        [6.6, 6.6],
        [-1.4, 6.6],
        [1.4, 6.6],
      ].map(([px, pz], i) => (
        <mesh key={i} position={[px, 1.25, pz]} castShadow>
          <cylinderGeometry args={[0.07, 0.07, 2.3, 8]} />
          <primitive object={steelMat} attach="material" />
        </mesh>
      ))}

      {/* Substation Safety Warning Sign */}
      <mesh position={[-3.4, 1.4, 6.68]}>
        <planeGeometry args={[1.5, 0.75]} />
        <meshBasicMaterial map={dangerTex} />
      </mesh>

      {/* Incoming North HV Dead-End Gantry (Receives 132/66 kV Corridor Conductors at local z = -5.4) */}
      {[-3.6, 3.6].map((gx, i) => (
        <mesh key={`ng_${i}`} position={[gx, 3.3, -5.4]} castShadow>
          <boxGeometry args={[0.26, 6.2, 0.26]} />
          <primitive object={steelMat} attach="material" />
        </mesh>
      ))}
      <mesh position={[0, 6.1, -5.4]} castShadow>
        <boxGeometry args={[7.8, 0.28, 0.28]} />
        <primitive object={steelMat} attach="material" />
      </mesh>
      {[-2.4, 0, 2.4].map((ix, i) => (
        <PorcelainBushing key={`ni_${i}`} position={[ix, 5.4, -5.4]} height={0.75} radius={0.09} />
      ))}

      {/* Relay & Switchgear Control House */}
      <mesh position={[-4.2, 1.5, -1.5]} castShadow receiveShadow>
        <boxGeometry args={[3.8, 2.6, 4.0]} />
        <primitive object={stuccoMat} attach="material" />
      </mesh>
      <mesh position={[-4.2, 2.9, -1.5]} castShadow>
        <boxGeometry args={[4.2, 0.22, 4.4]} />
        <meshStandardMaterial color="#334155" roughness={0.55} />
      </mesh>
      <mesh position={[-4.2, 1.2, 0.53]}>
        <boxGeometry args={[1.0, 2.0, 0.06]} />
        <meshStandardMaterial color="#475569" metalness={0.5} roughness={0.4} />
      </mesh>
      <mesh position={[-2.9, 2.2, 0.53]}>
        <boxGeometry args={[0.26, 0.26, 0.06]} />
        <meshStandardMaterial
          color={gridOnline ? '#10B981' : '#EF4444'}
          emissive={gridOnline ? '#10B981' : '#EF4444'}
          emissiveIntensity={1.1}
        />
      </mesh>

      {/* 2 Power Transformer Bays with Multi-Plate Radiator Fin Banks */}
      {[-0.2, 3.4].map((txX, bayIdx) => (
        <group key={bayIdx} position={[txX, 0.24, -2.4]}>
          <mesh position={[0, 0.1, 0]} receiveShadow>
            <boxGeometry args={[2.8, 0.2, 2.4]} />
            <meshStandardMaterial color="#64748B" roughness={0.9} />
          </mesh>
          <mesh position={[0, 1.15, 0]} castShadow>
            <boxGeometry args={[1.65, 1.9, 1.4]} />
            <primitive object={tankMat} attach="material" />
          </mesh>
          {/* Individual Radiator Fin Plates */}
          {[-0.98, 0.98].map((rx, ri) => (
            <group key={ri} position={[rx, 1.15, 0]}>
              {[-0.45, -0.22, 0, 0.22, 0.45].map((fz, fi) => (
                <mesh key={fi} position={[0, 0, fz]} castShadow>
                  <boxGeometry args={[0.3, 1.48, 0.06]} />
                  <primitive object={steelMat} attach="material" />
                </mesh>
              ))}
            </group>
          ))}
          {/* Conservator Drum & Silica Breather */}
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

      {/* South-Side Outgoing 11 kV Steel H-Frame Gantry & Tubular Aluminum Busbars */}
      {[-3.6, 3.6].map((gx, i) => (
        <mesh key={i} position={[gx, 2.95, 3.2]} castShadow>
          <boxGeometry args={[0.28, 5.4, 0.28]} />
          <primitive object={steelMat} attach="material" />
        </mesh>
      ))}
      <mesh position={[0, 5.3, 3.2]} castShadow>
        <boxGeometry args={[8.0, 0.28, 0.28]} />
        <primitive object={steelMat} attach="material" />
      </mesh>

      {/* 3-Phase Overhead Tubular Busbars, SF6 Circuit Breakers, CT/VT Columns & Surge Arresters */}
      {[-2.2, 0, 2.2].map((bx, i) => (
        <group key={i} position={[bx, 0.24, 1.8]}>
          {/* SF6 Circuit Breaker Pole */}
          <mesh position={[0, 0.95, 0.9]} castShadow>
            <boxGeometry args={[0.38, 1.45, 0.38]} />
            <meshStandardMaterial color="#475569" roughness={0.5} />
          </mesh>
          <PorcelainBushing position={[0, 1.68, 0.9]} height={0.75} radius={0.08} />
          {/* Surge Arrester & CT/VT Instrument Column */}
          <mesh position={[0, 0.78, -0.6]} castShadow>
            <cylinderGeometry args={[0.08, 0.1, 1.38, 8]} />
            <primitive object={steelMat} attach="material" />
          </mesh>
          <PorcelainBushing position={[0, 1.48, -0.6]} height={0.65} radius={0.07} />
          {/* Tubular Aluminum Busbar */}
          <mesh position={[0, 2.52, 0.15]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.04, 0.04, 2.6, 8]} />
            <primitive object={steelMat} attach="material" />
          </mesh>
          {/* Gantry Top Insulator */}
          <PorcelainBushing position={[0, 5.15, 1.4]} height={0.72} radius={0.085} />
        </group>
      ))}

      {/* Copper Earthing Grid Riser & Perimeter Rod */}
      {[
        [5.3, -4.5],
        [-5.3, 4.5],
      ].map(([cx, cz], i) => (
        <mesh key={i} position={[cx, 0.65, cz]}>
          <boxGeometry args={[0.06, 1.1, 0.06]} />
          <primitive object={copperMat} attach="material" />
        </mesh>
      ))}
    </group>
  );
};

// 3. Pad-Mounted 500 kVA Distribution Transformer (Detailed Tank, 10 Cooling Fins, Conservator, HV/LV Bushings, Safety Bollards, Nameplate)
export const MainTransformerModel: React.FC<{ loadingPct: number; gridOnline: boolean }> = ({
  loadingPct,
  gridOnline,
}) => {
  const tankMat = useMemo(() => getTransformerTankMaterial(), []);
  const steelMat = useMemo(() => getGalvanizedSteelMaterial(), []);
  const copperMat = useMemo(() => getCopperMaterial(), []);
  const nameplateTex = useMemo(() => getTransformerNameplateTexture(500, 11, 0.4), []);
  const signTex = useMemo(() => getSafetySignTexture('DANGER 11 kV', '500 kVA PAD TX'), []);
  const indicator = !gridOnline ? '#EF4444' : loadingPct > 80 ? '#F59E0B' : '#10B981';

  return (
    <group>
      {/* Concrete Mounting Plinth */}
      <mesh position={[0, 0.15, 0]} receiveShadow>
        <boxGeometry args={[5.8, 0.3, 5.8]} />
        <meshStandardMaterial color="#64748B" roughness={0.92} />
      </mesh>

      {/* Corner Yellow Steel Protective Bollards */}
      {[
        [-2.5, -2.5],
        [2.5, -2.5],
        [-2.5, 2.5],
        [2.5, 2.5],
      ].map(([bx, bz], i) => (
        <mesh key={i} position={[bx, 0.72, bz]} castShadow>
          <cylinderGeometry args={[0.08, 0.08, 1.0, 10]} />
          <meshStandardMaterial color="#EAB308" roughness={0.42} metalness={0.3} />
        </mesh>
      ))}
      {/* Protective Safety Rail + Warning Sign */}
      <mesh position={[0, 0.95, 2.5]}>
        <boxGeometry args={[4.9, 0.06, 0.06]} />
        <meshStandardMaterial color="#EAB308" roughness={0.42} metalness={0.3} />
      </mesh>
      <mesh position={[1.4, 0.95, 2.56]}>
        <planeGeometry args={[1.05, 0.52]} />
        <meshBasicMaterial map={signTex} />
      </mesh>

      {/* Main Oil-Immersed Steel Tank */}
      <mesh position={[0, 1.45, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.5, 2.2, 2.0]} />
        <primitive object={tankMat} attach="material" />
      </mesh>

      {/* 10 Individual Cooling Radiator Fin Plates + Manifold Header Pipes */}
      {[-1.56, 1.56].map((fx, sideIdx) => (
        <group key={sideIdx} position={[fx, 1.4, 0]}>
          {[-0.76, -0.38, 0, 0.38, 0.76].map((fz, finIdx) => (
            <mesh key={finIdx} position={[0, 0, fz]} castShadow>
              <boxGeometry args={[0.5, 1.78, 0.07]} />
              <primitive object={steelMat} attach="material" />
            </mesh>
          ))}
          <mesh position={[0, 0.78, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.065, 0.065, 1.7, 8]} />
            <primitive object={tankMat} attach="material" />
          </mesh>
          <mesh position={[0, -0.78, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.065, 0.065, 1.7, 8]} />
            <primitive object={tankMat} attach="material" />
          </mesh>
        </group>
      ))}

      {/* Cylindrical Oil Conservator + Buchholz Relay Pipe + Silica-Gel Breather */}
      <mesh position={[0, 2.95, -0.45]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.32, 0.32, 1.85, 14]} />
        <primitive object={tankMat} attach="material" />
      </mesh>
      <mesh position={[0.6, 2.6, -0.45]}>
        <cylinderGeometry args={[0.07, 0.07, 0.4, 8]} />
        <primitive object={steelMat} attach="material" />
      </mesh>
      <mesh position={[0.98, 2.75, -0.45]}>
        <cylinderGeometry args={[0.08, 0.08, 0.26, 10]} />
        <meshStandardMaterial color="#38BDF8" transparent opacity={0.78} roughness={0.2} />
      </mesh>

      {/* 3x HV 11 kV Porcelain Bushings */}
      {[-0.7, 0, 0.7].map((bx, i) => (
        <PorcelainBushing key={`hv_${i}`} position={[bx, 2.55, 0.45]} height={0.72} radius={0.09} />
      ))}

      {/* LV 0.4 kV Cable Termination Box + 4x Copper Busbar Drops */}
      <mesh position={[0, 1.65, -1.24]} castShadow>
        <boxGeometry args={[1.4, 1.1, 0.48]} />
        <meshStandardMaterial color="#475569" roughness={0.5} metalness={0.45} />
      </mesh>
      {[-0.45, -0.15, 0.15, 0.45].map((lx, i) => (
        <group key={`lv_${i}`} position={[lx, 2.25, -1.12]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.055, 0.075, 0.28, 8]} />
            <meshStandardMaterial color="#5C3326" roughness={0.25} />
          </mesh>
          <mesh position={[0, -0.85, -0.18]}>
            <cylinderGeometry args={[0.032, 0.032, 1.45, 6]} />
            <primitive object={copperMat} attach="material" />
          </mesh>
        </group>
      ))}

      {/* Industrial Nameplate */}
      <mesh position={[0, 1.55, 1.02]}>
        <planeGeometry args={[1.3, 0.65]} />
        <meshBasicMaterial map={nameplateTex} />
      </mesh>

      {/* Copper Grounding Strap & Earthing Rod */}
      <mesh position={[-1.32, 0.62, 0.88]}>
        <boxGeometry args={[0.06, 1.0, 0.06]} />
        <primitive object={copperMat} attach="material" />
      </mesh>
      <mesh position={[0, 3.46, -0.45]}>
        <sphereGeometry args={[0.16, 10, 10]} />
        <meshStandardMaterial color={indicator} emissive={indicator} emissiveIntensity={0.9} />
      </mesh>
    </group>
  );
};

// 4. H-Frame Pole-Mounted Distribution Transformer (160 kVA / 100 kVA)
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
      {[-0.92, 0.92].map((px, i) => (
        <mesh key={i} position={[px, 3.2, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.12, 0.175, 6.4, 10]} />
          <primitive object={poleMat} attach="material" />
        </mesh>
      ))}
      {/* Galvanized Steel Mounting Cradle & Platform */}
      <mesh position={[0, 3.25, 0]} castShadow>
        <boxGeometry args={[2.35, 0.14, 0.95]} />
        <primitive object={steelMat} attach="material" />
      </mesh>
      {/* Upper HV Crossarm & Surge Arresters */}
      <mesh position={[0, 5.45, 0]} castShadow>
        <boxGeometry args={[2.7, 0.15, 0.15]} />
        <primitive object={steelMat} attach="material" />
      </mesh>
      {[-0.88, 0, 0.88].map((bx, i) => (
        <group key={i} position={[bx, 5.52, 0]}>
          <PorcelainBushing position={[0, 0, 0]} height={0.34} radius={0.055} />
          {/* Expulsion Fuse Cutout */}
          <mesh position={[0, -0.32, 0.25]} rotation={[0.38, 0, 0]}>
            <cylinderGeometry args={[0.032, 0.032, 0.48, 6]} />
            <meshStandardMaterial color="#CBD5E1" roughness={0.3} />
          </mesh>
          {/* Lightning Surge Arrester */}
          <PorcelainBushing position={[0, 0.02, -0.22]} height={0.28} radius={0.04} />
        </group>
      ))}

      {/* Pole-Mounted Transformer Tank + Individual Cooling Fin Plates */}
      <mesh position={[0, 3.98, 0.08]} castShadow>
        <boxGeometry args={[1.15, 1.28, 0.95]} />
        <primitive object={tankMat} attach="material" />
      </mesh>
      {[-0.68, 0.68].map((fx, sideIdx) => (
        <group key={sideIdx} position={[fx, 3.98, 0.08]}>
          {[-0.26, 0, 0.26].map((fz, fi) => (
            <mesh key={fi} position={[0, 0, fz]} castShadow>
              <boxGeometry args={[0.2, 1.0, 0.05]} />
              <primitive object={steelMat} attach="material" />
            </mesh>
          ))}
        </group>
      ))}

      {/* HV Bushings on Tank */}
      {[-0.32, 0, 0.32].map((bx, i) => (
        <PorcelainBushing key={i} position={[bx, 4.62, 0.15]} height={0.44} radius={0.055} />
      ))}

      {/* LV Side Terminations & Weatherhead ABC Drop */}
      {[-0.28, 0, 0.28].map((lx, i) => (
        <mesh key={i} position={[lx, 4.15, -0.46]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.04, 0.05, 0.22, 8]} />
          <meshStandardMaterial color="#5C3326" roughness={0.25} />
        </mesh>
      ))}

      {/* Copper Earthing Down-Conductor */}
      <mesh position={[1.0, 2.1, 0.1]}>
        <cylinderGeometry args={[0.02, 0.02, 4.2, 6]} />
        <primitive object={copperMat} attach="material" />
      </mesh>

      {/* Legible Nameplate & Status Beacon */}
      <mesh position={[0, 3.98, 0.57]}>
        <planeGeometry args={[0.9, 0.45]} />
        <meshBasicMaterial map={nameplateTex} />
      </mesh>
      <mesh position={[0, 4.78, 0.45]}>
        <sphereGeometry args={[0.12, 8, 8]} />
        <meshStandardMaterial color={statusColor} emissive={statusColor} emissiveIntensity={0.9} />
      </mesh>
    </group>
  );
};

// 5. Community Wind Turbine Installation (60 kW Proposed — wind_turbine_north at [42, 0, -44])
export const WindTurbineModel: React.FC<{
  step: HourlySimulationStep;
  isPlaying: boolean;
  speedMult: number;
}> = ({ step, isPlaying, speedMult }) => {
  const rotorRef = useRef<THREE.Group>(null);
  const towerMat = useMemo(() => getWindTowerMaterial(), []);
  const steelMat = useMemo(() => getGalvanizedSteelMaterial(), []);
  const gravelMat = useMemo(() => getGravelPadMaterial(), []);
  const copperMat = useMemo(() => getCopperMaterial(), []);
  const signTex = useMemo(() => getSafetySignTexture('WIND 60 kW', 'PROPOSED DESIGN'), []);

  useFrame((_, delta) => {
    if (!rotorRef.current) return;
    const rpm = step.windRotorRpm ?? 0;
    if (rpm <= 0.05) return;
    const dt = Math.min(delta, 0.05);
    // Visually readable rotation scaled with simulated RPM
    const radPerSec = (rpm / 60) * Math.PI * 2 * (isPlaying ? Math.min(2.2, 0.7 + speedMult * 0.2) : 0.45);
    rotorRef.current.rotation.z -= radPerSec * dt;
  });

  const hubHeight = 24.0;
  const statusColor =
    step.windStatus === 'Generating'
      ? '#10B981'
      : step.windStatus === 'Cut-Out Brake'
      ? '#EF4444'
      : '#F59E0B';

  return (
    <group>
      {/* Maintenance Access Pad */}
      <mesh position={[0, 0.08, 0]} receiveShadow>
        <boxGeometry args={[9.4, 0.16, 9.4]} />
        <primitive object={gravelMat} attach="material" />
      </mesh>

      {/* Reinforced Concrete Foundation Plinth & Anchor Ring */}
      <mesh position={[0, 0.35, 0]} receiveShadow castShadow>
        <cylinderGeometry args={[2.0, 2.35, 0.65, 8]} />
        <meshStandardMaterial color="#71717A" roughness={0.92} />
      </mesh>
      <mesh position={[0, 0.7, 0]}>
        <cylinderGeometry args={[1.15, 1.25, 0.14, 16]} />
        <primitive object={steelMat} attach="material" />
      </mesh>

      {/* Step-Up PCS Transformer & Protection Kiosk */}
      <group position={[3.1, 0.16, 2.2]}>
        <mesh position={[0, 0.88, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.55, 1.65, 1.25]} />
          <meshStandardMaterial color="#CBD5E1" roughness={0.45} metalness={0.35} />
        </mesh>
        <mesh position={[-0.78, 1.0, 0]}>
          <boxGeometry args={[0.06, 0.25, 0.25]} />
          <meshStandardMaterial color="#DC2626" roughness={0.4} />
        </mesh>
        <mesh position={[0, 1.25, 0.64]}>
          <planeGeometry args={[1.1, 0.55]} />
          <meshBasicMaterial map={signTex} />
        </mesh>
        <mesh position={[0, 1.78, 0]}>
          <sphereGeometry args={[0.1, 8, 8]} />
          <meshStandardMaterial color={statusColor} emissive={statusColor} emissiveIntensity={0.9} />
        </mesh>
      </group>

      {/* Safety Bollards */}
      {[
        [-3.9, -3.9],
        [3.9, -3.9],
        [-3.9, 3.9],
        [3.9, 3.9],
      ].map(([bx, bz], i) => (
        <mesh key={i} position={[bx, 0.55, bz]} castShadow>
          <cylinderGeometry args={[0.07, 0.07, 0.9, 8]} />
          <meshStandardMaterial color="#EAB308" roughness={0.4} />
        </mesh>
      ))}

      {/* Grounding Strap */}
      <mesh position={[-1.25, 0.45, 0]}>
        <boxGeometry args={[0.06, 0.85, 0.06]} />
        <primitive object={copperMat} attach="material" />
      </mesh>

      {/* Tapered 3-Section Tubular Steel Tower */}
      <mesh position={[0, 4.3, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.85, 1.08, 7.6, 18]} />
        <primitive object={towerMat} attach="material" />
      </mesh>
      <mesh position={[0, 11.9, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.66, 0.85, 7.8, 18]} />
        <primitive object={towerMat} attach="material" />
      </mesh>
      <mesh position={[0, 19.7, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.48, 0.66, 8.0, 18]} />
        <primitive object={towerMat} attach="material" />
      </mesh>
      {/* Tower Base Entry Door */}
      <mesh position={[0, 1.65, 1.04]}>
        <boxGeometry args={[0.68, 1.55, 0.08]} />
        <meshStandardMaterial color="#475569" roughness={0.4} metalness={0.55} />
      </mesh>

      {/* Nacelle Assembly at Hub Height (Facing South-Southwest toward Microgrid) */}
      <group position={[0, hubHeight, 0]} rotation={[0, -0.35, 0]}>
        {/* Main Fiberglass Nacelle Housing */}
        <mesh position={[0, 0, -0.55]} castShadow>
          <boxGeometry args={[1.65, 1.6, 3.7]} />
          <meshStandardMaterial color="#F1F5F9" roughness={0.32} metalness={0.2} />
        </mesh>
        {/* Rear Cooling Louver Cowling */}
        <mesh position={[0, 0.1, -2.55]} castShadow>
          <boxGeometry args={[1.42, 1.35, 0.45]} />
          <meshStandardMaterial color="#94A3B8" roughness={0.45} metalness={0.4} />
        </mesh>
        {/* Aviation Red Obstruction Beacon */}
        <mesh position={[0, 0.94, -1.9]}>
          <cylinderGeometry args={[0.09, 0.11, 0.24, 10]} />
          <meshStandardMaterial color="#EF4444" emissive="#EF4444" emissiveIntensity={1.2} />
        </mesh>
        {/* Nacelle Anemometer & Wind Vane Sensor Boom */}
        <mesh position={[0.45, 1.08, -1.8]}>
          <cylinderGeometry args={[0.025, 0.025, 0.65, 6]} />
          <primitive object={steelMat} attach="material" />
        </mesh>
        <mesh position={[0.45, 1.42, -1.8]}>
          <boxGeometry args={[0.35, 0.04, 0.08]} />
          <meshStandardMaterial color="#38BDF8" roughness={0.3} />
        </mesh>

        {/* Rotating Hub + 3 Aerodynamic Tapered Airfoil Blades */}
        <group ref={rotorRef} position={[0, 0, 1.55]}>
          {/* Aerodynamic Nosecone Spinner */}
          <mesh position={[0, 0, 0.35]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <coneGeometry args={[0.72, 1.35, 16]} />
            <meshStandardMaterial color="#F8FAFC" roughness={0.28} metalness={0.18} />
          </mesh>
          <mesh position={[0, 0, -0.25]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.72, 0.72, 0.5, 16]} />
            <meshStandardMaterial color="#E2E8F0" roughness={0.35} />
          </mesh>

          {[0, 1, 2].map((bIdx) => (
            <group key={bIdx} rotation={[0, 0, (bIdx * Math.PI * 2) / 3]}>
              {/* Blade Root Cylinder */}
              <mesh position={[0, 1.05, 0]} castShadow>
                <cylinderGeometry args={[0.2, 0.26, 1.4, 10]} />
                <meshStandardMaterial color="#E2E8F0" roughness={0.32} />
              </mesh>
              {/* Main Tapered Airfoil Blade (8.8 m total radius) */}
              <mesh position={[0, 4.9, 0.03]} rotation={[0, 0.16, 0]} castShadow>
                <boxGeometry args={[0.62, 6.8, 0.12]} />
                <meshStandardMaterial color="#F8FAFC" roughness={0.28} metalness={0.12} />
              </mesh>
              {/* Aerodynamic Red-Tip Warning Band */}
              <mesh position={[0, 8.65, 0.03]} rotation={[0, 0.16, 0]} castShadow>
                <boxGeometry args={[0.34, 0.85, 0.07]} />
                <meshStandardMaterial color="#DC2626" roughness={0.35} />
              </mesh>
            </group>
          ))}
        </group>
      </group>
    </group>
  );
};

// 6. Solar PV Array Park (12 Tilted Monocrystalline Tables + DC Combiner Boxes + String Inverters + AC Board)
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
            <mesh position={[0, 1.25, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.06, 0.06, 3.8, 8]} />
              <primitive object={steelMat} attach="material" />
            </mesh>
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
            {ci === 3 && (
              <mesh position={[2.0, 0.95, 0.3]} castShadow>
                <boxGeometry args={[0.38, 0.48, 0.25]} />
                <meshStandardMaterial color="#E2E8F0" roughness={0.4} metalness={0.3} />
              </mesh>
            )}
          </group>
        ))
      )}

      {[-4.5, 4.5].map((iz, i) => (
        <group key={i} position={[11.2, 1.0, iz]}>
          <mesh castShadow>
            <boxGeometry args={[1.6, 1.7, 2.2]} />
            <meshStandardMaterial color="#E2E8F0" roughness={0.42} metalness={0.35} />
          </mesh>
          <mesh position={[-0.82, 0.1, 0]}>
            <boxGeometry args={[0.08, 0.3, 0.3]} />
            <meshStandardMaterial color="#DC2626" roughness={0.4} />
          </mesh>
        </group>
      ))}
    </group>
  );
};

// 7. Containerized LiFePO4 BESS (ISO Container + Glazed Cutaway Inspection Bay + Racks + PCS + HVAC)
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
      <mesh position={[0, 0.15, 0]} receiveShadow>
        <boxGeometry args={[10.6, 0.3, 4.8]} />
        <meshStandardMaterial color="#64748B" roughness={0.92} />
      </mesh>
      <mesh position={[-2.9, 1.75, 0]} castShadow receiveShadow>
        <boxGeometry args={[3.4, 2.9, 3.4]} />
        <primitive object={containerMat} attach="material" />
      </mesh>
      <mesh position={[1.1, 1.75, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.2, 2.9, 3.4]} />
        <primitive object={containerMat} attach="material" />
      </mesh>
      <mesh position={[-0.6, 3.05, 0]} castShadow>
        <boxGeometry args={[2.4, 0.3, 3.4]} />
        <primitive object={containerMat} attach="material" />
      </mesh>
      <mesh position={[-0.6, 1.75, -1.55]} castShadow>
        <boxGeometry args={[2.4, 2.9, 0.3]} />
        <primitive object={containerMat} attach="material" />
      </mesh>

      {[-1.1, -0.55, 0.0].map((rx, idx) => (
        <group key={idx} position={[rx, 1.55, 0.1]}>
          <mesh castShadow>
            <boxGeometry args={[0.42, 2.2, 1.4]} />
            <meshStandardMaterial color="#1E293B" roughness={0.45} metalness={0.5} />
          </mesh>
          {[-0.7, -0.35, 0, 0.35, 0.7].map((my, mi) => (
            <mesh key={mi} position={[0, my, 0.72]}>
              <boxGeometry args={[0.36, 0.22, 0.04]} />
              <meshStandardMaterial color="#334155" roughness={0.3} />
            </mesh>
          ))}
        </group>
      ))}
      <mesh position={[0.42, 1.0, 0.9]}>
        <cylinderGeometry args={[0.14, 0.14, 1.4, 10]} />
        <meshStandardMaterial color="#DC2626" roughness={0.35} />
      </mesh>
      <mesh position={[-0.6, 1.65, 1.66]}>
        <planeGeometry args={[2.1, 2.2]} />
        <meshStandardMaterial color="#93C5FD" transparent opacity={0.18} roughness={0.1} metalness={0.4} />
      </mesh>

      {[-2.8, 0.8].map((hx, idx) => (
        <mesh key={idx} position={[hx, 3.48, 0]} castShadow>
          <boxGeometry args={[1.6, 0.55, 1.8]} />
          <primitive object={steelMat} attach="material" />
        </mesh>
      ))}

      <mesh position={[3.6, 1.55, 0]} castShadow>
        <boxGeometry args={[1.8, 2.5, 2.8]} />
        <meshStandardMaterial color="#475569" roughness={0.48} metalness={0.5} />
      </mesh>
      <mesh position={[3.6, 1.75, 1.42]}>
        <boxGeometry args={[1.3, 0.32, 0.04]} />
        <meshStandardMaterial color="#0F172A" roughness={0.3} />
      </mesh>
      <mesh position={[3.6 - (1.2 * (1 - socRatio)) / 2, 1.75, 1.45]}>
        <boxGeometry args={[1.2 * socRatio, 0.18, 0.04]} />
        <meshStandardMaterial color={meterColor} emissive={meterColor} emissiveIntensity={0.9} />
      </mesh>
      <mesh position={[4.55, 0.65, 1.2]}>
        <boxGeometry args={[0.06, 1.0, 0.06]} />
        <primitive object={copperMat} attach="material" />
      </mesh>
    </group>
  );
};

// 8. Central AI Microgrid Control Station (Architectural Cutaway Building with Live SCADA Wall, Operator Desks, Server Racks & Comms Mast)
export const ControlCentreModel: React.FC<{
  step: HourlySimulationStep;
  isPowered: boolean;
  gridOnline: boolean;
}> = ({ step, isPowered, gridOnline }) => {
  const stuccoMat = useMemo(() => getStuccoMaterial('#CBD5E1'), []);
  const steelMat = useMemo(() => getGalvanizedSteelMaterial(), []);
  const copperMat = useMemo(() => getCopperMaterial(), []);
  const signTex = useMemo(() => getSafetySignTexture('AI-EMS CONTROL', 'SCADA & PROTECTION'), []);

  // Dynamic Live SCADA Telemetry Wall Screen Texture
  const { scadaCanvas, scadaTexture } = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 256;
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return { scadaCanvas: canvas, scadaTexture: texture };
  }, []);

  useEffect(() => {
    drawScadaWallCanvas(scadaCanvas, {
      demandKw: step.totalDemandKw,
      pvKw: step.pvGenerationKw,
      windKw: step.windGenerationKw,
      socPct: step.batterySocPct,
      gridKw: step.gridImportKw,
      gridOnline: step.gridConnected,
      status: step.networkStatus,
      timeLabel: step.label,
    });
    scadaTexture.needsUpdate = true;
  }, [scadaCanvas, scadaTexture, step]);

  useEffect(() => {
    return () => {
      scadaTexture.dispose();
    };
  }, [scadaTexture]);

  return (
    <group>
      {/* Concrete Plinth Foundation */}
      <mesh position={[0, 0.15, 0]} receiveShadow>
        <boxGeometry args={[9.8, 0.3, 8.2]} />
        <meshStandardMaterial color="#64748B" roughness={0.92} />
      </mesh>
      {/* Interior Anti-Static Raised Technical Floor */}
      <mesh position={[0, 0.34, 0]} receiveShadow>
        <boxGeometry args={[8.8, 0.08, 7.2]} />
        <meshStandardMaterial color="#1E293B" roughness={0.65} />
      </mesh>

      {/* Rear Wall, Left Wall, Right Partial Pier (Leaving Front + Front-Right Glazed Cutaway Open) */}
      <mesh position={[0, 2.2, -3.55]} castShadow receiveShadow>
        <boxGeometry args={[9.2, 3.7, 0.3]} />
        <primitive object={stuccoMat} attach="material" />
      </mesh>
      <mesh position={[-4.45, 2.2, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.3, 3.7, 7.4]} />
        <primitive object={stuccoMat} attach="material" />
      </mesh>
      <mesh position={[4.45, 2.2, -1.8]} castShadow receiveShadow>
        <boxGeometry args={[0.3, 3.7, 3.8]} />
        <primitive object={stuccoMat} attach="material" />
      </mesh>
      {/* Front Architectural Structural Columns & Low Kneewall Sill */}
      {[-4.45, -1.4, 1.5, 4.45].map((cx, i) => (
        <mesh key={i} position={[cx, 2.2, 3.55]} castShadow>
          <boxGeometry args={[0.28, 3.7, 0.28]} />
          <meshStandardMaterial color="#475569" roughness={0.6} />
        </mesh>
      ))}
      <mesh position={[0, 0.68, 3.55]} castShadow>
        <boxGeometry args={[8.9, 0.72, 0.26]} />
        <primitive object={stuccoMat} attach="material" />
      </mesh>

      {/* Roof Slab & Architectural Fascia Canopy */}
      <mesh position={[0, 4.2, 0]} castShadow receiveShadow>
        <boxGeometry args={[9.7, 0.32, 8.0]} />
        <meshStandardMaterial color="#334155" roughness={0.5} metalness={0.35} />
      </mesh>

      {/* INTERIOR EQUIPMENT VISIBLE THROUGH GLAZED CUTAWAY */}
      {/* 1. Large Live SCADA & Single-Line Wall Screen */}
      <mesh position={[0.2, 2.35, -3.32]}>
        <boxGeometry args={[4.8, 2.35, 0.14]} />
        <meshStandardMaterial color="#0F172A" roughness={0.35} />
      </mesh>
      <mesh position={[0.2, 2.35, -3.23]}>
        <planeGeometry args={[4.5, 2.1]} />
        <meshBasicMaterial map={scadaTexture} />
      </mesh>

      {/* 2. Two Operator Desks with Dual Glowing Consoles & Chairs */}
      {[-1.1, 1.5].map((dx, i) => (
        <group key={`desk_${i}`} position={[dx, 0.38, -0.6]}>
          <mesh position={[0, 0.75, 0]} castShadow>
            <boxGeometry args={[1.85, 0.08, 0.85]} />
            <meshStandardMaterial color="#CBD5E1" roughness={0.45} />
          </mesh>
          {[-0.8, 0.8].map((lx, li) => (
            <mesh key={li} position={[lx, 0.38, 0]}>
              <boxGeometry args={[0.08, 0.72, 0.72]} />
              <meshStandardMaterial color="#475569" roughness={0.5} />
            </mesh>
          ))}
          {/* Dual Operator Displays */}
          {[-0.42, 0.42].map((mx, mi) => (
            <mesh key={mi} position={[mx, 1.08, -0.18]}>
              <boxGeometry args={[0.64, 0.42, 0.05]} />
              <meshStandardMaterial color="#0EA5E9" emissive="#0284C7" emissiveIntensity={0.7} />
            </mesh>
          ))}
          {/* Operator Chair */}
          <mesh position={[0, 0.55, 0.75]}>
            <boxGeometry args={[0.52, 0.7, 0.48]} />
            <meshStandardMaterial color="#0F172A" roughness={0.6} />
          </mesh>
        </group>
      ))}

      {/* 3. AI-EMS Server Racks & Network Switch Cabinets (West Interior Bay) */}
      {[-3.6, -2.65].map((rx, i) => (
        <group key={`rack_${i}`} position={[rx, 1.48, -2.4]}>
          <mesh castShadow>
            <boxGeometry args={[0.78, 2.2, 0.95]} />
            <meshStandardMaterial color="#0F172A" roughness={0.38} metalness={0.55} />
          </mesh>
          {[-0.6, -0.2, 0.2, 0.6].map((ly, li) => (
            <mesh key={li} position={[0, ly, 0.49]}>
              <boxGeometry args={[0.56, 0.07, 0.03]} />
              <meshStandardMaterial
                color={li % 2 === 0 ? '#22D3EE' : '#10B981'}
                emissive={li % 2 === 0 ? '#22D3EE' : '#10B981'}
                emissiveIntensity={0.85}
              />
            </mesh>
          ))}
        </group>
      ))}

      {/* 4. Protection Relay, ATS & UPS Backup Cabinets (East Interior Bay) */}
      {[3.1, 3.85].map((px, i) => (
        <group key={`rel_${i}`} position={[px, 1.42, -2.3]}>
          <mesh castShadow>
            <boxGeometry args={[0.68, 2.1, 0.85]} />
            <meshStandardMaterial color="#334155" roughness={0.45} metalness={0.4} />
          </mesh>
          <mesh position={[0, 0.5, 0.44]}>
            <boxGeometry args={[0.38, 0.16, 0.03]} />
            <meshStandardMaterial
              color={gridOnline ? '#10B981' : isPowered ? '#F59E0B' : '#EF4444'}
              emissive={gridOnline ? '#10B981' : isPowered ? '#F59E0B' : '#EF4444'}
              emissiveIntensity={0.95}
            />
          </mesh>
        </group>
      ))}

      {/* Glazed Cutaway Observation Glass Panels */}
      <mesh position={[0, 2.38, 3.55]}>
        <planeGeometry args={[8.5, 2.75]} />
        <meshStandardMaterial color="#BAE6FD" transparent opacity={0.14} roughness={0.08} metalness={0.35} />
      </mesh>
      <mesh position={[4.45, 2.38, 1.75]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[3.4, 2.75]} />
        <meshStandardMaterial color="#BAE6FD" transparent opacity={0.14} roughness={0.08} metalness={0.35} />
      </mesh>

      {/* Exterior Signage & SCADA Comms Lattice Mast + Dish */}
      <mesh position={[-2.9, 1.35, 3.72]}>
        <planeGeometry args={[1.5, 0.72]} />
        <meshBasicMaterial map={signTex} />
      </mesh>
      <mesh position={[4.62, 0.65, 2.5]}>
        <boxGeometry args={[0.06, 1.0, 0.06]} />
        <primitive object={copperMat} attach="material" />
      </mesh>
      {/* Roof Comms Mast & Parabolic Dish */}
      <mesh position={[2.2, 5.7, -1.2]} castShadow>
        <cylinderGeometry args={[0.09, 0.14, 3.0, 8]} />
        <primitive object={steelMat} attach="material" />
      </mesh>
      <mesh position={[2.2, 6.4, -0.9]} rotation={[0.45, 0, 0]}>
        <cylinderGeometry args={[0.58, 0.15, 0.24, 16]} />
        <meshStandardMaterial color="#E2E8F0" metalness={0.45} roughness={0.3} />
      </mesh>
      <mesh position={[2.2, 7.35, -1.2]}>
        <sphereGeometry args={[0.12, 8, 8]} />
        <meshStandardMaterial color="#22D3EE" emissive="#22D3EE" emissiveIntensity={1.0} />
      </mesh>
    </group>
  );
};

// 9. Physical Smart Grid Field Sensor Hardware (mounted directly at real equipment locations)
export const SensorNodeModel: React.FC<{
  sensorKind: SensorKind;
  statusColor: string;
  windSpeedMs?: number;
}> = ({ sensorKind, statusColor, windSpeedMs = 4 }) => {
  const steelMat = useMemo(() => getGalvanizedSteelMaterial(), []);
  const concreteMat = useMemo(() => getSpunConcretePoleMaterial(), []);
  const anemRef = useRef<THREE.Group>(null);

  useFrame((_, delta) => {
    if (anemRef.current && windSpeedMs > 0.2) {
      anemRef.current.rotation.y += Math.min(delta, 0.05) * (1.2 + windSpeedMs * 0.45);
    }
  });

  if (sensorKind === 'weather_station') {
    return (
      <group>
        <mesh position={[0, 0.06, 0]} receiveShadow>
          <cylinderGeometry args={[0.75, 0.85, 0.12, 12]} />
          <meshStandardMaterial color="#64748B" roughness={0.9} />
        </mesh>
        {/* Tripod Aluminum Mast */}
        {[0, (2 * Math.PI) / 3, (4 * Math.PI) / 3].map((ang, i) => (
          <mesh
            key={i}
            position={[Math.cos(ang) * 0.22, 0.9, Math.sin(ang) * 0.22]}
            rotation={[Math.sin(ang) * 0.16, 0, -Math.cos(ang) * 0.16]}
            castShadow
          >
            <cylinderGeometry args={[0.03, 0.04, 1.85, 6]} />
            <primitive object={steelMat} attach="material" />
          </mesh>
        ))}
        <mesh position={[0, 2.0, 0]} castShadow>
          <cylinderGeometry args={[0.04, 0.04, 1.5, 8]} />
          <primitive object={steelMat} attach="material" />
        </mesh>
        {/* Louvered Radiation Shield & Pyranometer */}
        <mesh position={[0.25, 2.15, 0]}>
          <cylinderGeometry args={[0.14, 0.14, 0.34, 10]} />
          <meshStandardMaterial color="#F8FAFC" roughness={0.35} />
        </mesh>
        <mesh position={[-0.25, 2.45, 0]}>
          <cylinderGeometry args={[0.12, 0.15, 0.1, 10]} />
          <meshStandardMaterial color="#0284C7" roughness={0.2} metalness={0.4} />
        </mesh>
        <mesh position={[0, 1.45, 0.12]} castShadow>
          <boxGeometry args={[0.42, 0.48, 0.24]} />
          <meshStandardMaterial color="#E2E8F0" roughness={0.4} />
        </mesh>
        <mesh position={[0, 2.82, 0]}>
          <sphereGeometry args={[0.09, 8, 8]} />
          <meshStandardMaterial color={statusColor} emissive={statusColor} emissiveIntensity={1.1} />
        </mesh>
      </group>
    );
  }

  if (sensorKind === 'wind_anemometer') {
    return (
      <group>
        <mesh position={[0, 0.08, 0]} receiveShadow>
          <cylinderGeometry args={[0.6, 0.7, 0.16, 10]} />
          <meshStandardMaterial color="#64748B" roughness={0.9} />
        </mesh>
        <mesh position={[0, 1.65, 0]} castShadow>
          <cylinderGeometry args={[0.045, 0.065, 3.15, 8]} />
          <primitive object={steelMat} attach="material" />
        </mesh>
        {/* Rotating 3-Cup Anemometer */}
        <group ref={anemRef} position={[0, 3.28, 0]}>
          {[0, (2 * Math.PI) / 3, (4 * Math.PI) / 3].map((ang, i) => (
            <group key={i} rotation={[0, ang, 0]}>
              <mesh position={[0.18, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.015, 0.015, 0.34, 6]} />
                <primitive object={steelMat} attach="material" />
              </mesh>
              <mesh position={[0.35, 0, 0]}>
                <sphereGeometry args={[0.06, 8, 8]} />
                <meshStandardMaterial color="#0F172A" roughness={0.4} />
              </mesh>
            </group>
          ))}
        </group>
        <mesh position={[0, 1.3, 0.12]} castShadow>
          <boxGeometry args={[0.38, 0.44, 0.22]} />
          <meshStandardMaterial color="#E2E8F0" roughness={0.4} />
        </mesh>
        <mesh position={[0, 2.75, 0.1]}>
          <sphereGeometry args={[0.085, 8, 8]} />
          <meshStandardMaterial color={statusColor} emissive={statusColor} emissiveIntensity={1.1} />
        </mesh>
      </group>
    );
  }

  if (sensorKind === 'feeder_pq_monitor') {
    return (
      <group>
        <mesh position={[0, 1.4, 0]} castShadow>
          <cylinderGeometry args={[0.09, 0.12, 2.8, 8]} />
          <primitive object={concreteMat} attach="material" />
        </mesh>
        <mesh position={[0, 1.6, 0.16]} castShadow>
          <boxGeometry args={[0.52, 0.65, 0.28]} />
          <meshStandardMaterial color="#CBD5E1" roughness={0.42} metalness={0.35} />
        </mesh>
        <mesh position={[0, 2.65, 0]}>
          <cylinderGeometry args={[0.16, 0.16, 0.22, 10]} />
          <meshStandardMaterial color="#0F172A" roughness={0.4} />
        </mesh>
        <mesh position={[0, 2.95, 0]}>
          <sphereGeometry args={[0.12, 8, 8]} />
          <meshStandardMaterial color={statusColor} emissive={statusColor} emissiveIntensity={1.2} />
        </mesh>
      </group>
    );
  }

  // transformer_monitor, bess_bms_monitor, smart_meter: Pedestal NEMA Telemetry Enclosure
  return (
    <group>
      <mesh position={[0, 0.08, 0]} receiveShadow>
        <boxGeometry args={[0.85, 0.16, 0.85]} />
        <meshStandardMaterial color="#64748B" roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.72, 0]} castShadow>
        <boxGeometry args={[0.16, 1.15, 0.16]} />
        <primitive object={steelMat} attach="material" />
      </mesh>
      <mesh position={[0, 1.48, 0]} castShadow>
        <boxGeometry args={[0.56, 0.68, 0.34]} />
        <meshStandardMaterial
          color={sensorKind === 'smart_meter' ? '#F1F5F9' : '#CBD5E1'}
          roughness={0.38}
          metalness={0.3}
        />
      </mesh>
      {/* LCD Telemetry Faceplate */}
      <mesh position={[0, 1.54, 0.18]}>
        <planeGeometry args={[0.36, 0.22]} />
        <meshStandardMaterial color="#082F49" emissive="#0EA5E9" emissiveIntensity={0.45} />
      </mesh>
      {/* LoRa/Modbus Antenna & Status LED */}
      <mesh position={[0.18, 2.02, 0]}>
        <cylinderGeometry args={[0.015, 0.02, 0.45, 6]} />
        <primitive object={steelMat} attach="material" />
      </mesh>
      <mesh position={[-0.16, 1.88, 0.1]}>
        <sphereGeometry args={[0.08, 8, 8]} />
        <meshStandardMaterial color={statusColor} emissive={statusColor} emissiveIntensity={1.15} />
      </mesh>
    </group>
  );
};

// 10. Overhead MV (11 kV) & LV (0.4 kV) Utility Poles & Sagged Conductor Network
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
  { id: 'mv_sub_t1', start: [-56, 5.2, -18.8], end: [-38, 3.3, -22], voltageClass: 'MV', fromAssetId: 'substation_eeu', toAssetId: 'tx_main_11_04' },
  { id: 'mv_sub_p1', start: [-56, 5.2, -18.8], end: [-30, 5.4, -20], voltageClass: 'MV', fromAssetId: 'substation_eeu', toAssetId: 'tx_pole_b2_community' },
  { id: 'mv_p1_p2', start: [-30, 5.4, -20], end: [-4, 5.4, 0], voltageClass: 'MV', fromAssetId: 'substation_eeu', toAssetId: 'tx_pole_b2_community' },
  { id: 'mv_p2_t2', start: [-4, 5.4, 0], end: [9, 5.4, 8], voltageClass: 'MV', fromAssetId: 'substation_eeu', toAssetId: 'tx_pole_b2_community' },
  { id: 'mv_p2_t3', start: [-4, 5.4, 0], end: [26, 5.4, -10], voltageClass: 'MV', fromAssetId: 'substation_eeu', toAssetId: 'tx_pole_b3_east' },

  // 0.4 kV Low-Voltage & Renewable Generation Spans (Matching topology)
  { id: 'lv_t1_ctrl', start: [-38, 2.3, -23], end: [-14, 3.8, 10], voltageClass: 'LV', fromAssetId: 'tx_main_11_04', toAssetId: 'control_centre' },
  { id: 'lv_pv_bess', start: [-31, 1.8, 22], end: [-20, 2.6, 18], voltageClass: 'LV', fromAssetId: 'solar_pv_park', toAssetId: 'bess_container' },
  { id: 'lv_bess_ctrl', start: [-20, 2.6, 18], end: [-14, 3.8, 10], voltageClass: 'LV', fromAssetId: 'bess_container', toAssetId: 'control_centre' },
  { id: 'lv_wind_p1', start: [45.1, 2.0, -41.8], end: [28, 4.4, -22], voltageClass: 'LV', fromAssetId: 'wind_turbine_north', toAssetId: 'control_centre' },
  { id: 'lv_wind_ctrl', start: [28, 4.4, -22], end: [-14, 3.8, 10], voltageClass: 'LV', fromAssetId: 'wind_turbine_north', toAssetId: 'control_centre' },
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
    [28, -22],
  ];

  if (!visible) return null;

  return (
    <group>
      {/* Spun-Concrete MV 11 kV Poles */}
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
          {p.stay && (
            <mesh position={[1.1, 2.6, 0]} rotation={[0, 0, 0.36]}>
              <cylinderGeometry args={[0.015, 0.015, 5.2, 6]} />
              <primitive object={steelMat} attach="material" />
            </mesh>
          )}
        </group>
      ))}

      {/* Treated-Wood LV 0.4 kV Poles */}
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

      {/* Sagged 11 kV MV & 0.4 kV LV Overhead Conductor Spans */}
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
