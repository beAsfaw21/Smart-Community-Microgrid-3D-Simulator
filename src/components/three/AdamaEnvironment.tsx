import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Line } from '@react-three/drei';
import { ImportedGeoFeature } from '../../types/microgrid';
import {
  SITE_DIMENSIONS,
  UNDERGROUND_CABLE_TRENCHES,
  terrainHeightAt,
} from '../../engine/spatialLayout';
import {
  getAsphaltMaterial,
  getCobblestoneRoadMaterial,
  getConcreteSidewalkMaterial,
  getCopperMaterial,
  getLateriteSoilMaterial,
  getUnpavedLateriteMaterial,
} from './proceduralMaterials';

export { terrainHeightAt };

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
  const asphaltMainEW = useMemo(() => getAsphaltMaterial(56, 2), []);
  const asphaltMainNS = useMemo(() => getAsphaltMaterial(44, 2), []);
  const cobbleEW = useMemo(() => getCobblestoneRoadMaterial(28, 1), []);
  const cobbleNS = useMemo(() => getCobblestoneRoadMaterial(30, 1), []);
  const unpavedMat = useMemo(() => getUnpavedLateriteMaterial(), []);
  const sidewalkMat = useMemo(() => getConcreteSidewalkMaterial(), []);
  const copperMat = useMemo(() => getCopperMaterial(), []);

  // Expanded 720m x 720m Rift-Valley terrain geometry with graded flat basin & foothills
  const terrainGeo = useMemo(() => {
    const span = SITE_DIMENSIONS.terrainSpanM;
    const geo = new THREE.PlaneGeometry(span, span, 88, 88);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position as THREE.BufferAttribute;
    const colors = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vz = pos.getZ(i);
      const vy = terrainHeightAt(vx, vz);
      pos.setY(i, vy);

      const hFactor = Math.min(1, Math.max(0, vy / 24));
      const scrubPatch =
        (Math.sin(vx * 0.045 + 1.1) * Math.cos(vz * 0.048 - 0.5) + 1) * 0.5;
      const greenMix = vy > 0.2 ? scrubPatch * 0.09 : scrubPatch * 0.04;
      _color.setRGB(
        0.92 - hFactor * 0.16 - greenMix * 0.9,
        0.88 - hFactor * 0.05 + greenMix * 0.25,
        0.78 - hFactor * 0.14 - greenMix * 0.8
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
  // Strictly cleared outside the 42m HV ROW (X in [-133, -91]), roads, and building pads
  const trunkRef = useRef<THREE.InstancedMesh>(null);
  const canopyLowerRef = useRef<THREE.InstancedMesh>(null);
  const canopyTopRef = useRef<THREE.InstancedMesh>(null);
  const shrubRef = useRef<THREE.InstancedMesh>(null);
  const rockRef = useRef<THREE.InstancedMesh>(null);

  const treeCoords = useMemo<[number, number, number][]>(
    () => [
      // Boulevard shade trees along sidewalks (set clear of poles & roads)
      [-56, 0, -9.5], [-34, 0, -9.5], [-16, 0, -9.5], [16, 0, -9.5], [38, 0, -9.5], [52, 0, -9.5],
      [-56, 0, 9.5], [-34, 0, 9.5], [-16, 0, 9.5], [40, 0, 9.5], [52, 0, 9.5],
      [-9.5, 0, -34], [9.5, 0, -34], [-9.5, 0, 26], [9.5, 0, 26], [-9.5, 0, 62], [9.5, 0, 62],
      // Green belts & compound perimeter landscaping
      [-52, 0, -64], [-42, 0, -94], [-10, 0, -92], [22, 0, -64], [38, 0, -68], [52, 0, -68],
      [24, 0, -38], [46, 0, -24], [46, 0, 24], [48, 0, 64], [52, 0, 92], [18, 0, 94],
      [-18, 0, 64], [-12, 0, 88], [-62, 0, 74], [-82, 0, 82], [-84, 0, -36], [-84, 0, -68],
      [118, 0, -40], [122, 0, 18], [120, 0, 68], [-146, 0, -24], [-148, 0, 32], [-146, 0, 72],
      [118, 0, -86], [52, 0, -98], [14, 0, -98], [-60, 0, -96],
    ],
    []
  );

  const shrubCoords = useMemo<[number, number][]>(
    () => [
      [-32, -8.5], [-14, -8.5], [14, -8.5], [36, -8.5],
      [-32, 8.5], [18, 8.5], [42, 8.5],
      [-8.5, -20], [8.5, -20], [-8.5, 20], [8.5, 20],
      [-28, -56], [18, -56], [-28, 56], [18, 56],
      [-60, 24], [-30, 28], [44, 14], [44, -14], [76, -44],
    ],
    []
  );

  const rockCoords = useMemo<[number, number, number][]>(
    () => [
      [-164, 0, -112], [-172, 0, 64], [-156, 0, 128], [134, 0, -118],
      [148, 0, -34], [146, 0, 48], [132, 0, 124], [32, 0, -138],
      [-38, 0, -142], [-42, 0, 134], [64, 0, 136], [124, 0, -78],
    ],
    []
  );

  useEffect(() => {
    if (trunkRef.current && canopyLowerRef.current && canopyTopRef.current) {
      treeCoords.forEach(([tx, , tz], i) => {
        const ty = terrainHeightAt(tx, tz);
        const s = 0.9 + ((i * 17) % 11) * 0.036;
        _dummy.rotation.set(0, (i * 1.1) % Math.PI, 0);
        _dummy.position.set(tx, ty + 1.65 * s, tz);
        _dummy.scale.set(s, s, s);
        _dummy.updateMatrix();
        trunkRef.current!.setMatrixAt(i, _dummy.matrix);

        _dummy.position.set(tx, ty + 3.45 * s, tz);
        _dummy.scale.set(1.55 * s, 0.58 * s, 1.45 * s);
        _dummy.updateMatrix();
        canopyLowerRef.current!.setMatrixAt(i, _dummy.matrix);

        _dummy.position.set(tx + 0.35 * s, ty + 4.05 * s, tz - 0.25 * s);
        _dummy.scale.set(1.12 * s, 0.46 * s, 1.06 * s);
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
        const sc = 0.8 + (i % 4) * 0.16;
        _dummy.rotation.set(0, i * 0.8, 0);
        _dummy.position.set(sx, sy + 0.44 * sc, sz);
        _dummy.scale.set(sc * 1.28, sc * 0.85, sc);
        _dummy.updateMatrix();
        shrubRef.current!.setMatrixAt(i, _dummy.matrix);
      });
      shrubRef.current.instanceMatrix.needsUpdate = true;
    }

    if (rockRef.current) {
      rockCoords.forEach(([rx, , rz], i) => {
        const ry = terrainHeightAt(rx, rz);
        const sc = 1.1 + (i % 3) * 0.65;
        _dummy.rotation.set(0.2 * i, i * 1.2, 0.1 * i);
        _dummy.position.set(rx, ry + 0.36 * sc, rz);
        _dummy.scale.set(sc * 1.5, sc * 0.8, sc * 1.2);
        _dummy.updateMatrix();
        rockRef.current!.setMatrixAt(i, _dummy.matrix);
      });
      rockRef.current.instanceMatrix.needsUpdate = true;
    }
  }, [treeCoords, shrubCoords, rockCoords]);

  // 2. Instanced Streetlights along Main Asphalt Avenues
  const poleLightCoords = useMemo<[number, number, number][]>(
    () => [
      [-92, -5.8, 0], [-62, -5.8, 0], [-40, -5.8, 0], [-18, -5.8, 0],
      [18, -5.8, 0], [40, -5.8, 0], [74, -5.8, 0], [96, -5.8, 0],
      [-5.5, -96, Math.PI / 2], [-5.5, -66, Math.PI / 2], [-5.5, -24, Math.PI / 2],
      [-5.5, 24, Math.PI / 2], [-5.5, 66, Math.PI / 2], [-5.5, 96, Math.PI / 2],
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
      _dummy.position.set(lx, 3.1, lz);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      streetPoleRef.current!.setMatrixAt(i, _dummy.matrix);

      const armOffX = Math.sin(rotY) * 0.7;
      const armOffZ = Math.cos(rotY) * 0.7;
      _dummy.position.set(lx + armOffX, 6.05, lz + armOffZ);
      _dummy.updateMatrix();
      streetArmRef.current!.setMatrixAt(i, _dummy.matrix);

      _dummy.position.set(lx + armOffX * 1.7, 5.95, lz + armOffZ * 1.7);
      _dummy.updateMatrix();
      streetHeadRef.current!.setMatrixAt(i, _dummy.matrix);
    });
    streetPoleRef.current.instanceMatrix.needsUpdate = true;
    streetArmRef.current.instanceMatrix.needsUpdate = true;
    streetHeadRef.current.instanceMatrix.needsUpdate = true;
  }, [poleLightCoords]);

  // 3. Distant Outer-Kebele Neighborhood Context (68 buildings outside the 320m x 260m active site)
  const distantHousesRef = useRef<THREE.InstancedMesh>(null);
  const distantRoofsRef = useRef<THREE.InstancedMesh>(null);
  const distantData = useMemo(() => {
    const pts: { x: number; z: number; w: number; h: number; d: number; rot: number; color: string }[] = [];
    const wallColors = ['#D6C7B2', '#C9B9A6', '#D4D8DD', '#DECAB2', '#CBD5E1'];
    for (let i = 0; i < 68; i++) {
      const angle = (i / 68) * Math.PI * 2;
      const ring = i % 2 === 0 ? 172 : 206;
      const radius = ring + ((i * 19) % 24);
      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius * 0.78;
      // Keep north HV transmission entry corridor clear
      if (x > -155 && x < -85 && z < 0) continue;
      // Keep main EW road extension clear
      if (Math.abs(z) < 12) continue;
      pts.push({
        x,
        z,
        w: 6.2 + (i % 4) * 1.6,
        h: 3.1 + (i % 3) * 1.6,
        d: 5.2 + ((i + 1) % 3) * 1.4,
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

      _dummy.position.set(b.x, y + b.h + 0.24, b.z);
      _dummy.scale.set(b.w + 0.5, 0.34, b.d + 0.5);
      _dummy.updateMatrix();
      distantRoofsRef.current!.setMatrixAt(i, _dummy.matrix);
    });
    distantHousesRef.current.instanceMatrix.needsUpdate = true;
    if (distantHousesRef.current.instanceColor) {
      distantHousesRef.current.instanceColor.needsUpdate = true;
    }
    distantRoofsRef.current.instanceMatrix.needsUpdate = true;
  }, [distantData]);

  // 4. Animated Ethiopian Vehicles (Minibus Taxis, Bajajs, Pickups) & Pedestrians across expanded streets
  const vehicleBodyRef = useRef<THREE.InstancedMesh>(null);
  const vehicleCabinRef = useRef<THREE.InstancedMesh>(null);
  const pedBodyRef = useRef<THREE.InstancedMesh>(null);
  const pedHeadRef = useRef<THREE.InstancedMesh>(null);

  const vehicles = useMemo(
    () => [
      { axis: 'x' as const, laneOffset: -2.2, roadCoord: 0, span: 280, speed: 7.2, phase: 0, color: '#1D4ED8', length: 4.4 },
      { axis: 'x' as const, laneOffset: 2.2, roadCoord: 0, span: 280, speed: -6.4, phase: 95, color: '#0284C7', length: 2.5 },
      { axis: 'x' as const, laneOffset: -2.2, roadCoord: 0, span: 280, speed: 6.8, phase: 190, color: '#E2E8F0', length: 4.6 },
      { axis: 'z' as const, laneOffset: -2.1, roadCoord: 0, span: 220, speed: 5.8, phase: 24, color: '#1D4ED8', length: 4.3 },
      { axis: 'z' as const, laneOffset: 2.1, roadCoord: 0, span: 220, speed: -5.4, phase: 130, color: '#0284C7', length: 2.5 },
      { axis: 'x' as const, laneOffset: -1.4, roadCoord: -48, span: 150, speed: 4.5, phase: 35, color: '#0F766E', length: 4.0 },
      { axis: 'x' as const, laneOffset: 1.4, roadCoord: 48, span: 150, speed: -4.8, phase: 80, color: '#B45309', length: 3.8 },
      { axis: 'z' as const, laneOffset: 62 - 1.5, roadCoord: 0, span: 170, speed: 4.9, phase: 55, color: '#1E40AF', length: 4.2 },
    ],
    []
  );

  const pedestrians = useMemo(
    () => [
      { axis: 'x' as const, side: 5.9, speed: 1.25, phase: 18, shirt: '#B45309' },
      { axis: 'x' as const, side: -5.9, speed: -1.1, phase: 72, shirt: '#0F766E' },
      { axis: 'x' as const, side: 6.1, speed: 1.05, phase: 128, shirt: '#E2E8F0' },
      { axis: 'z' as const, side: 5.4, speed: 1.15, phase: 32, shirt: '#9A3412' },
      { axis: 'z' as const, side: -5.4, speed: -1.05, phase: 88, shirt: '#1E40AF' },
      { axis: 'z' as const, side: 5.6, speed: 0.96, phase: 146, shirt: '#CA8A04' },
      { axis: 'x' as const, side: -6.1, speed: 1.08, phase: 165, shirt: '#7C2D12' },
      { axis: 'z' as const, side: -5.6, speed: -1.0, phase: 178, shirt: '#047857' },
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
        const raw = ((v.phase + t * v.speed) % v.span + v.span) % v.span - v.span / 2;
        const vx = v.axis === 'x' ? raw + (v.roadCoord !== 0 ? 15 : 0) : v.laneOffset;
        const vz = v.axis === 'z' ? raw : v.roadCoord + v.laneOffset;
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
        const span = 190;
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

  return (
    <group>
      {/* Rift-Valley Natural Terrain */}
      {showTerrain && !undergroundView && (
        <mesh geometry={terrainGeo} receiveShadow>
          <primitive object={lateriteMat} attach="material" />
        </mesh>
      )}
      {undergroundView && (
        <>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
            <planeGeometry args={[340, 280]} />
            <meshBasicMaterial color="#0F172A" transparent opacity={0.34} depthWrite={false} />
          </mesh>
          <gridHelper args={[340, 44, '#334155', '#1E293B']} position={[0, 0.02, 0]} />
        </>
      )}
      {!showTerrain && !undergroundView && (
        <gridHelper args={[340, 44, '#334155', '#1E293B']} position={[0, -0.01, 0]} />
      )}

      {/* Expanded Connected Street Grid, Sidewalks, Drainage & Zone Access Roads */}
      <group visible={showTerrain && !undergroundView}>
        {/* Main East-West Arterial Asphalt Avenue (330m x 10m) */}
        <mesh position={[0, 0.03, 0]} receiveShadow>
          <boxGeometry args={[330, 0.06, 10.0]} />
          <primitive object={asphaltMainEW} attach="material" />
        </mesh>
        {/* Main North-South Collector Asphalt Boulevard (9m x 250m) */}
        <mesh position={[0, 0.035, 0]} receiveShadow>
          <boxGeometry args={[9.0, 0.06, 250]} />
          <primitive object={asphaltMainNS} attach="material" />
        </mesh>

        {/* Concrete Raised Sidewalks along Arterial & Collector Roads */}
        {[
          [-118, 5.9, 86, 1.8], [-35, 5.9, 60, 1.8], [31, 5.9, 52, 1.8], [116, 5.9, 98, 1.8],
          [-118, -5.9, 86, 1.8], [-35, -5.9, 60, 1.8], [31, -5.9, 52, 1.8], [116, -5.9, 98, 1.8],
          [5.4, -88, 1.8, 70], [-5.4, -88, 1.8, 70],
          [5.4, -24, 1.8, 38], [-5.4, -24, 1.8, 38],
          [5.4, 24, 1.8, 38], [-5.4, 24, 1.8, 38],
          [5.4, 88, 1.8, 70], [-5.4, 88, 1.8, 70],
        ].map(([sx, sz, sw, sd], idx) => (
          <mesh key={idx} position={[sx, 0.1, sz]} receiveShadow>
            <boxGeometry args={[sw, 0.16, sd]} />
            <primitive object={sidewalkMat} attach="material" />
          </mesh>
        ))}

        {/* Dashed Road Centerlines & Crosswalks */}
        {Array.from({ length: 34 }).map((_, idx) => {
          const mx = -152 + idx * 9.2;
          if (Math.abs(mx) < 7 || Math.abs(mx + 70) < 6 || Math.abs(mx - 62) < 6) return null;
          return (
            <mesh key={`ew_${idx}`} position={[mx, 0.072, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[4.2, 0.2]} />
              <meshBasicMaterial color="#E2E8F0" polygonOffset polygonOffsetFactor={-1} />
            </mesh>
          );
        })}
        {Array.from({ length: 24 }).map((_, idx) => {
          const mz = -114 + idx * 9.8;
          if (Math.abs(mz) < 7 || Math.abs(mz + 48) < 6 || Math.abs(mz - 48) < 6) return null;
          return (
            <mesh key={`ns_${idx}`} position={[0, 0.075, mz]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[0.2, 4.2]} />
              <meshBasicMaterial color="#E2E8F0" polygonOffset polygonOffsetFactor={-1} />
            </mesh>
          );
        })}
        {[-2.8, -1.4, 0, 1.4, 2.8].map((o, idx) => (
          <React.Fragment key={`cw_${idx}`}>
            <mesh position={[o, 0.078, 6.4]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[0.6, 2.2]} />
              <meshBasicMaterial color="#F8FAFC" polygonOffset polygonOffsetFactor={-2} />
            </mesh>
            <mesh position={[o, 0.078, -6.4]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[0.6, 2.2]} />
              <meshBasicMaterial color="#F8FAFC" polygonOffset polygonOffsetFactor={-2} />
            </mesh>
          </React.Fragment>
        ))}

        {/* Connected Secondary Ethiopian Basalt Cobblestone Community Streets */}
        <mesh position={[15, 0.025, -48]} receiveShadow>
          <boxGeometry args={[174, 0.05, 7.0]} />
          <primitive object={cobbleEW} attach="material" />
        </mesh>
        <mesh position={[15, 0.025, 48]} receiveShadow>
          <boxGeometry args={[174, 0.05, 7.0]} />
          <primitive object={cobbleEW} attach="material" />
        </mesh>
        <mesh position={[-70, 0.025, 0]} receiveShadow>
          <boxGeometry args={[7.0, 0.05, 190]} />
          <primitive object={cobbleNS} attach="material" />
        </mesh>
        <mesh position={[62, 0.025, 0]} receiveShadow>
          <boxGeometry args={[7.0, 0.05, 196]} />
          <primitive object={cobbleNS} attach="material" />
        </mesh>

        {/* Unpaved Laterite Substation, PV, BESS, Control & Wind Service Access Tracks */}
        <mesh position={[-85, 0.02, 46]} receiveShadow>
          <boxGeometry args={[28, 0.04, 4.2]} />
          <primitive object={unpavedMat} attach="material" />
        </mesh>
        <mesh position={[-44, 0.02, 56]} receiveShadow>
          <boxGeometry args={[4.2, 0.04, 14]} />
          <primitive object={unpavedMat} attach="material" />
        </mesh>
        <mesh position={[-57, 0.02, 24]} receiveShadow>
          <boxGeometry args={[22, 0.04, 3.8]} />
          <primitive object={unpavedMat} attach="material" />
        </mesh>
        <mesh position={[-11, 0.02, -22]} receiveShadow>
          <boxGeometry args={[14, 0.04, 3.8]} />
          <primitive object={unpavedMat} attach="material" />
        </mesh>
        <mesh position={[72, 0.02, -96]} receiveShadow>
          <boxGeometry args={[20, 0.04, 4.0]} />
          <primitive object={unpavedMat} attach="material" />
        </mesh>

        {/* Eastern Stormwater Drainage Channel (X = 106) with Concrete Embankments & Road Culvert Bridge */}
        <group position={[SITE_DIMENSIONS.drainageChannelX, 0, 0]}>
          <mesh position={[0, -0.25, 0]} receiveShadow>
            <boxGeometry args={[6.4, 0.1, 230]} />
            <meshStandardMaterial color="#374151" roughness={0.92} />
          </mesh>
          <mesh position={[-3.4, -0.04, 0]} receiveShadow>
            <boxGeometry args={[0.55, 0.5, 230]} />
            <meshStandardMaterial color="#9CA3AF" roughness={0.85} />
          </mesh>
          <mesh position={[3.4, -0.04, 0]} receiveShadow>
            <boxGeometry args={[0.55, 0.5, 230]} />
            <meshStandardMaterial color="#9CA3AF" roughness={0.85} />
          </mesh>
          <mesh position={[0, 0.07, 0]} receiveShadow>
            <boxGeometry args={[8.4, 0.18, 10.4]} />
            <primitive object={sidewalkMat} attach="material" />
          </mesh>
        </group>

        {/* Road Safety Signs at Major Junctions */}
        {[
          [-6.4, 6.6],
          [6.4, -6.6],
          [-64.5, 6.6],
          [67.2, -6.6],
        ].map(([sx, sz], idx) => (
          <group key={idx} position={[sx, 0, sz]}>
            <mesh position={[0, 1.3, 0]} castShadow>
              <cylinderGeometry args={[0.045, 0.045, 2.6, 6]} />
              <meshStandardMaterial color="#94A3B8" metalness={0.7} roughness={0.3} />
            </mesh>
            <mesh position={[0, 2.45, 0]} castShadow>
              <boxGeometry args={[0.62, 0.62, 0.045]} />
              <meshStandardMaterial color="#DC2626" roughness={0.4} />
            </mesh>
          </group>
        ))}
      </group>

      {/* Scenario G: Floodwater Inundation Sheet over Eastern Drainage Corridor (X in [64..112], Z in [-82..+42]) */}
      {floodActive && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[88, 0.34, -20]}>
          <planeGeometry args={[48, 124]} />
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
        {UNDERGROUND_CABLE_TRENCHES.map((cable) => (
          <React.Fragment key={cable.id}>
            <Line points={cable.points} color={cable.color} lineWidth={5.5} />
            {cable.points.map((pt, pi) => (
              <mesh key={pi} position={[pt[0], -0.45, pt[2]]}>
                <cylinderGeometry args={[0.28, 0.28, 0.9, 10]} />
                <meshStandardMaterial color={cable.color} emissive={cable.color} emissiveIntensity={0.45} />
              </mesh>
            ))}
          </React.Fragment>
        ))}
        {/* Copper earthing mesh beneath Substation, Main Tx, BESS, Wind Turbine, & Control Station */}
        {[
          [-112, -0.45, 46, 22, 22],
          [-80, -0.45, 38, 6.4, 6.4],
          [-44, -0.45, 24, 11, 6.0],
          [86, -0.45, -96, 8.5, 8.5],
          [-22, -0.45, -22, 10, 8.4],
        ].map(([ex, ey, ez, ew, ed], idx) => (
          <mesh key={idx} position={[ex, ey, ez]}>
            <boxGeometry args={[ew, 0.14, ed]} />
            <primitive object={copperMat} attach="material" />
          </mesh>
        ))}
        {/* Underground Stormwater Concrete Culvert Conduit */}
        <mesh position={[SITE_DIMENSIONS.drainageChannelX, -0.9, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[1.1, 1.1, 226, 12]} />
          <meshStandardMaterial color="#64748B" roughness={0.85} />
        </mesh>
      </group>

      {/* Instanced Ethiopian Acacia & Eucalyptus Trees + Roadside Shrubs + Basalt Rocks */}
      <group visible={showTerrain && showBuildings && !undergroundView}>
        <instancedMesh ref={trunkRef} args={[undefined, undefined, treeCoords.length]} castShadow frustumCulled={false}>
          <cylinderGeometry args={[0.15, 0.25, 3.3, 7]} />
          <meshStandardMaterial color="#5A4231" roughness={0.92} />
        </instancedMesh>
        <instancedMesh ref={canopyLowerRef} args={[undefined, undefined, treeCoords.length]} castShadow frustumCulled={false}>
          <dodecahedronGeometry args={[1.7, 1]} />
          <meshStandardMaterial color="#3F6236" roughness={0.86} />
        </instancedMesh>
        <instancedMesh ref={canopyTopRef} args={[undefined, undefined, treeCoords.length]} castShadow frustumCulled={false}>
          <dodecahedronGeometry args={[1.38, 1]} />
          <meshStandardMaterial color="#4D7340" roughness={0.84} />
        </instancedMesh>
        <instancedMesh ref={shrubRef} args={[undefined, undefined, shrubCoords.length]} castShadow frustumCulled={false}>
          <dodecahedronGeometry args={[0.78, 1]} />
          <meshStandardMaterial color="#4B723E" roughness={0.88} />
        </instancedMesh>
        <instancedMesh ref={rockRef} args={[undefined, undefined, rockCoords.length]} castShadow receiveShadow frustumCulled={false}>
          <dodecahedronGeometry args={[0.98, 0]} />
          <meshStandardMaterial color="#57534E" roughness={0.94} />
        </instancedMesh>
      </group>

      {/* Instanced Streetlights */}
      <group visible={showTerrain && !undergroundView}>
        <instancedMesh ref={streetPoleRef} args={[undefined, undefined, poleLightCoords.length]} castShadow frustumCulled={false}>
          <cylinderGeometry args={[0.075, 0.115, 6.2, 8]} />
          <meshStandardMaterial color="#64748B" metalness={0.65} roughness={0.35} />
        </instancedMesh>
        <instancedMesh ref={streetArmRef} args={[undefined, undefined, poleLightCoords.length]} frustumCulled={false}>
          <boxGeometry args={[0.08, 0.08, 1.4]} />
          <meshStandardMaterial color="#94A3B8" metalness={0.7} roughness={0.3} />
        </instancedMesh>
        <instancedMesh ref={streetHeadRef} args={[undefined, undefined, poleLightCoords.length]} frustumCulled={false}>
          <boxGeometry args={[0.34, 0.12, 0.48]} />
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
        <instancedMesh ref={distantHousesRef} args={[undefined, undefined, distantData.length]} receiveShadow frustumCulled={false}>
          <boxGeometry args={[1, 1, 1]} />
          <meshStandardMaterial color="#FFFFFF" roughness={0.88} />
        </instancedMesh>
        <instancedMesh ref={distantRoofsRef} args={[undefined, undefined, distantData.length]} frustumCulled={false}>
          <boxGeometry args={[1, 1, 1]} />
          <meshStandardMaterial color="#64748B" roughness={0.55} metalness={0.35} />
        </instancedMesh>
      </group>

      {/* Animated Ethiopian Urban Vehicles & Pedestrians */}
      <group visible={showTerrain && showBuildings && !undergroundView}>
        <instancedMesh ref={vehicleBodyRef} args={[undefined, undefined, vehicles.length]} castShadow frustumCulled={false}>
          <boxGeometry args={[1, 1, 1]} />
          <meshStandardMaterial color="#FFFFFF" roughness={0.4} metalness={0.35} />
        </instancedMesh>
        <instancedMesh ref={vehicleCabinRef} args={[undefined, undefined, vehicles.length]} castShadow frustumCulled={false}>
          <boxGeometry args={[1, 1, 1]} />
          <meshStandardMaterial color="#E2E8F0" roughness={0.35} metalness={0.25} />
        </instancedMesh>
        <instancedMesh ref={pedBodyRef} args={[undefined, undefined, pedestrians.length]} castShadow frustumCulled={false}>
          <boxGeometry args={[1, 1, 1]} />
          <meshStandardMaterial color="#FFFFFF" roughness={0.85} />
        </instancedMesh>
        <instancedMesh ref={pedHeadRef} args={[undefined, undefined, pedestrians.length]} frustumCulled={false}>
          <sphereGeometry args={[0.5, 8, 8]} />
          <meshStandardMaterial color="#5C3A28" roughness={0.8} />
        </instancedMesh>
      </group>

      {/* Imported QGIS / Actual GeoJSON Overlay */}
      {showActualGisLayer &&
        importedFeatures.map((feat) => {
          if (feat.polygonCoords.length < 2) return null;
          if (feat.featureType === 'road' || feat.featureType === 'boundary') {
            const pts = feat.polygonCoords.map(([px, pz]) => [px, 0.18, pz] as [number, number, number]);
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
