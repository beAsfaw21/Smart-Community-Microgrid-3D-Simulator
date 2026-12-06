import React, { useMemo } from 'react';
import {
  getCorrugatedIronMaterial,
  getGalvanizedSteelMaterial,
  getGravelPadMaterial,
  getSolarPanelMaterial,
  getStuccoMaterial,
} from './proceduralMaterials';

interface BuildingRenderProps {
  windowEmissive: string;
  windowIntensity: number;
}

// Shared wall-mounted smart meter & service drop weatherhead box
const ServiceMeterBox: React.FC<{ position: [number, number, number]; isPowered?: boolean }> = ({
  position,
  isPowered = true,
}) => (
  <group position={position}>
    <mesh castShadow>
      <boxGeometry args={[0.38, 0.52, 0.16]} />
      <meshStandardMaterial color="#CBD5E1" roughness={0.45} metalness={0.35} />
    </mesh>
    <mesh position={[0, 0.06, 0.085]}>
      <boxGeometry args={[0.2, 0.14, 0.02]} />
      <meshStandardMaterial
        color={isPowered ? '#10B981' : '#EF4444'}
        emissive={isPowered ? '#10B981' : '#EF4444'}
        emissiveIntensity={0.65}
      />
    </mesh>
  </group>
);

// Shared Ethiopian compound perimeter masonry wall with steel entry gate
const CompoundWallWithGate: React.FC<{
  width: number;
  depth: number;
  wallColor?: string;
  gateWidth?: number;
}> = ({ width, depth, wallColor = '#C4B7A6', gateWidth = 3.2 }) => {
  const stuccoMat = useMemo(() => getStuccoMaterial(wallColor), [wallColor]);
  const steelMat = useMemo(() => getGalvanizedSteelMaterial(), []);
  const hw = width / 2;
  const hd = depth / 2;
  const frontSegW = Math.max(1, (width - gateWidth) / 2);

  return (
    <group>
      {/* Back wall */}
      <mesh position={[0, 0.85, -hd]} castShadow receiveShadow>
        <boxGeometry args={[width, 1.7, 0.24]} />
        <primitive object={stuccoMat} attach="material" />
      </mesh>
      {/* Left & Right walls */}
      <mesh position={[-hw, 0.85, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.24, 1.7, depth]} />
        <primitive object={stuccoMat} attach="material" />
      </mesh>
      <mesh position={[hw, 0.85, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.24, 1.7, depth]} />
        <primitive object={stuccoMat} attach="material" />
      </mesh>
      {/* Front walls flanking gate */}
      <mesh position={[-(gateWidth / 2 + frontSegW / 2), 0.85, hd]} castShadow receiveShadow>
        <boxGeometry args={[frontSegW, 1.7, 0.24]} />
        <primitive object={stuccoMat} attach="material" />
      </mesh>
      <mesh position={[gateWidth / 2 + frontSegW / 2, 0.85, hd]} castShadow receiveShadow>
        <boxGeometry args={[frontSegW, 1.7, 0.24]} />
        <primitive object={stuccoMat} attach="material" />
      </mesh>
      {/* Gate pillars & corrugated steel gate leaves */}
      {[-gateWidth / 2, gateWidth / 2].map((gx, i) => (
        <mesh key={i} position={[gx, 1.0, hd]} castShadow>
          <boxGeometry args={[0.42, 2.0, 0.42]} />
          <primitive object={stuccoMat} attach="material" />
        </mesh>
      ))}
      <mesh position={[0, 0.88, hd]} castShadow>
        <boxGeometry args={[gateWidth - 0.35, 1.55, 0.08]} />
        <primitive object={steelMat} attach="material" />
      </mesh>
    </group>
  );
};

// Framed window with mullions & night/day interior glow
const FramedWindow: React.FC<{
  position: [number, number, number];
  width?: number;
  height?: number;
  windowEmissive: string;
  windowIntensity: number;
}> = ({ position, width = 1.6, height = 1.0, windowEmissive, windowIntensity }) => (
  <group position={position}>
    <mesh>
      <boxGeometry args={[width + 0.14, height + 0.14, 0.08]} />
      <meshStandardMaterial color="#475569" roughness={0.5} metalness={0.35} />
    </mesh>
    <mesh position={[0, 0, 0.03]}>
      <boxGeometry args={[width, height, 0.04]} />
      <meshStandardMaterial
        color="#93C5FD"
        emissive={windowEmissive}
        emissiveIntensity={windowIntensity}
        roughness={0.18}
        metalness={0.25}
      />
    </mesh>
    <mesh position={[0, 0, 0.055]}>
      <boxGeometry args={[0.06, height, 0.02]} />
      <meshStandardMaterial color="#334155" roughness={0.5} />
    </mesh>
  </group>
);

// 1. Adama District Health Centre (G+1 clinical block + ambulance canopy + rooftop PV + water tank + compound wall)
export const HealthCentreModel: React.FC<BuildingRenderProps> = ({
  windowEmissive,
  windowIntensity,
}) => {
  const stuccoMat = useMemo(() => getStuccoMaterial('#EDE8DF'), []);
  const roofMat = useMemo(() => getCorrugatedIronMaterial('#0F766E', 0.4), []);
  const pvMat = useMemo(() => getSolarPanelMaterial(true), []);
  const padMat = useMemo(() => getGravelPadMaterial(), []);

  return (
    <group>
      <mesh position={[0, 0.14, 0]} receiveShadow>
        <boxGeometry args={[15.4, 0.28, 11.8]} />
        <primitive object={padMat} attach="material" />
      </mesh>
      <CompoundWallWithGate width={15.2} depth={11.6} wallColor="#D6CFC2" gateWidth={3.8} />

      {/* Main Clinical Building */}
      <mesh position={[0, 2.2, -1.4]} castShadow receiveShadow>
        <boxGeometry args={[12.8, 4.0, 6.8]} />
        <primitive object={stuccoMat} attach="material" />
      </mesh>
      {/* Painted lower plaster wainscot */}
      <mesh position={[0, 0.65, -1.4]} receiveShadow>
        <boxGeometry args={[12.86, 0.9, 6.86]} />
        <meshStandardMaterial color="#64748B" roughness={0.88} />
      </mesh>
      {/* Corrugated Teal Qorqoro Roof */}
      <mesh position={[0, 4.45, -1.4]} rotation={[0.08, 0, 0]} castShadow>
        <boxGeometry args={[13.6, 0.26, 7.6]} />
        <primitive object={roofMat} attach="material" />
      </mesh>
      {/* Rooftop Solar PV Supplement Panels */}
      {[-3.6, 0, 3.6].map((px, i) => (
        <mesh key={i} position={[px, 4.72, -1.0]} rotation={[0.18, 0, 0]} castShadow>
          <boxGeometry args={[2.8, 0.08, 2.1]} />
          <primitive object={pvMat} attach="material" />
        </mesh>
      ))}
      {/* Blue Rooftop Sintex Water Tank */}
      <mesh position={[5.0, 5.15, -3.2]} castShadow>
        <cylinderGeometry args={[0.75, 0.75, 1.3, 14]} />
        <meshStandardMaterial color="#0284C7" roughness={0.45} />
      </mesh>

      {/* Ambulance Entrance Portico */}
      <mesh position={[0, 2.55, 3.2]} castShadow>
        <boxGeometry args={[5.2, 0.26, 2.6]} />
        <meshStandardMaterial color="#CBD5E1" roughness={0.6} />
      </mesh>
      {[-2.2, 2.2].map((px, i) => (
        <mesh key={i} position={[px, 1.35, 4.2]} castShadow>
          <cylinderGeometry args={[0.14, 0.14, 2.3, 8]} />
          <meshStandardMaterial color="#94A3B8" metalness={0.45} roughness={0.45} />
        </mesh>
      ))}
      {/* Red Medical Cross */}
      <mesh position={[0, 3.45, 2.04]}>
        <boxGeometry args={[1.3, 0.36, 0.08]} />
        <meshStandardMaterial color="#DC2626" roughness={0.4} />
      </mesh>
      <mesh position={[0, 3.45, 2.04]}>
        <boxGeometry args={[0.36, 1.3, 0.08]} />
        <meshStandardMaterial color="#DC2626" roughness={0.4} />
      </mesh>
      {/* Windows & Entrance Door */}
      {[-4.2, 4.2].map((wx, i) => (
        <React.Fragment key={i}>
          <FramedWindow position={[wx, 1.5, 2.02]} width={2.3} height={0.95} windowEmissive={windowEmissive} windowIntensity={windowIntensity} />
          <FramedWindow position={[wx, 3.1, 2.02]} width={2.3} height={0.95} windowEmissive={windowEmissive} windowIntensity={windowIntensity} />
        </React.Fragment>
      ))}
      <mesh position={[0, 1.25, 2.03]}>
        <boxGeometry args={[1.6, 2.1, 0.08]} />
        <meshStandardMaterial color="#1E293B" roughness={0.45} />
      </mesh>
      <ServiceMeterBox position={[-6.46, 1.5, 0.8]} />
    </group>
  );
};

// 2. Municipal Water Pumping Station (Pump House + Manifold Pipes + Steel Lattice Water Tower)
export const WaterStationModel: React.FC<{ isPowered: boolean; isFloodIsolated: boolean }> = ({
  isPowered,
  isFloodIsolated,
}) => {
  const stuccoMat = useMemo(() => getStuccoMaterial('#D4D8DD'), []);
  const roofMat = useMemo(() => getCorrugatedIronMaterial('#1E3A8A', 0.42), []);
  const steelMat = useMemo(() => getGalvanizedSteelMaterial(), []);

  return (
    <group>
      <mesh position={[0, 0.14, 0]} receiveShadow>
        <boxGeometry args={[10.2, 0.28, 9.2]} />
        <meshStandardMaterial color="#64748B" roughness={0.92} />
      </mesh>
      <CompoundWallWithGate width={10.0} depth={9.0} wallColor="#B8BEC6" gateWidth={2.8} />

      {/* Borehole Pump House */}
      <mesh position={[-2.0, 1.5, 1.1]} castShadow receiveShadow>
        <boxGeometry args={[4.4, 2.5, 4.0]} />
        <primitive object={stuccoMat} attach="material" />
      </mesh>
      <mesh position={[-2.0, 2.9, 1.1]} rotation={[0.08, 0, 0]} castShadow>
        <boxGeometry args={[4.8, 0.24, 4.4]} />
        <primitive object={roofMat} attach="material" />
      </mesh>
      {/* Pump house steel door & louver vents */}
      <mesh position={[-2.0, 1.2, 3.12]}>
        <boxGeometry args={[1.2, 1.9, 0.06]} />
        <meshStandardMaterial color="#334155" metalness={0.5} roughness={0.4} />
      </mesh>

      {/* Exterior Manifold Pipes & Valves connecting Pump House to Elevated Tank */}
      <mesh position={[0.7, 0.9, -0.4]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.12, 0.12, 2.2, 10]} />
        <meshStandardMaterial color="#0284C7" metalness={0.55} roughness={0.35} />
      </mesh>
      <mesh position={[2.2, 3.0, -1.4]} castShadow>
        <cylinderGeometry args={[0.11, 0.11, 4.8, 10]} />
        <meshStandardMaterial color="#0284C7" metalness={0.55} roughness={0.35} />
      </mesh>

      {/* Elevated Water Tower Steel Lattice */}
      {[
        [1.1, -2.6],
        [3.3, -2.6],
        [1.1, -0.4],
        [3.3, -0.4],
      ].map(([lx, lz], i) => (
        <mesh key={i} position={[lx, 2.9, lz]} castShadow>
          <cylinderGeometry args={[0.13, 0.16, 5.4, 8]} />
          <primitive object={steelMat} attach="material" />
        </mesh>
      ))}
      {/* Horizontal steel tower bracing */}
      {[2.0, 3.8].map((by, i) => (
        <mesh key={i} position={[2.2, by, -1.5]}>
          <boxGeometry args={[2.3, 0.12, 2.3]} />
          <primitive object={steelMat} attach="material" />
        </mesh>
      ))}
      {/* Riveted Cylindrical Water Tank */}
      <mesh position={[2.2, 6.5, -1.5]} castShadow>
        <cylinderGeometry args={[2.0, 2.0, 2.5, 20]} />
        <meshStandardMaterial color="#E2E8F0" roughness={0.42} metalness={0.35} />
      </mesh>
      <mesh position={[2.2, 7.95, -1.5]} castShadow>
        <coneGeometry args={[2.1, 0.85, 20]} />
        <primitive object={roofMat} attach="material" />
      </mesh>
      {/* Pump operating status ring */}
      <mesh position={[2.2, 6.5, -1.5]}>
        <cylinderGeometry args={[2.03, 2.03, 0.24, 20]} />
        <meshStandardMaterial
          color={isFloodIsolated ? '#DC2626' : isPowered ? '#0891B2' : '#64748B'}
          emissive={isFloodIsolated ? '#DC2626' : isPowered ? '#0891B2' : '#000000'}
          emissiveIntensity={0.45}
        />
      </mesh>
      <ServiceMeterBox position={[-4.25, 1.4, 1.0]} isPowered={isPowered && !isFloodIsolated} />
    </group>
  );
};

// 3. Emergency Resilience Shelter (Clerestory Roof Monitor + Accessibility Ramp)
export const ShelterModel: React.FC<BuildingRenderProps> = ({
  windowEmissive,
  windowIntensity,
}) => {
  const stuccoMat = useMemo(() => getStuccoMaterial('#DED7CA'), []);
  const roofMat = useMemo(() => getCorrugatedIronMaterial('#9A4A1C', 0.42), []);

  return (
    <group>
      <mesh position={[0, 0.15, 0]} receiveShadow>
        <boxGeometry args={[12.8, 0.3, 9.8]} />
        <meshStandardMaterial color="#78716C" roughness={0.92} />
      </mesh>
      <CompoundWallWithGate width={12.6} depth={9.6} wallColor="#CEC5B5" gateWidth={3.4} />
      <mesh position={[0, 1.85, -0.3]} castShadow receiveShadow>
        <boxGeometry args={[10.8, 3.1, 7.2]} />
        <primitive object={stuccoMat} attach="material" />
      </mesh>
      {/* Main corrugated gable-style roof + clerestory monitor */}
      <mesh position={[0, 3.55, -0.3]} castShadow>
        <boxGeometry args={[11.6, 0.28, 8.0]} />
        <primitive object={roofMat} attach="material" />
      </mesh>
      <mesh position={[0, 4.05, -0.3]} castShadow>
        <boxGeometry args={[6.4, 0.7, 3.2]} />
        <primitive object={stuccoMat} attach="material" />
      </mesh>
      <mesh position={[0, 4.5, -0.3]} castShadow>
        <boxGeometry args={[7.0, 0.22, 3.8]} />
        <primitive object={roofMat} attach="material" />
      </mesh>
      {/* Accessibility concrete ramp */}
      <mesh position={[0, 0.22, 3.85]} rotation={[-0.14, 0, 0]} receiveShadow>
        <boxGeometry args={[2.8, 0.24, 1.6]} />
        <meshStandardMaterial color="#9CA3AF" roughness={0.88} />
      </mesh>
      {[-3.2, 3.2].map((wx, i) => (
        <FramedWindow key={i} position={[wx, 1.95, 3.33]} width={2.0} height={1.0} windowEmissive={windowEmissive} windowIntensity={windowIntensity} />
      ))}
      <mesh position={[0, 1.3, 3.33]}>
        <boxGeometry args={[1.5, 2.0, 0.06]} />
        <meshStandardMaterial color="#334155" roughness={0.45} />
      </mesh>
      <ServiceMeterBox position={[-5.45, 1.4, 1.2]} />
    </group>
  );
};

// 4. Kebele Community Centre
export const CommunityCentreModel: React.FC<BuildingRenderProps> = ({
  windowEmissive,
  windowIntensity,
}) => {
  const stuccoMat = useMemo(() => getStuccoMaterial('#D9E0E6'), []);
  const roofMat = useMemo(() => getCorrugatedIronMaterial('#334155', 0.45), []);

  return (
    <group>
      <mesh position={[0, 0.14, 0]} receiveShadow>
        <boxGeometry args={[12.2, 0.28, 9.2]} />
        <meshStandardMaterial color="#64748B" roughness={0.92} />
      </mesh>
      <CompoundWallWithGate width={12.0} depth={9.0} wallColor="#B8C2CC" gateWidth={3.2} />
      <mesh position={[0, 1.85, -0.3]} castShadow receiveShadow>
        <boxGeometry args={[10.2, 3.1, 6.8]} />
        <primitive object={stuccoMat} attach="material" />
      </mesh>
      <mesh position={[0, 3.55, -0.3]} rotation={[0.06, 0, 0]} castShadow>
        <boxGeometry args={[11.0, 0.28, 7.6]} />
        <primitive object={roofMat} attach="material" />
      </mesh>
      {[-2.8, 2.8].map((wx, i) => (
        <FramedWindow key={i} position={[wx, 1.9, 3.13]} width={2.1} height={1.05} windowEmissive={windowEmissive} windowIntensity={windowIntensity} />
      ))}
      <mesh position={[0, 1.25, 3.13]}>
        <boxGeometry args={[1.4, 2.0, 0.06]} />
        <meshStandardMaterial color="#1E293B" roughness={0.5} />
      </mesh>
      <ServiceMeterBox position={[-5.16, 1.4, 1.0]} />
    </group>
  );
};

// 5. Neighborhood Primary School (Two Classroom Wings + Covered Veranda + Rooftop PV + Flagpole)
export const PrimarySchoolModel: React.FC<BuildingRenderProps> = ({
  windowEmissive,
  windowIntensity,
}) => {
  const stuccoMat = useMemo(() => getStuccoMaterial('#E6DFD3'), []);
  const roofMat = useMemo(() => getCorrugatedIronMaterial('#8E3B2E', 0.4), []);
  const pvMat = useMemo(() => getSolarPanelMaterial(true), []);

  return (
    <group>
      <mesh position={[0, 0.12, 0]} receiveShadow>
        <boxGeometry args={[18.2, 0.24, 12.2]} />
        <meshStandardMaterial color="#78716C" roughness={0.94} />
      </mesh>
      <CompoundWallWithGate width={18.0} depth={12.0} wallColor="#CFC5B4" gateWidth={3.6} />

      {/* Main Classroom Wing */}
      <mesh position={[0.4, 1.75, -2.6]} castShadow receiveShadow>
        <boxGeometry args={[15.4, 3.0, 4.8]} />
        <primitive object={stuccoMat} attach="material" />
      </mesh>
      <mesh position={[0.4, 3.42, -2.6]} rotation={[0.1, 0, 0]} castShadow>
        <boxGeometry args={[16.2, 0.26, 5.6]} />
        <primitive object={roofMat} attach="material" />
      </mesh>
      {/* Rooftop PV Array */}
      {[-3.2, 0.6, 4.4].map((px, i) => (
        <mesh key={i} position={[px, 3.68, -2.2]} rotation={[0.18, 0, 0]} castShadow>
          <boxGeometry args={[2.8, 0.08, 2.0]} />
          <primitive object={pvMat} attach="material" />
        </mesh>
      ))}

      {/* Side Wing */}
      <mesh position={[-5.0, 1.75, 2.4]} castShadow receiveShadow>
        <boxGeometry args={[5.2, 3.0, 4.8]} />
        <primitive object={stuccoMat} attach="material" />
      </mesh>
      <mesh position={[-5.0, 3.42, 2.4]} rotation={[0.06, 0, 0]} castShadow>
        <boxGeometry args={[5.8, 0.26, 5.4]} />
        <primitive object={roofMat} attach="material" />
      </mesh>

      {/* Classroom windows */}
      {[-3.6, 0.4, 4.4].map((wx, i) => (
        <FramedWindow key={i} position={[wx, 1.85, -0.17]} width={2.3} height={0.95} windowEmissive={windowEmissive} windowIntensity={windowIntensity} />
      ))}

      {/* Courtyard Flagpole */}
      <mesh position={[3.2, 2.9, 2.4]} castShadow>
        <cylinderGeometry args={[0.05, 0.07, 5.6, 8]} />
        <meshStandardMaterial color="#E2E8F0" metalness={0.65} roughness={0.3} />
      </mesh>
      <ServiceMeterBox position={[-7.35, 1.4, -1.6]} />
    </group>
  );
};

// 6. Marketplace & Micro-Enterprises (Two-Storey Shopfront + Market Stalls + Corrugated Awnings)
export const MarketplaceModel: React.FC<BuildingRenderProps> = ({
  windowEmissive,
  windowIntensity,
}) => {
  const stuccoMat = useMemo(() => getStuccoMaterial('#D9CEBF'), []);
  const roofMat = useMemo(() => getCorrugatedIronMaterial('#475569', 0.45), []);
  const awningBlue = useMemo(() => getCorrugatedIronMaterial('#0369A1', 0.35), []);
  const awningAmber = useMemo(() => getCorrugatedIronMaterial('#B45309', 0.35), []);

  return (
    <group>
      <mesh position={[0, 0.1, 0]} receiveShadow>
        <boxGeometry args={[16.2, 0.2, 12.2]} />
        <meshStandardMaterial color="#57534E" roughness={0.95} />
      </mesh>
      {/* Two-storey Commercial Shopfront Row */}
      <mesh position={[0, 2.4, -3.0]} castShadow receiveShadow>
        <boxGeometry args={[14.2, 4.5, 4.4]} />
        <primitive object={stuccoMat} attach="material" />
      </mesh>
      <mesh position={[0, 4.82, -3.0]} rotation={[0.06, 0, 0]} castShadow>
        <boxGeometry args={[14.8, 0.24, 5.2]} />
        <primitive object={roofMat} attach="material" />
      </mesh>
      {/* Ground floor steel shop roller shutters & upper windows */}
      {[-4.6, 0, 4.6].map((sx, idx) => (
        <React.Fragment key={idx}>
          <mesh position={[sx, 1.15, -0.77]}>
            <boxGeometry args={[3.0, 2.0, 0.08]} />
            <meshStandardMaterial color={idx === 1 ? '#0F766E' : '#334155'} roughness={0.45} metalness={0.5} />
          </mesh>
          <FramedWindow position={[sx, 3.4, -0.77]} width={2.2} height={0.95} windowEmissive={windowEmissive} windowIntensity={windowIntensity} />
        </React.Fragment>
      ))}
      {/* 3 Market Stalls with Corrugated Awnings */}
      {[-4.5, 0, 4.5].map((sx, idx) => (
        <group key={idx} position={[sx, 0.2, 2.7]}>
          <mesh position={[0, 1.05, 0]} castShadow>
            <boxGeometry args={[3.3, 1.9, 3.0]} />
            <meshStandardMaterial color="#A8A29E" roughness={0.88} />
          </mesh>
          <mesh position={[0, 2.25, 0.2]} rotation={[0.16, 0, 0]} castShadow>
            <boxGeometry args={[3.7, 0.14, 3.6]} />
            <primitive object={idx === 1 ? awningAmber : awningBlue} attach="material" />
          </mesh>
          <FramedWindow position={[0, 1.25, 1.53]} width={1.5} height={0.65} windowEmissive={windowEmissive} windowIntensity={windowIntensity} />
        </group>
      ))}
      <ServiceMeterBox position={[-7.16, 1.4, -1.6]} />
    </group>
  );
};

// 7. Ethiopian Urban Residential Compound Cluster (Single-Storey + G+1 Townhouses + Walls & Gates)
export const ResidentialClusterModel: React.FC<{
  windowEmissive: string;
  windowIntensity: number;
  variant: string;
}> = ({ windowEmissive, windowIntensity, variant }) => {
  const isEast = variant === 'bldg_res_east';
  const offsets: { x: number; z: number; twoStorey: boolean }[] = isEast
    ? [
        { x: -3.2, z: -5.2, twoStorey: false },
        { x: 3.2, z: -5.2, twoStorey: true },
        { x: -3.2, z: 5.2, twoStorey: false },
        { x: 3.2, z: 5.2, twoStorey: false },
      ]
    : [
        { x: -5.8, z: -2.6, twoStorey: variant === 'bldg_res_north' },
        { x: 5.8, z: -2.6, twoStorey: false },
        { x: -5.8, z: 2.6, twoStorey: false },
        { x: 5.8, z: 2.6, twoStorey: variant === 'bldg_res_south' },
      ];

  const stuccoVariants = useMemo(
    () => [
      getStuccoMaterial('#DFD3C3'),
      getStuccoMaterial('#D4C3AD'),
      getStuccoMaterial('#CBD5E1'),
      getStuccoMaterial('#DFCBB4'),
    ],
    []
  );
  const roofVariants = useMemo(
    () => [
      getCorrugatedIronMaterial('#7C2D12', 0.42),
      getCorrugatedIronMaterial('#475569', 0.48),
      getCorrugatedIronMaterial('#9A3412', 0.4),
      getCorrugatedIronMaterial('#334155', 0.48),
    ],
    []
  );

  const compW = isEast ? 13.6 : 19.6;
  const compD = isEast ? 17.6 : 11.6;

  return (
    <group>
      {/* Compound ground */}
      <mesh position={[0, 0.08, 0]} receiveShadow>
        <boxGeometry args={[compW, 0.16, compD]} />
        <meshStandardMaterial color="#6D6155" roughness={0.95} />
      </mesh>
      <CompoundWallWithGate width={compW} depth={compD} wallColor="#C6B9A8" gateWidth={2.8} />

      {offsets.map((h, idx) => {
        const wallH = h.twoStorey ? 4.6 : 2.7;
        return (
          <group key={idx} position={[h.x, 0.16, h.z]}>
            <mesh position={[0, wallH / 2, 0]} castShadow receiveShadow>
              <boxGeometry args={[5.2, wallH, 4.0]} />
              <primitive object={stuccoVariants[idx % stuccoVariants.length]} attach="material" />
            </mesh>
            {/* Corrugated pitched roof */}
            <mesh position={[0, wallH + 0.42, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
              <coneGeometry args={[3.95, 1.0, 4]} />
              <primitive object={roofVariants[idx % roofVariants.length]} attach="material" />
            </mesh>
            {/* Ground floor window + timber door */}
            <FramedWindow position={[-1.0, 1.35, 2.02]} width={1.3} height={0.85} windowEmissive={windowEmissive} windowIntensity={windowIntensity} />
            <mesh position={[1.1, 1.05, 2.02]}>
              <boxGeometry args={[0.9, 1.9, 0.06]} />
              <meshStandardMaterial color="#5C4033" roughness={0.75} />
            </mesh>
            {h.twoStorey && (
              <>
                <FramedWindow position={[-1.0, 3.4, 2.02]} width={1.3} height={0.85} windowEmissive={windowEmissive} windowIntensity={windowIntensity} />
                <FramedWindow position={[1.1, 3.4, 2.02]} width={1.2} height={0.85} windowEmissive={windowEmissive} windowIntensity={windowIntensity} />
                {/* Upper balcony rail */}
                <mesh position={[0, 2.45, 2.25]} castShadow>
                  <boxGeometry args={[3.2, 0.12, 0.5]} />
                  <meshStandardMaterial color="#94A3B8" roughness={0.6} />
                </mesh>
              </>
            )}
            {/* Rooftop water tank on two-storey houses */}
            {h.twoStorey && (
              <mesh position={[1.6, wallH + 0.7, -1.0]} castShadow>
                <cylinderGeometry args={[0.45, 0.45, 0.9, 12]} />
                <meshStandardMaterial color="#0369A1" roughness={0.45} />
              </mesh>
            )}
            <ServiceMeterBox position={[-2.65, 1.25, 1.0]} />
          </group>
        );
      })}
    </group>
  );
};
