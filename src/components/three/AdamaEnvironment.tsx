import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Line } from '@react-three/drei';
import { ImportedGeoFeature } from '../../types/microgrid';
import {
  getAsphaltMaterial,
  getCobblestoneRoadMaterial,
  getConcreteSidewalkMaterial,
  getCopperMaterial,
  getLateriteSoilMaterial,
  getUnpavedLateriteMaterial,
} from './proceduralMaterials';

export function terrainHeightAt(x: number, z: number): number {
  const dx = Math.max(0, Math.abs(x) - 74);
  const dz = Math.max(0, Math.abs(z) - 62);
  const dist = Math.hypot(dx, dz);
  if (dist <= 0) return 0;
  // Undulating Ethiopian Rift-Valley foothills surrounding the urban kebele basin
  const slope = Math.min(1, dist / 108);
  const ridge =
    Math.sin(x * 0.042 + 0.6) * Math.cos(z * 0.038 - 0.3) * 3.4 +
    Math.sin((x + z) * 0.024) * 2.6;
  const northLift = z < -62 ? Math.min(11, (-z - 62) * 0.11) : 0;
  const eastDrop = x > 48 && Math.abs(z) < 52 ? -0.25 : 0;
  return Math.max(-0.5, slope * slope * 12.5 + ridge * slope + northLift * slope + eastDrop);
}

const _dummy = new THREE.Object3D();
const _color = new THREE.Color();

interface AdamaEnvironmentProps {
  floodActive: boolean;
  importedFeatures: ImportedGeoFeature[];
  showActualGisLayer: boolean;
  isNight: boolean;
  streetLightsPowered: boolean;
  isPlaying: boolean;
  speedMult: number;
  undergroundView: boolean;
  showBuildings: boolean;
  showTerrain: boolean;
}

export const AdamaEnvironment: React.FC<AdamaEnvironmentProps> = ({
  floodActive,
  importedFeatures,
  showActualGisLayer,
  isNight,
  streetLightsPowered,
  isPlaying,
  speedMult,
  undergroundView,
  showBuildings,
  showTerrain,
}) => {
  const lateriteMat = useMemo(() => {
    const base = getLateriteSoilMaterial().clone();
    base.vertexColors = true;
    return base;
  }, []);
  const asphaltMainEW = useMemo(() => getAsphaltMaterial(26, 2), []);
  const asphaltMainNS = useMemo(() => getAsphaltMaterial(22, 2), []);
  const cobbleEW = useMemo(() => getCobblestoneRoadMaterial(18, 1), []);
  const cobbleNS = useMemo(() => getCobblestoneRoadMaterial(16, 1), []);
  const unpavedMat = useMemo(() => getUnpavedLateriteMaterial(), []);
  const sidewalkMat = useMemo(() => getConcreteSidewalkMaterial(), []);
  const copperMat = useMemo(() => getCopperMaterial(), []);

  // Subdivided Rift-Valley terrain geometry with vertex coloring
  const terrainGeo = useMemo(() => {
    const geo = new THREE.PlaneGeometry(360, 360, 76, 76);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position as THREE.BufferAttribute;
    const colors = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vz = pos.getZ(i);
      const vy = terrainHeightAt(vx, vz);
      pos.setY(i, vy);

      const hFactor = Math.min(1, Math.max(0, vy / 18));
      _color.setRGB(
        0.92 - hFactor * 0.16,
        0.88 - hFactor * 0.04,
        0.78 - hFactor * 0.13
      );
      colors[i * 3] = _color.r;
      colors[i * 3 + 1] = _color.g;
      colors[i * 3 + 2] = _color.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    return geo;
  }, []);

  useEffect(() => {
    lateriteMat.transparent = undergroundView;
    lateriteMat.opacity = undergroundView ? 0.2 : 1;
    lateriteMat.depthWrite = !undergroundView;
    lateriteMat.needsUpdate = true;
  }, [lateriteMat, undergroundView]);

  useEffect(() => {
    return () => {
      terrainGeo.dispose();
      lateriteMat.dispose();
    };
  }, [terrainGeo, lateriteMat]);

  // 1. Instanced Acacia & Eucalyptus Trees + Landscaping Shrubs + Basalt Rocks
  const trunkRef = useRef<THREE.InstancedMesh>(null);
  const canopyLowerRef = useRef<THREE.InstancedMesh>(null);
  const canopyTopRef = useRef<THREE.InstancedMesh>(null);
  const shrubRef = useRef<THREE.InstancedMesh>(null);
  const rockRef = useRef<THREE.InstancedMesh>(null);

  const treeCoords = useMemo<[number, number, number][]>(
    () => [
      [-28, 0, -5.8], [-7.5, 0, -5.8], [7.5, 0, -5.8], [26, 0, -5.8],
      [-28, 0, 5.8], [26, 0, 5.8], [-5.8, 0, -25], [5.8, 0, -25],
      [-5.8, 0, 25], [5.8, 0, 25], [-47, 0, -6.2], [-47, 0, 6.2],
      [47, 0, 8], [25, 0, 31], [-27, 0, -31], [-27, 0, 31],
      [-58, 0, 34], [56, 0, -28], [58, 0, 26], [-64, 0, -38],
      [62, 0, -45], [64, 0, 42], [-58, 0, 46], [2, 0, -47],
      [-68, 0, 12], [-72, 0, -10], [66, 0, -14], [68, 0, 14],
      [-38, 0, -48], [18, 0, -48], [28, 0, 46], [-38, 0, 48],
      [76, 0, -28], [-78, 0, 28], [78, 0, 32], [-76, 0, -34],
    ],
    []
  );

  const shrubCoords = useMemo<[number, number][]>(
    () => [
      [-22, -5.6], [-12, -5.6], [12, -5.6], [22, -5.6], [34, -5.6],
      [-22, 5.6], [12, 5.6], [34, 5.6], [-5.6, -15], [5.6, -15],
      [-5.6, 15], [5.6, 15], [-34, -29.8], [22, -29.8], [-34, 29.8],
      [22, 29.8], [-46, 10], [-25, 11], [12, -22], [29, 25],
    ],
    []
  );

  const rockCoords = useMemo<[number, number, number][]>(
    () => [
      [-68, 0, -64], [-42, 0, -72], [18, 0, -68], [66, 0, -62],
      [76, 0, -18], [74, 0, 24], [-74, 0, 22], [-70, 0, 62],
      [28, 0, 66], [-24, 0, 68], [56, 0, 56], [-72, 0, -14],
    ],
    []
  );

  useEffect(() => {
    if (trunkRef.current && canopyLowerRef.current && canopyTopRef.current) {
      treeCoords.forEach(([tx, , tz], i) => {
        const ty = terrainHeightAt(tx, tz);
        const s = 0.85 + ((i * 17) % 11) * 0.032;
        _dummy.rotation.set(0, (i * 1.1) % Math.PI, 0);
        _dummy.position.set(tx, ty + 1.55 * s, tz);
        _dummy.scale.set(s, s, s);
        _dummy.updateMatrix();
        trunkRef.current!.setMatrixAt(i, _dummy.matrix);

        _dummy.position.set(tx, ty + 3.25 * s, tz);
        _dummy.scale.set(1.48 * s, 0.56 * s, 1.38 * s);
        _dummy.updateMatrix();
        canopyLowerRef.current!.setMatrixAt(i, _dummy.matrix);

        _dummy.position.set(tx + 0.35 * s, ty + 3.82 * s, tz - 0.25 * s);
        _dummy.scale.set(1.08 * s, 0.45 * s, 1.02 * s);
        _dummy.updateMatrix();
        canopyTopRef.current!.setMatrixAt(i, _dummy.matrix);
      });
      trunkRef.current.instanceMatrix.needsUpdate = true;
      canopyLowerRef.current.instanceMatrix.needsUpdate = true;
      canopyTopRef.current.instanceMatrix.needsUpdate = true;
    }

    if (shrubRef.current) {
      shrubCoords.forEach(([sx, sz], i) => {
        const sy = terrainHeightAt(sx, sz);
        const sc = 0.75 + (i % 4) * 0.16;
        _dummy.rotation.set(0, i * 0.8, 0);
        _dummy.position.set(sx, sy + 0.42 * sc, sz);
        _dummy.scale.set(sc * 1.25, sc * 0.85, sc);
        _dummy.updateMatrix();
        shrubRef.current!.setMatrixAt(i, _dummy.matrix);
      });
      shrubRef.current.instanceMatrix.needsUpdate = true;
    }

    if (rockRef.current) {
      rockCoords.forEach(([rx, , rz], i) => {
        const ry = terrainHeightAt(rx, rz);
        const sc = 1.0 + (i % 3) * 0.55;
        _dummy.rotation.set(0.2 * i, i * 1.2, 0.1 * i);
        _dummy.position.set(rx, ry + 0.32 * sc, rz);
        _dummy.scale.set(sc * 1.4, sc * 0.75, sc * 1.1);
        _dummy.updateMatrix();
        rockRef.current!.setMatrixAt(i, _dummy.matrix);
      });
      rockRef.current.instanceMatrix.needsUpdate = true;
    }
  }, [treeCoords, shrubCoords, rockCoords]);

  // 2. Instanced Streetlights along Main Asphalt Avenues
  const poleLightCoords = useMemo<[number, number, number][]>(
    () => [
      [-52, -4.3, 0], [-38, -4.3, 0], [-22, -4.3, 0], [-6, -4.3, 0],
      [8, -4.3, 0], [22, -4.3, 0], [36, -4.3, 0], [48, -4.3, 0],
      [-4.3, -44, Math.PI / 2], [-4.3, -24, Math.PI / 2], [-4.3, 14, Math.PI / 2], [-4.3, 34, Math.PI / 2],
    ],
    []
  );
  const streetPoleRef = useRef<THREE.InstancedMesh>(null);
  const streetArmRef = useRef<THREE.InstancedMesh>(null);
  const streetHeadRef = useRef<THREE.InstancedMesh>(null);

  useEffect(() => {
    if (!streetPoleRef.current || !streetArmRef.current || !streetHeadRef.current) return;
    poleLightCoords.forEach(([lx, lz, rotY], i) => {
      _dummy.rotation.set(0, rotY, 0);
      _dummy.position.set(lx, 2.9, lz);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      streetPoleRef.current!.setMatrixAt(i, _dummy.matrix);

      const armOffX = Math.sin(rotY) * 0.65;
      const armOffZ = Math.cos(rotY) * 0.65;
      _dummy.position.set(lx + armOffX, 5.65, lz + armOffZ);
      _dummy.updateMatrix();
      streetArmRef.current!.setMatrixAt(i, _dummy.matrix);

      _dummy.position.set(lx + armOffX * 1.65, 5.55, lz + armOffZ * 1.65);
      _dummy.updateMatrix();
      streetHeadRef.current!.setMatrixAt(i, _dummy.matrix);
    });
    streetPoleRef.current.instanceMatrix.needsUpdate = true;
    streetArmRef.current.instanceMatrix.needsUpdate = true;
    streetHeadRef.current.instanceMatrix.needsUpdate = true;
  }, [poleLightCoords]);

  // 3. Distant Outer-Kebele Neighborhood Context (52 continuous urban buildings on perimeter)
  const distantHousesRef = useRef<THREE.InstancedMesh>(null);
  const distantRoofsRef = useRef<THREE.InstancedMesh>(null);
  const distantData = useMemo(() => {
    const pts: { x: number; z: number; w: number; h: number; d: number; rot: number; color: string }[] = [];
    const wallColors = ['#D6C7B2', '#C9B9A6', '#D4D8DD', '#DECAB2', '#CBD5E1'];
    for (let i = 0; i < 52; i++) {
      const angle = (i / 52) * Math.PI * 2;
      const ring = i % 2 === 0 ? 84 : 108;
      const radius = ring + ((i * 17) % 18);
      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius * 0.84;
      pts.push({
        x,
        z,
        w: 4.8 + (i % 4) * 1.3,
        h: 2.8 + (i % 3) * 1.4,
        d: 4.2 + ((i + 1) % 3) * 1.1,
        rot: angle + (i % 2) * 0.35,
        color: wallColors[i % wallColors.length],
      });
    }
    return pts;
  }, []);

  useEffect(() => {
    if (!distantHousesRef.current || !distantRoofsRef.current) return;
    distantData.forEach((b, i) => {
      const y = terrainHeightAt(b.x, b.z);
      _dummy.rotation.set(0, b.rot, 0);
      _dummy.position.set(b.x, y + b.h / 2, b.z);
      _dummy.scale.set(b.w, b.h, b.d);
      _dummy.updateMatrix();
      distantHousesRef.current!.setMatrixAt(i, _dummy.matrix);
      _color.set(b.color);
      distantHousesRef.current!.setColorAt(i, _color);

      _dummy.position.set(b.x, y + b.h + 0.22, b.z);
      _dummy.scale.set(b.w + 0.45, 0.32, b.d + 0.45);
      _dummy.updateMatrix();
      distantRoofsRef.current!.setMatrixAt(i, _dummy.matrix);
    });
    distantHousesRef.current.instanceMatrix.needsUpdate = true;
    if (distantHousesRef.current.instanceColor) {
      distantHousesRef.current.instanceColor.needsUpdate = true;
    }
    distantRoofsRef.current.instanceMatrix.needsUpdate = true;
  }, [distantData]);

  // 4. Animated Ethiopian Vehicles (Minibus Taxis, Bajajs, Pickups) & Pedestrians
  const vehicleBodyRef = useRef<THREE.InstancedMesh>(null);
  const vehicleCabinRef = useRef<THREE.InstancedMesh>(null);
  const pedBodyRef = useRef<THREE.InstancedMesh>(null);
  const pedHeadRef = useRef<THREE.InstancedMesh>(null);

  const vehicles = useMemo(
    () => [
      { axis: 'x' as const, laneOffset: -1.75, speed: 5.5, phase: 0, color: '#1D4ED8', length: 4.2 },
      { axis: 'x' as const, laneOffset: 1.75, speed: -4.8, phase: 42, color: '#0284C7', length: 2.35 },
      { axis: 'x' as const, laneOffset: -1.75, speed: 5.2, phase: 78, color: '#E2E8F0', length: 4.5 },
      { axis: 'z' as const, laneOffset: -1.75, speed: 4.6, phase: 15, color: '#1D4ED8', length: 4.2 },
      { axis: 'z' as const, laneOffset: 1.75, speed: -4.2, phase: 62, color: '#0284C7', length: 2.35 },
      { axis: 'z' as const, laneOffset: -1.75, speed: 4.9, phase: 95, color: '#0F766E', length: 3.9 },
    ],
    []
  );

  const pedestrians = useMemo(
    () => [
      { axis: 'x' as const, side: 4.6, speed: 1.15, phase: 12, shirt: '#B45309' },
      { axis: 'x' as const, side: -4.6, speed: -1.05, phase: 48, shirt: '#0F766E' },
      { axis: 'x' as const, side: 4.9, speed: 0.95, phase: 78, shirt: '#E2E8F0' },
      { axis: 'z' as const, side: 4.6, speed: 1.1, phase: 22, shirt: '#9A3412' },
      { axis: 'z' as const, side: -4.6, speed: -1.0, phase: 58, shirt: '#1E40AF' },
      { axis: 'z' as const, side: 4.8, speed: 0.92, phase: 86, shirt: '#CA8A04' },
      { axis: 'x' as const, side: -4.8, speed: 1.02, phase: 32, shirt: '#7C2D12' },
      { axis: 'z' as const, side: -4.8, speed: -0.96, phase: 72, shirt: '#047857' },
    ],
    []
  );

  const animTimeRef = useRef(0);

  useEffect(() => {
    if (!vehicleBodyRef.current || !vehicleCabinRef.current) return;
    vehicles.forEach((v, i) => {
      _color.set(v.color);
      vehicleBodyRef.current!.setColorAt(i, _color);
    });
    if (vehicleBodyRef.current.instanceColor) {
      vehicleBodyRef.current.instanceColor.needsUpdate = true;
    }
    if (pedBodyRef.current) {
      pedestrians.forEach((p, i) => {
        _color.set(p.shirt);
        pedBodyRef.current!.setColorAt(i, _color);
      });
      if (pedBodyRef.current.instanceColor) {
        pedBodyRef.current.instanceColor.needsUpdate = true;
      }
    }
  }, [vehicles, pedestrians]);

  const updateActors = (t: number) => {
    if (vehicleBodyRef.current && vehicleCabinRef.current) {
      vehicles.forEach((v, i) => {
        const span = 128;
        const raw = ((v.phase + t * v.speed) % span + span) % span - span / 2;
        const vx = v.axis === 'x' ? raw : v.laneOffset;
        const vz = v.axis === 'z' ? raw : v.laneOffset;
        const rot = v.axis === 'x' ? (v.speed > 0 ? 0 : Math.PI) : v.speed > 0 ? -Math.PI / 2 : Math.PI / 2;

        _dummy.rotation.set(0, rot, 0);
        _dummy.position.set(vx, 0.56, vz);
        _dummy.scale.set(v.length, 0.72, 1.55);
        _dummy.updateMatrix();
        vehicleBodyRef.current!.setMatrixAt(i, _dummy.matrix);

        _dummy.position.set(vx, 1.12, vz);
        _dummy.scale.set(v.length * 0.65, 0.55, 1.38);
        _dummy.updateMatrix();
        vehicleCabinRef.current!.setMatrixAt(i, _dummy.matrix);
      });
      vehicleBodyRef.current.instanceMatrix.needsUpdate = true;
      vehicleCabinRef.current.instanceMatrix.needsUpdate = true;
    }

    if (pedBodyRef.current && pedHeadRef.current) {
      pedestrians.forEach((p, i) => {
        const span = 104;
        const raw = ((p.phase + t * p.speed) % span + span) % span - span / 2;
        const px = p.axis === 'x' ? raw : p.side;
        const pz = p.axis === 'z' ? raw : p.side;
        const bob = Math.abs(Math.sin(t * 5 + i)) * 0.04;

        _dummy.rotation.set(0, 0, 0);
        _dummy.position.set(px, 0.75 + bob, pz);
        _dummy.scale.set(0.36, 1.15, 0.24);
        _dummy.updateMatrix();
        pedBodyRef.current!.setMatrixAt(i, _dummy.matrix);

        _dummy.position.set(px, 1.52 + bob, pz);
        _dummy.scale.set(0.24, 0.24, 0.24);
        _dummy.updateMatrix();
        pedHeadRef.current!.setMatrixAt(i, _dummy.matrix);
      });
      pedBodyRef.current.instanceMatrix.needsUpdate = true;
      pedHeadRef.current.instanceMatrix.needsUpdate = true;
    }
  };

  useEffect(() => {
    updateActors(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useFrame((_, delta) => {
    if (!isPlaying) return;
    animTimeRef.current += Math.min(delta, 0.05) * Math.min(speedMult, 2.5);
    updateActors(animTimeRef.current);
  });

  // Underground XLPE armored cable trenches & drainage culvert paths
  const undergroundCables: { points: [number, number, number][]; color: string }[] = [
    { points: [[-31, -0.7, 22], [-20, -0.7, 18]], color: '#F59E0B' },
    { points: [[-20, -0.7, 18], [-14, -0.7, 10]], color: '#06B6D4' },
    { points: [[42, -0.7, -44], [26, -0.7, -26], [-14, -0.7, 10]], color: '#34D399' },
    { points: [[-38, -0.7, -22], [-30, -0.7, -14], [-14, -0.7, 10]], color: '#3B82F6' },
    { points: [[-14, -0.7, 10], [-16, -0.7, -16]], color: '#10B981' },
    { points: [[-14, -0.7, 10], [9, -0.7, 8]], color: '#22D3EE' },
  ];

  return (
    <group>
      {/* Rift-Valley Natural Terrain (Translucent X-Ray surface in Underground view; dark reference grid when Terrain is Off) */}
      {showTerrain && !undergroundView && (
        <mesh geometry={terrainGeo} receiveShadow>
          <primitive object={lateriteMat} attach="material" />
        </mesh>
      )}
      {undergroundView && (
        <>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
            <planeGeometry args={[160, 140]} />
            <meshBasicMaterial color="#0F172A" transparent opacity={0.34} depthWrite={false} />
          </mesh>
          <gridHelper args={[150, 30, '#334155', '#1E293B']} position={[0, 0.02, 0]} />
        </>
      )}
      {!showTerrain && !undergroundView && (
        <gridHelper args={[150, 30, '#334155', '#1E293B']} position={[0, -0.01, 0]} />
      )}

      {/* Main Connected Roads, Cobblestone Loop, Sidewalks & Drainage */}
      <group visible={showTerrain && !undergroundView}>
        {/* Main East-West Asphalt Boulevard */}
        <mesh position={[0, 0.03, 0]} receiveShadow>
          <boxGeometry args={[152, 0.05, 7.4]} />
          <primitive object={asphaltMainEW} attach="material" />
        </mesh>
        {/* Main North-South Asphalt Avenue */}
        <mesh position={[0, 0.035, 0]} receiveShadow>
          <boxGeometry args={[7.4, 0.05, 124]} />
          <primitive object={asphaltMainNS} attach="material" />
        </mesh>

        {/* Concrete Raised Sidewalks & Kerbs */}
        {[
          [-38, 4.6, 62, 1.9], [38, 4.6, 62, 1.9],
          [-38, -4.6, 62, 1.9], [38, -4.6, 62, 1.9],
          [4.6, -34, 1.9, 52], [-4.6, -34, 1.9, 52],
          [4.6, 34, 1.9, 52], [-4.6, 34, 1.9, 52],
        ].map(([sx, sz, sw, sd], idx) => (
          <mesh key={idx} position={[sx, 0.1, sz]} receiveShadow>
            <boxGeometry args={[sw, 0.16, sd]} />
            <primitive object={sidewalkMat} attach="material" />
          </mesh>
        ))}

        {/* Dashed Road Centerlines & Crosswalks */}
        {Array.from({ length: 18 }).map((_, idx) => {
          const mx = -66 + idx * 7.8;
          if (Math.abs(mx) < 6) return null;
          return (
            <mesh key={`ew_${idx}`} position={[mx, 0.065, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[3.4, 0.18]} />
              <meshBasicMaterial color="#E2E8F0" polygonOffset polygonOffsetFactor={-1} />
            </mesh>
          );
        })}
        {Array.from({ length: 14 }).map((_, idx) => {
          const mz = -52 + idx * 8.0;
          if (Math.abs(mz) < 6) return null;
          return (
            <mesh key={`ns_${idx}`} position={[0, 0.068, mz]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[0.18, 3.4]} />
              <meshBasicMaterial color="#E2E8F0" polygonOffset polygonOffsetFactor={-1} />
            </mesh>
          );
        })}
        {[-2.4, -1.2, 0, 1.2, 2.4].map((o, idx) => (
          <React.Fragment key={`cw_${idx}`}>
            <mesh position={[o, 0.07, 4.9]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[0.55, 2.0]} />
              <meshBasicMaterial color="#F8FAFC" polygonOffset polygonOffsetFactor={-2} />
            </mesh>
            <mesh position={[o, 0.07, -4.9]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[0.55, 2.0]} />
              <meshBasicMaterial color="#F8FAFC" polygonOffset polygonOffsetFactor={-2} />
            </mesh>
          </React.Fragment>
        ))}

        {/* Connected Secondary Ethiopian Basalt Cobblestone (Kobelstone) Ring Road */}
        <mesh position={[0, 0.025, -28]} receiveShadow>
          <boxGeometry args={[112, 0.04, 4.6]} />
          <primitive object={cobbleEW} attach="material" />
        </mesh>
        <mesh position={[0, 0.025, 28]} receiveShadow>
          <boxGeometry args={[112, 0.04, 4.6]} />
          <primitive object={cobbleEW} attach="material" />
        </mesh>
        <mesh position={[-28, 0.025, 0]} receiveShadow>
          <boxGeometry args={[4.6, 0.04, 96]} />
          <primitive object={cobbleNS} attach="material" />
        </mesh>
        <mesh position={[28, 0.025, 0]} receiveShadow>
          <boxGeometry args={[4.6, 0.04, 96]} />
          <primitive object={cobbleNS} attach="material" />
        </mesh>

        {/* Unpaved Laterite Compound & Maintenance Access Tracks */}
        <mesh position={[-44, 0.02, -16]} receiveShadow>
          <boxGeometry args={[28, 0.03, 3.2]} />
          <primitive object={unpavedMat} attach="material" />
        </mesh>
        <mesh position={[-14, 0.02, -33]} receiveShadow>
          <boxGeometry args={[3.2, 0.03, 10]} />
          <primitive object={unpavedMat} attach="material" />
        </mesh>
        <mesh position={[-14, 0.02, 33]} receiveShadow>
          <boxGeometry args={[3.2, 0.03, 10]} />
          <primitive object={unpavedMat} attach="material" />
        </mesh>
        <mesh position={[35, 0.02, -4]} receiveShadow>
          <boxGeometry args={[12, 0.03, 3.2]} />
          <primitive object={unpavedMat} attach="material" />
        </mesh>
        {/* Wind Turbine Service Access Road from Northern Cobblestone Loop */}
        <mesh position={[35, 0.02, -36]} rotation={[0, -0.72, 0]} receiveShadow>
          <boxGeometry args={[3.4, 0.03, 22]} />
          <primitive object={unpavedMat} attach="material" />
        </mesh>

        {/* Eastern Storm Drainage Channel with Concrete Embankments & Road Culvert Bridge */}
        <group position={[51, 0, 0]}>
          <mesh position={[0, -0.22, 0]} receiveShadow>
            <boxGeometry args={[5.4, 0.08, 120]} />
            <meshStandardMaterial color="#374151" roughness={0.92} />
          </mesh>
          <mesh position={[-2.9, -0.04, 0]} receiveShadow>
            <boxGeometry args={[0.45, 0.44, 120]} />
            <meshStandardMaterial color="#9CA3AF" roughness={0.85} />
          </mesh>
          <mesh position={[2.9, -0.04, 0]} receiveShadow>
            <boxGeometry args={[0.45, 0.44, 120]} />
            <meshStandardMaterial color="#9CA3AF" roughness={0.85} />
          </mesh>
          <mesh position={[0, 0.06, 0]} receiveShadow>
            <boxGeometry args={[6.8, 0.16, 7.8]} />
            <primitive object={sidewalkMat} attach="material" />
          </mesh>
        </group>

        {/* Road Safety Signs at Main Junction */}
        {[
          [-5.2, 5.2],
          [5.2, -5.2],
        ].map(([sx, sz], idx) => (
          <group key={idx} position={[sx, 0, sz]}>
            <mesh position={[0, 1.2, 0]} castShadow>
              <cylinderGeometry args={[0.04, 0.04, 2.4, 6]} />
              <meshStandardMaterial color="#94A3B8" metalness={0.7} roughness={0.3} />
            </mesh>
            <mesh position={[0, 2.25, 0]} castShadow>
              <boxGeometry args={[0.55, 0.55, 0.04]} />
              <meshStandardMaterial color="#DC2626" roughness={0.4} />
            </mesh>
          </group>
        ))}
      </group>

      {/* Scenario G: Floodwater Inundation Sheet over Eastern Drainage Corridor */}
      {floodActive && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[37, 0.34, 4]}>
          <planeGeometry args={[44, 96]} />
          <meshStandardMaterial
            color="#0284C7"
            emissive="#075985"
            emissiveIntensity={0.22}
            transparent
            opacity={0.52}
            roughness={0.12}
            metalness={0.35}
          />
        </mesh>
      )}

      {/* Underground View: Buried XLPE Armored Cable Trenches, Copper Earthing Grids & Culvert Pipe */}
      <group visible={undergroundView}>
        {undergroundCables.map((cable, idx) => (
          <React.Fragment key={idx}>
            <Line points={cable.points} color={cable.color} lineWidth={5.5} />
            {cable.points.map((pt, pi) => (
              <mesh key={pi} position={[pt[0], -0.45, pt[2]]}>
                <cylinderGeometry args={[0.24, 0.24, 0.7, 10]} />
                <meshStandardMaterial color={cable.color} emissive={cable.color} emissiveIntensity={0.45} />
              </mesh>
            ))}
          </React.Fragment>
        ))}
        {/* Copper earthing mesh beneath Substation, Main Tx, Wind Turbine, & Control Station */}
        {[
          [-56, -0.45, -22, 11, 11],
          [-38, -0.45, -22, 5.2, 5.2],
          [42, -0.45, -44, 6.5, 6.5],
          [-14, -0.45, 10, 7.5, 6.5],
        ].map(([ex, ey, ez, ew, ed], idx) => (
          <mesh key={idx} position={[ex, ey, ez]}>
            <boxGeometry args={[ew, 0.14, ed]} />
            <primitive object={copperMat} attach="material" />
          </mesh>
        ))}
        {/* Underground Stormwater Concrete Culvert Conduit */}
        <mesh position={[51, -0.8, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.9, 0.9, 118, 12]} />
          <meshStandardMaterial color="#64748B" roughness={0.85} />
        </mesh>
      </group>

      {/* Instanced Ethiopian Acacia & Eucalyptus Trees + Roadside Shrubs + Basalt Rocks */}
      <group visible={showTerrain && showBuildings && !undergroundView}>
        <instancedMesh ref={trunkRef} args={[undefined, undefined, treeCoords.length]} castShadow>
          <cylinderGeometry args={[0.14, 0.24, 3.1, 7]} />
          <meshStandardMaterial color="#5A4231" roughness={0.92} />
        </instancedMesh>
        <instancedMesh ref={canopyLowerRef} args={[undefined, undefined, treeCoords.length]} castShadow>
          <dodecahedronGeometry args={[1.65, 1]} />
          <meshStandardMaterial color="#3F6236" roughness={0.86} />
        </instancedMesh>
        <instancedMesh ref={canopyTopRef} args={[undefined, undefined, treeCoords.length]} castShadow>
          <dodecahedronGeometry args={[1.35, 1]} />
          <meshStandardMaterial color="#4D7340" roughness={0.84} />
        </instancedMesh>
        <instancedMesh ref={shrubRef} args={[undefined, undefined, shrubCoords.length]} castShadow>
          <dodecahedronGeometry args={[0.75, 1]} />
          <meshStandardMaterial color="#4B723E" roughness={0.88} />
        </instancedMesh>
        <instancedMesh ref={rockRef} args={[undefined, undefined, rockCoords.length]} castShadow receiveShadow>
          <dodecahedronGeometry args={[0.95, 0]} />
          <meshStandardMaterial color="#57534E" roughness={0.94} />
        </instancedMesh>
      </group>

      {/* Instanced Streetlights */}
      <group visible={showTerrain && !undergroundView}>
        <instancedMesh ref={streetPoleRef} args={[undefined, undefined, poleLightCoords.length]} castShadow>
          <cylinderGeometry args={[0.07, 0.11, 5.8, 8]} />
          <meshStandardMaterial color="#64748B" metalness={0.65} roughness={0.35} />
        </instancedMesh>
        <instancedMesh ref={streetArmRef} args={[undefined, undefined, poleLightCoords.length]}>
          <boxGeometry args={[0.08, 0.08, 1.3]} />
          <meshStandardMaterial color="#94A3B8" metalness={0.7} roughness={0.3} />
        </instancedMesh>
        <instancedMesh ref={streetHeadRef} args={[undefined, undefined, poleLightCoords.length]}>
          <boxGeometry args={[0.32, 0.12, 0.45]} />
          <meshStandardMaterial
            color={isNight && streetLightsPowered ? '#FEF08A' : '#CBD5E1'}
            emissive={isNight && streetLightsPowered ? '#FBBF24' : '#000000'}
            emissiveIntensity={isNight && streetLightsPowered ? 1.8 : 0}
            roughness={0.3}
          />
        </instancedMesh>
      </group>

      {/* Distant Outer-Kebele Continuous Neighborhood Context */}
      <group visible={showTerrain && showBuildings && !undergroundView}>
        <instancedMesh ref={distantHousesRef} args={[undefined, undefined, distantData.length]} receiveShadow>
          <boxGeometry args={[1, 1, 1]} />
          <meshStandardMaterial color="#FFFFFF" roughness={0.88} />
        </instancedMesh>
        <instancedMesh ref={distantRoofsRef} args={[undefined, undefined, distantData.length]}>
          <boxGeometry args={[1, 1, 1]} />
          <meshStandardMaterial color="#64748B" roughness={0.55} metalness={0.35} />
        </instancedMesh>
      </group>

      {/* Animated Ethiopian Urban Vehicles & Pedestrians */}
      <group visible={showTerrain && showBuildings && !undergroundView}>
        <instancedMesh ref={vehicleBodyRef} args={[undefined, undefined, vehicles.length]} castShadow>
          <boxGeometry args={[1, 1, 1]} />
          <meshStandardMaterial color="#FFFFFF" roughness={0.4} metalness={0.35} />
        </instancedMesh>
        <instancedMesh ref={vehicleCabinRef} args={[undefined, undefined, vehicles.length]} castShadow>
          <boxGeometry args={[1, 1, 1]} />
          <meshStandardMaterial color="#E2E8F0" roughness={0.35} metalness={0.25} />
        </instancedMesh>
        <instancedMesh ref={pedBodyRef} args={[undefined, undefined, pedestrians.length]} castShadow>
          <boxGeometry args={[1, 1, 1]} />
          <meshStandardMaterial color="#FFFFFF" roughness={0.85} />
        </instancedMesh>
        <instancedMesh ref={pedHeadRef} args={[undefined, undefined, pedestrians.length]}>
          <sphereGeometry args={[0.5, 8, 8]} />
          <meshStandardMaterial color="#5C3A28" roughness={0.8} />
        </instancedMesh>
      </group>

      {/* Imported QGIS / Actual GeoJSON Overlay */}
      {showActualGisLayer &&
        importedFeatures.map((feat) => {
          if (feat.polygonCoords.length < 2) return null;
          if (feat.featureType === 'road' || feat.featureType === 'boundary') {
            const pts = feat.polygonCoords.map(([px, pz]) => [px, 0.16, pz] as [number, number, number]);
            return (
              <Line
                key={feat.id}
                points={pts}
                color={feat.featureType === 'boundary' ? '#10B981' : '#34D399'}
                lineWidth={feat.featureType === 'boundary' ? 2.5 : 3.5}
                dashed={feat.featureType === 'boundary'}
              />
            );
          }
          const xs = feat.polygonCoords.map((p) => p[0]);
          const zs = feat.polygonCoords.map((p) => p[1]);
          const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
          const cz = (Math.min(...zs) + Math.max(...zs)) / 2;
          const bw = Math.max(2, Math.max(...xs) - Math.min(...xs));
          const bd = Math.max(2, Math.max(...zs) - Math.min(...zs));
          return (
            <mesh key={feat.id} position={[cx, feat.heightM / 2 + 0.05, cz]}>
              <boxGeometry args={[bw, feat.heightM, bd]} />
              <meshStandardMaterial color="#10B981" transparent opacity={0.38} roughness={0.4} />
            </mesh>
          );
        })}
    </group>
  );
};
