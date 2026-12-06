import { MicrogridAsset } from '../types/microgrid';

export interface SiteDimensions {
  activeWidthM: number;
  activeDepthM: number;
  terrainSpanM: number;
  hvCorridorCenterX: number;
  hvRowHalfWidthM: number;
  drainageChannelX: number;
}

export const SITE_DIMENSIONS: SiteDimensions = {
  activeWidthM: 320,
  activeDepthM: 260,
  terrainSpanM: 720,
  hvCorridorCenterX: -112,
  hvRowHalfWidthM: 21,
  drainageChannelX: 106,
};

export interface RoadSegmentSpec {
  id: string;
  name: string;
  x: number;
  z: number;
  width: number;
  length: number;
  surface: 'asphalt' | 'cobblestone' | 'laterite' | 'drainage';
  hasSidewalks: boolean;
}

export const SITE_ROADS: RoadSegmentSpec[] = [
  {
    id: 'road_main_ew',
    name: 'Main East-West Arterial Avenue',
    x: 0,
    z: 0,
    width: 330,
    length: 10,
    surface: 'asphalt',
    hasSidewalks: true,
  },
  {
    id: 'road_main_ns',
    name: 'Main North-South Collector Boulevard',
    x: 0,
    z: 0,
    width: 9,
    length: 250,
    surface: 'asphalt',
    hasSidewalks: true,
  },
  {
    id: 'road_north_st',
    name: 'North Community Street',
    x: 15,
    z: -48,
    width: 174,
    length: 7,
    surface: 'cobblestone',
    hasSidewalks: false,
  },
  {
    id: 'road_south_st',
    name: 'South Community Street',
    x: 15,
    z: 48,
    width: 174,
    length: 7,
    surface: 'cobblestone',
    hasSidewalks: false,
  },
  {
    id: 'road_west_access',
    name: 'West Substation & Generation Access Road',
    x: -70,
    z: 0,
    width: 7,
    length: 190,
    surface: 'cobblestone',
    hasSidewalks: false,
  },
  {
    id: 'road_east_st',
    name: 'East Community Street',
    x: 62,
    z: 0,
    width: 7,
    length: 196,
    surface: 'cobblestone',
    hasSidewalks: false,
  },
  {
    id: 'channel_east_drain',
    name: 'Eastern Stormwater Drainage Channel',
    x: 106,
    z: 0,
    width: 7,
    length: 230,
    surface: 'drainage',
    hasSidewalks: false,
  },
];

export type TowerRole =
  | 'angle_tension'
  | 'suspension'
  | 'suspension_crossing'
  | 'terminal_tension';

export interface HvTowerSpec {
  id: string;
  label: string;
  role: TowerRole;
  position: [number, number, number];
  rotationY: number;
  baseWidthM: number;
  totalHeightM: number;
  crossarmHeightsM: [number, number];
  crossarmSpansM: [number, number];
  earthPeakHeightM: number;
}

/**
 * 4-Tower 132/66 kV Transmission Corridor terminating cleanly at the EEU Substation North Gantry ([-112, 0, +32]).
 * T1->T2 gentle 11° entry bend with Angle/Tension tower; T3->T4 crosses Main East-West Avenue (Z=0) at >12.5m clearance.
 */
export const HV_TOWER_SPECS: HvTowerSpec[] = [
  {
    id: 'HV-T1',
    label: 'TWR-01 ANGLE/TENSION',
    role: 'angle_tension',
    position: [-122, 0, -142],
    rotationY: -0.19,
    baseWidthM: 5.4,
    totalHeightM: 25.0,
    crossarmHeightsM: [17.0, 21.2],
    crossarmSpansM: [9.4, 7.6],
    earthPeakHeightM: 24.8,
  },
  {
    id: 'HV-T2',
    label: 'TWR-02 SUSPENSION',
    role: 'suspension',
    position: [-112, 0, -90],
    rotationY: 0,
    baseWidthM: 4.8,
    totalHeightM: 24.5,
    crossarmHeightsM: [16.8, 21.0],
    crossarmSpansM: [9.0, 7.2],
    earthPeakHeightM: 24.4,
  },
  {
    id: 'HV-T3',
    label: 'TWR-03 ROAD CROSSING',
    role: 'suspension_crossing',
    position: [-112, 0, -32],
    rotationY: 0,
    baseWidthM: 5.0,
    totalHeightM: 25.5,
    crossarmHeightsM: [17.6, 21.8],
    crossarmSpansM: [9.0, 7.2],
    earthPeakHeightM: 25.2,
  },
  {
    id: 'HV-T4',
    label: 'TWR-04 TERMINAL DEAD-END',
    role: 'terminal_tension',
    position: [-112, 0, 18],
    rotationY: 0,
    baseWidthM: 5.2,
    totalHeightM: 23.0,
    crossarmHeightsM: [14.8, 18.8],
    crossarmSpansM: [9.0, 7.2],
    earthPeakHeightM: 22.4,
  },
];

export const SUBSTATION_INCOMING_GANTRY_WORLD: [number, number, number] = [-112, 10.2, 34];

export interface PoleSpec {
  id: string;
  position: [number, number, number];
  voltageClass: 'MV' | 'LV';
  rotationY?: number;
  isAngleStay?: boolean;
  hasSwitch?: boolean;
}

/**
 * 11 kV Medium-Voltage poles routed strictly along designated road shoulders/verges (never inside asphalt or building footprints).
 */
export const MV_POLE_SPECS: PoleSpec[] = [
  { id: 'mv_p1', position: [-94, 0, 44], voltageClass: 'MV', rotationY: Math.PI / 2 },
  { id: 'mv_p2', position: [-75, 0, 44], voltageClass: 'MV', isAngleStay: true, hasSwitch: true },
  { id: 'mv_p3', position: [-75, 0, 18], voltageClass: 'MV', rotationY: Math.PI / 2 },
  { id: 'mv_p4', position: [-75, 0, 7.8], voltageClass: 'MV', isAngleStay: true },
  { id: 'mv_p5', position: [-50, 0, 7.8], voltageClass: 'MV' },
  { id: 'mv_p6', position: [-24, 0, 7.8], voltageClass: 'MV', hasSwitch: true },
  { id: 'mv_p7', position: [-7.5, 0, 7.8], voltageClass: 'MV', isAngleStay: true },
  { id: 'mv_p8', position: [32, 0, 7.8], voltageClass: 'MV' },
  { id: 'mv_p9', position: [56, 0, 7.8], voltageClass: 'MV', isAngleStay: true },
  { id: 'mv_p10', position: [67.5, 0, -7.5], voltageClass: 'MV', rotationY: Math.PI / 2 },
  // Spur along West Road verge north to Control Station & Emergency Shelter
  { id: 'mv_p11', position: [-7.5, 0, -14], voltageClass: 'MV', rotationY: Math.PI / 2 },
  { id: 'mv_p12', position: [-14, 0, -16], voltageClass: 'MV' },
];

/**
 * 0.4 kV Low-Voltage wooden/ABC poles placed along street verges to make clean orthogonal service drops to each building.
 */
export const LV_POLE_SPECS: PoleSpec[] = [
  { id: 'lv_p1', position: [-65, 0, 38], voltageClass: 'LV' },
  { id: 'lv_p2', position: [-55, 0, 24], voltageClass: 'LV' },
  { id: 'lv_p3', position: [-32, 0, 54], voltageClass: 'LV' },
  { id: 'lv_p4', position: [-40, 0, 60], voltageClass: 'LV' },
  { id: 'lv_p5', position: [-22, 0, -42], voltageClass: 'LV' },
  { id: 'lv_p6', position: [-48, 0, -42], voltageClass: 'LV' },
  { id: 'lv_p7', position: [-22, 0, -64], voltageClass: 'LV' },
  { id: 'lv_p8', position: [10, 0, -24], voltageClass: 'LV' },
  { id: 'lv_p8b', position: [7.5, 0, 14], voltageClass: 'LV' },
  { id: 'lv_p8c', position: [7.5, 0, 54], voltageClass: 'LV' },
  { id: 'lv_p9', position: [28, 0, 10], voltageClass: 'LV' },
  { id: 'lv_p10', position: [24, 0, 54], voltageClass: 'LV' },
  { id: 'lv_p11', position: [56, 0, 54], voltageClass: 'LV' },
  { id: 'lv_p12', position: [68, 0, 54], voltageClass: 'LV' },
  { id: 'lv_p13', position: [68, 0, 24], voltageClass: 'LV' },
  { id: 'lv_p14', position: [68, 0, -24], voltageClass: 'LV' },
  { id: 'lv_p15', position: [68, 0, -56], voltageClass: 'LV' },
  { id: 'lv_p16', position: [68, 0, -82], voltageClass: 'LV' },
];

export interface RoutedFeederSpan {
  id: string;
  voltageClass: 'MV' | 'LV';
  fromAssetId: string;
  toAssetId: string;
  waypoints: [number, number, number][];
  sagM: number;
}

/**
 * Pole-following orthogonal distribution circuits matching the exact electrical topology.
 * Every span connects substation -> transformer -> pole route -> building service weatherhead.
 */
export const ROUTED_FEEDER_SPANS: RoutedFeederSpan[] = [
  // 11 kV Medium-Voltage Feeders
  {
    id: 'mv_sub_t1',
    voltageClass: 'MV',
    fromAssetId: 'substation_eeu',
    toAssetId: 'tx_main_11_04',
    waypoints: [
      [-101.4, 6.1, 44],
      [-94, 8.2, 44],
      [-80, 3.6, 38],
    ],
    sagM: 0.35,
  },
  {
    id: 'mv_sub_t2',
    voltageClass: 'MV',
    fromAssetId: 'substation_eeu',
    toAssetId: 'tx_pole_b2_community',
    waypoints: [
      [-101.4, 6.1, 44],
      [-94, 8.2, 44],
      [-75, 8.2, 44],
      [-75, 8.2, 18],
      [-75, 8.2, 7.8],
      [-50, 8.2, 7.8],
      [-24, 8.2, 7.8],
      [-7.5, 8.2, 7.8],
      [10, 6.5, 10],
    ],
    sagM: 0.45,
  },
  {
    id: 'mv_t2_t3',
    voltageClass: 'MV',
    fromAssetId: 'substation_eeu',
    toAssetId: 'tx_pole_b3_east',
    waypoints: [
      [10, 6.5, 10],
      [32, 8.2, 7.8],
      [56, 8.2, 7.8],
      [67.5, 8.2, -7.5],
      [68, 6.5, -10],
    ],
    sagM: 0.45,
  },

  // 0.4 kV Low-Voltage & Microgrid Source Connections
  {
    id: 'lv_t1_ctrl',
    voltageClass: 'LV',
    fromAssetId: 'tx_main_11_04',
    toAssetId: 'control_centre',
    waypoints: [
      [-80, 3.1, 38],
      [-75, 8.2, 44],
      [-75, 8.2, 18],
      [-75, 8.2, 7.8],
      [-24, 8.2, 7.8],
      [-7.5, 8.2, 7.8],
      [-7.5, 8.2, -14],
      [-14, 8.2, -16],
      [-22, 4.4, -22],
    ],
    sagM: 0.3,
  },
  {
    id: 'lv_pv_bess',
    voltageClass: 'LV',
    fromAssetId: 'solar_pv_park',
    toAssetId: 'bess_container',
    waypoints: [
      [-40, 2.2, 62],
      [-40, 5.8, 60],
      [-32, 5.8, 54],
      [-55, 5.8, 24],
      [-44, 3.2, 24],
    ],
    sagM: 0.28,
  },
  {
    id: 'lv_bess_ctrl',
    voltageClass: 'LV',
    fromAssetId: 'bess_container',
    toAssetId: 'control_centre',
    waypoints: [
      [-44, 3.2, 24],
      [-55, 5.8, 24],
      [-24, 5.8, 7.8],
      [-7.5, 5.8, -14],
      [-22, 4.4, -22],
    ],
    sagM: 0.28,
  },
  {
    id: 'lv_wind_ctrl',
    voltageClass: 'LV',
    fromAssetId: 'wind_turbine_north',
    toAssetId: 'control_centre',
    waypoints: [
      [86, 2.4, -92],
      [68, 5.8, -82],
      [68, 5.8, -56],
      [68, 5.8, -24],
      [67.5, 5.8, -7.5],
      [56, 5.8, 7.8],
      [32, 5.8, 7.8],
      [10, 5.8, 10],
      [-7.5, 5.8, 7.8],
      [-7.5, 5.8, -14],
      [-22, 4.4, -22],
    ],
    sagM: 0.32,
  },
  {
    id: 'lv_ctrl_health',
    voltageClass: 'LV',
    fromAssetId: 'control_centre',
    toAssetId: 'bldg_health_centre',
    waypoints: [
      [-22, 4.4, -22],
      [-7.5, 5.8, -14],
      [10, 5.8, -24],
      [26, 4.2, -24],
    ],
    sagM: 0.25,
  },
  {
    id: 'lv_ctrl_shelter',
    voltageClass: 'LV',
    fromAssetId: 'control_centre',
    toAssetId: 'bldg_emergency_shelter',
    waypoints: [
      [-22, 4.4, -22],
      [-22, 5.8, -42],
      [-48, 5.8, -42],
      [-48, 3.8, -24],
    ],
    sagM: 0.25,
  },
  {
    id: 'lv_ctrl_resN',
    voltageClass: 'LV',
    fromAssetId: 'control_centre',
    toAssetId: 'bldg_res_north',
    waypoints: [
      [-22, 4.4, -22],
      [-22, 5.8, -42],
      [-22, 5.8, -64],
      [-28, 4.0, -76],
    ],
    sagM: 0.25,
  },
  {
    id: 'lv_ctrl_t2',
    voltageClass: 'LV',
    fromAssetId: 'control_centre',
    toAssetId: 'tx_pole_b2_community',
    waypoints: [
      [-22, 4.4, -22],
      [-7.5, 5.8, -14],
      [-7.5, 5.8, 7.8],
      [10, 4.8, 10],
    ],
    sagM: 0.25,
  },
  {
    id: 'lv_t2_comm',
    voltageClass: 'LV',
    fromAssetId: 'tx_pole_b2_community',
    toAssetId: 'bldg_community_centre',
    waypoints: [
      [10, 4.8, 10],
      [28, 5.8, 10],
      [28, 3.8, 24],
    ],
    sagM: 0.25,
  },
  {
    id: 'lv_t2_resS',
    voltageClass: 'LV',
    fromAssetId: 'tx_pole_b2_community',
    toAssetId: 'bldg_res_south',
    waypoints: [
      [10, 4.8, 10],
      [7.5, 5.8, 14],
      [7.5, 5.8, 54],
      [24, 5.8, 54],
      [24, 4.0, 74],
    ],
    sagM: 0.28,
  },
  {
    id: 'lv_t2_school',
    voltageClass: 'LV',
    fromAssetId: 'tx_pole_b2_community',
    toAssetId: 'bldg_school',
    waypoints: [
      [10, 4.8, 10],
      [7.5, 5.8, 14],
      [7.5, 5.8, 54],
      [24, 5.8, 54],
      [56, 5.8, 54],
      [68, 5.8, 54],
      [82, 3.8, 74],
    ],
    sagM: 0.28,
  },
  {
    id: 'lv_t2_mkt',
    voltageClass: 'LV',
    fromAssetId: 'tx_pole_b2_community',
    toAssetId: 'bldg_marketplace',
    waypoints: [
      [10, 4.8, 10],
      [32, 5.8, 7.8],
      [56, 5.8, 7.8],
      [68, 5.8, 24],
      [82, 4.0, 24],
    ],
    sagM: 0.28,
  },
  {
    id: 'lv_t3_resE',
    voltageClass: 'LV',
    fromAssetId: 'tx_pole_b3_east',
    toAssetId: 'bldg_res_east',
    waypoints: [
      [68, 4.8, -10],
      [68, 5.8, -24],
      [82, 4.0, -24],
    ],
    sagM: 0.25,
  },
  {
    id: 'lv_t3_water',
    voltageClass: 'LV',
    fromAssetId: 'tx_pole_b3_east',
    toAssetId: 'bldg_water_pump',
    waypoints: [
      [68, 4.8, -10],
      [68, 5.8, -24],
      [68, 5.8, -56],
      [82, 3.8, -64],
    ],
    sagM: 0.28,
  },
];

export const UNDERGROUND_CABLE_TRENCHES: { id: string; points: [number, number, number][]; color: string }[] = [
  {
    id: 'ug_pv_bess',
    points: [
      [-40, -1.0, 62],
      [-40, -1.0, 54],
      [-54, -1.0, 54],
      [-54, -1.0, 24],
      [-44, -1.0, 24],
    ],
    color: '#F59E0B',
  },
  {
    id: 'ug_bess_ctrl',
    points: [
      [-44, -1.0, 24],
      [-34, -1.0, 8],
      [-8, -1.0, 8],
      [-8, -1.0, -22],
      [-22, -1.0, -22],
    ],
    color: '#06B6D4',
  },
  {
    id: 'ug_sub_tx_ctrl',
    points: [
      [-104, -1.0, 44],
      [-80, -1.0, 38],
      [-74, -1.0, 8],
      [-8, -1.0, 8],
      [-22, -1.0, -22],
    ],
    color: '#3B82F6',
  },
  {
    id: 'ug_wind_ctrl',
    points: [
      [86, -1.0, -92],
      [67, -1.0, -80],
      [67, -1.0, -45],
      [-8, -1.0, -45],
      [-22, -1.0, -22],
    ],
    color: '#34D399',
  },
  {
    id: 'ug_ctrl_health',
    points: [
      [-22, -1.0, -22],
      [8, -1.0, -22],
      [26, -1.0, -24],
    ],
    color: '#10B981',
  },
];

/**
 * Generates smooth physical catenary sag points between two 3D attachment coordinates.
 * Uses symmetric parabolic catenary profile y(t) = lerp(y1, y2, t) - 4 * sag * t * (1 - t).
 */
export function generateCatenaryPoints(
  start: [number, number, number],
  end: [number, number, number],
  sagMeters: number,
  segments = 12
): [number, number, number][] {
  const pts: [number, number, number][] = [];
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const x = start[0] + (end[0] - start[0]) * t;
    const z = start[2] + (end[2] - start[2]) * t;
    const linearY = start[1] + (end[1] - start[1]) * t;
    const sagOffset = 4 * sagMeters * t * (1 - t);
    pts.push([x, linearY - sagOffset, z]);
  }
  return pts;
}

/**
 * Terrain elevation model: flat graded urban/substation basin inside |x| <= 148, |z| <= 118,
 * smoothly transitioning into undulating Ethiopian Rift-Valley foothills outside the active corridor.
 */
export function terrainHeightAt(x: number, z: number): number {
  const dx = Math.max(0, Math.abs(x) - 148);
  const dz = Math.max(0, Math.abs(z) - 118);
  const dist = Math.hypot(dx, dz);
  if (dist <= 0) {
    // Gentle east-side drainage depression east of x = 98
    return x > 98 && x < 114 ? -0.15 : 0;
  }
  const slope = Math.min(1, dist / 145);
  const ridge =
    Math.sin(x * 0.025 + 0.7) * Math.cos(z * 0.022 - 0.3) * 6.5 +
    Math.sin((x + z) * 0.015) * 4.2;
  const northLift = z < -120 ? Math.min(20, (-z - 120) * 0.14) : 0;
  return Math.max(-0.3, slope * slope * 22 + ridge * slope + northLift * slope);
}

export interface SpatialValidationIssue {
  code: string;
  severity: 'error' | 'warning';
  message: string;
}

export interface SpatialValidationReport {
  valid: boolean;
  issues: SpatialValidationIssue[];
  checkedAssets: number;
  checkedSpans: number;
}

function boxesOverlap2D(
  ax: number,
  az: number,
  aw: number,
  ad: number,
  bx: number,
  bz: number,
  bw: number,
  bd: number,
  margin = 0
): boolean {
  return (
    Math.abs(ax - bx) < (aw + bw) / 2 + margin &&
    Math.abs(az - bz) < (ad + bd) / 2 + margin
  );
}

/**
 * Automated Engineering Layout & Collision Audit:
 * Verifies zero asset overlaps, zero road intrusions, strict HV ROW protection,
 * minimum conductor clearances, and valid topology linkages.
 */
export function validateSpatialLayout(
  assets: MicrogridAsset[],
  roads: RoadSegmentSpec[] = SITE_ROADS,
  hvTowers: HvTowerSpec[] = HV_TOWER_SPECS,
  mvPoles: PoleSpec[] = MV_POLE_SPECS,
  lvPoles: PoleSpec[] = LV_POLE_SPECS,
  spans: RoutedFeederSpan[] = ROUTED_FEEDER_SPANS
): SpatialValidationReport {
  const issues: SpatialValidationIssue[] = [];
  const assetIds = new Set(assets.map((a) => a.id));

  // 1. Asset-to-asset footprint + safety clearance check (skip sensors intentionally mounted beside host equipment)
  const majorAssets = assets.filter((a) => a.type !== 'sensor');
  for (let i = 0; i < majorAssets.length; i++) {
    for (let j = i + 1; j < majorAssets.length; j++) {
      const a = majorAssets[i];
      const b = majorAssets[j];
      const safetyMargin = a.type === 'hv_transmission' || b.type === 'hv_transmission' ? 4.0 : 2.5;
      if (
        boxesOverlap2D(
          a.position[0],
          a.position[2],
          a.footprint[0],
          a.footprint[2],
          b.position[0],
          b.position[2],
          b.footprint[0],
          b.footprint[2],
          safetyMargin
        )
      ) {
        issues.push({
          code: 'ASSET_OVERLAP',
          severity: 'error',
          message: `Overlap or insufficient clearance between ${a.id} and ${b.id}`,
        });
      }
    }
  }

  // 2. Asset-to-road clearance (nothing placed inside roadways or drainage channel)
  for (const a of assets) {
    for (const r of roads) {
      // hv_corridor_132 is a multi-tower corridor whose centerline spans Z=0 overhead; check individual tower footprints instead
      if (a.type === 'hv_transmission') continue;
      if (
        boxesOverlap2D(
          a.position[0],
          a.position[2],
          a.footprint[0],
          a.footprint[2],
          r.x,
          r.z,
          r.width,
          r.length,
          0.5
        )
      ) {
        issues.push({
          code: 'ASSET_IN_ROAD',
          severity: 'error',
          message: `Asset ${a.id} encroaches on ${r.id}`,
        });
      }
    }
  }

  // 3. Individual HV Towers must never sit in roads or overlap substation/buildings
  for (const twr of hvTowers) {
    for (const r of roads) {
      if (
        boxesOverlap2D(
          twr.position[0],
          twr.position[2],
          twr.baseWidthM,
          twr.baseWidthM,
          r.x,
          r.z,
          r.width,
          r.length,
          1.5
        )
      ) {
        issues.push({
          code: 'TOWER_IN_ROAD',
          severity: 'error',
          message: `HV tower ${twr.id} encroaches on ${r.id}`,
        });
      }
    }
  }

  // 4. HV Transmission Right-of-Way protection (no non-HV/non-substation building inside HV ROW)
  for (const a of assets) {
    if (a.type === 'hv_transmission' || a.type === 'substation') continue;
    const minX = a.position[0] - a.footprint[0] / 2;
    const maxX = a.position[0] + a.footprint[0] / 2;
    const rowMin = SITE_DIMENSIONS.hvCorridorCenterX - SITE_DIMENSIONS.hvRowHalfWidthM;
    const rowMax = SITE_DIMENSIONS.hvCorridorCenterX + SITE_DIMENSIONS.hvRowHalfWidthM;
    if (maxX > rowMin && minX < rowMax) {
      issues.push({
        code: 'HV_ROW_ENCROACHMENT',
        severity: 'error',
        message: `Asset ${a.id} violates the 132/66 kV transmission Right-of-Way`,
      });
    }
  }

  // 5. MV & LV Poles must stay clear of asphalt/cobblestone road beds and building footprints
  for (const pole of [...mvPoles, ...lvPoles]) {
    for (const r of roads) {
      if (boxesOverlap2D(pole.position[0], pole.position[2], 0.8, 0.8, r.x, r.z, r.width, r.length, 0)) {
        issues.push({
          code: 'POLE_IN_ROAD',
          severity: 'error',
          message: `Pole ${pole.id} placed inside roadway ${r.id}`,
        });
      }
    }
    for (const b of assets.filter((x) => x.type === 'building')) {
      if (
        boxesOverlap2D(
          pole.position[0],
          pole.position[2],
          1.0,
          1.0,
          b.position[0],
          b.position[2],
          b.footprint[0],
          b.footprint[2],
          0.4
        )
      ) {
        issues.push({
          code: 'POLE_IN_BUILDING',
          severity: 'error',
          message: `Pole ${pole.id} intersects building ${b.id}`,
        });
      }
    }
  }

  // 6. HV Conductor road crossing clearance check (lowest catenary point over Z=0 Main Road)
  for (let i = 0; i < hvTowers.length - 1; i++) {
    const tA = hvTowers[i];
    const tB = hvTowers[i + 1];
    const lowestCrossarmY = Math.min(tA.crossarmHeightsM[0], tB.crossarmHeightsM[0]) - 1.5; // minus insulator hang
    const midY = lowestCrossarmY - 2.6; // max catenary sag
    if (midY < 9.5) {
      issues.push({
        code: 'HV_CLEARANCE_LOW',
        severity: 'error',
        message: `HV span ${tA.id}->${tB.id} min clearance ${midY.toFixed(1)}m is below 9.5m`,
      });
    }
  }

  // 7. Routed feeder spans must reference valid asset endpoints and avoid cutting through non-endpoint buildings
  const buildings = assets.filter((a) => a.type === 'building');
  for (const span of spans) {
    if (!assetIds.has(span.fromAssetId) || !assetIds.has(span.toAssetId)) {
      issues.push({
        code: 'SPAN_INVALID_ENDPOINT',
        severity: 'error',
        message: `Feeder span ${span.id} has unknown asset endpoint`,
      });
    }
    if (span.waypoints.length < 2) {
      issues.push({
        code: 'SPAN_EMPTY_PATH',
        severity: 'error',
        message: `Feeder span ${span.id} has < 2 waypoints`,
      });
    }
    // Check intermediate segment midpoints do not pierce unrelated buildings
    for (let k = 0; k < span.waypoints.length - 1; k++) {
      const p1 = span.waypoints[k];
      const p2 = span.waypoints[k + 1];
      for (const frac of [0.25, 0.5, 0.75]) {
        const sx = p1[0] + (p2[0] - p1[0]) * frac;
        const sz = p1[2] + (p2[2] - p1[2]) * frac;
        for (const b of buildings) {
          if (b.id === span.fromAssetId || b.id === span.toAssetId) continue;
          if (
            boxesOverlap2D(sx, sz, 0.6, 0.6, b.position[0], b.position[2], b.footprint[0], b.footprint[2], 0)
          ) {
            issues.push({
              code: 'CONDUCTOR_THROUGH_BUILDING',
              severity: 'error',
              message: `Span ${span.id} segment ${k} passes over/through ${b.id}`,
            });
          }
        }
      }
    }
  }

  // 8. Grounding check: every asset base y === terrainHeightAt(x, z)
  for (const a of assets) {
    const expectedY = terrainHeightAt(a.position[0], a.position[2]);
    if (Math.abs(a.position[1] - expectedY) > 0.25) {
      issues.push({
        code: 'FLOATING_ASSET',
        severity: 'error',
        message: `Asset ${a.id} y=${a.position[1]} does not sit flush on terrain y=${expectedY}`,
      });
    }
  }

  return {
    valid: issues.filter((i) => i.severity === 'error').length === 0,
    issues,
    checkedAssets: assets.length,
    checkedSpans: spans.length,
  };
}
