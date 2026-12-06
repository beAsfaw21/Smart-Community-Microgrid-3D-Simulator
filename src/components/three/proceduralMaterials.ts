import * as THREE from 'three';

function hash2d(x: number, y: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function makeCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function configureTexture(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

const materialCache = new Map<string, THREE.MeshStandardMaterial>();
const textureCache = new Map<string, THREE.CanvasTexture>();

function cachedTexture(key: string, builder: () => THREE.CanvasTexture): THREE.CanvasTexture {
  const existing = textureCache.get(key);
  if (existing) return existing;
  const created = builder();
  textureCache.set(key, created);
  return created;
}

function cachedMaterial(key: string, builder: () => THREE.MeshStandardMaterial): THREE.MeshStandardMaterial {
  const existing = materialCache.get(key);
  if (existing) return existing;
  const created = builder();
  materialCache.set(key, created);
  return created;
}

export function getLateriteSoilMaterial(): THREE.MeshStandardMaterial {
  return cachedMaterial('laterite_soil', () => {
    const map = cachedTexture('laterite_soil_albedo', () => {
      const [c, ctx] = makeCanvas(512, 512);
      ctx.fillStyle = '#7C6247';
      ctx.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 6500; i++) {
        const x = Math.floor(hash2d(i, 1) * 512);
        const y = Math.floor(hash2d(i, 2) * 512);
        const r = hash2d(i, 3);
        if (r < 0.35) ctx.fillStyle = 'rgba(138, 102, 66, 0.28)';
        else if (r < 0.7) ctx.fillStyle = 'rgba(94, 88, 60, 0.25)';
        else ctx.fillStyle = 'rgba(65, 52, 39, 0.22)';
        ctx.fillRect(x, y, 2 + (i % 4), 2 + (i % 3));
      }
      // Subtle dry savannah grass flecks
      for (let i = 0; i < 900; i++) {
        const x = Math.floor(hash2d(i, 11) * 512);
        const y = Math.floor(hash2d(i, 12) * 512);
        ctx.fillStyle = i % 3 === 0 ? 'rgba(104, 118, 66, 0.22)' : 'rgba(154, 134, 82, 0.18)';
        ctx.fillRect(x, y, 3, 2);
      }
      return configureTexture(c, true, 26, 26);
    });

    const bumpMap = cachedTexture('laterite_soil_bump', () => {
      const [c, ctx] = makeCanvas(256, 256);
      ctx.fillStyle = '#808080';
      ctx.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 3200; i++) {
        const x = Math.floor(hash2d(i, 21) * 256);
        const y = Math.floor(hash2d(i, 22) * 256);
        const shade = Math.floor(90 + hash2d(i, 23) * 80);
        ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
        ctx.fillRect(x, y, 2, 2);
      }
      return configureTexture(c, false, 26, 26);
    });

    return new THREE.MeshStandardMaterial({
      map,
      bumpMap,
      bumpScale: 0.18,
      roughness: 0.94,
      metalness: 0.02,
    });
  });
}

export function getAsphaltMaterial(repeatX = 18, repeatY = 2): THREE.MeshStandardMaterial {
  return cachedMaterial(`asphalt_${repeatX}_${repeatY}`, () => {
    const map = cachedTexture(`asphalt_albedo_${repeatX}_${repeatY}`, () => {
      const [c, ctx] = makeCanvas(256, 256);
      ctx.fillStyle = '#2B303A';
      ctx.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 4200; i++) {
        const x = Math.floor(hash2d(i, 5) * 256);
        const y = Math.floor(hash2d(i, 6) * 256);
        const v = Math.floor(32 + hash2d(i, 7) * 34);
        ctx.fillStyle = `rgb(${v},${v + 2},${v + 6})`;
        ctx.fillRect(x, y, 2, 2);
      }
      // Subtle road dust near edges
      ctx.fillStyle = 'rgba(130, 108, 82, 0.14)';
      ctx.fillRect(0, 0, 256, 18);
      ctx.fillRect(0, 238, 256, 18);
      return configureTexture(c, true, repeatX, repeatY);
    });
    const bumpMap = cachedTexture(`asphalt_bump_${repeatX}_${repeatY}`, () => {
      const [c, ctx] = makeCanvas(256, 256);
      ctx.fillStyle = '#808080';
      ctx.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 3600; i++) {
        const x = Math.floor(hash2d(i, 31) * 256);
        const y = Math.floor(hash2d(i, 32) * 256);
        const v = Math.floor(95 + hash2d(i, 33) * 70);
        ctx.fillStyle = `rgb(${v},${v},${v})`;
        ctx.fillRect(x, y, 2, 2);
      }
      return configureTexture(c, false, repeatX, repeatY);
    });
    return new THREE.MeshStandardMaterial({
      map,
      bumpMap,
      bumpScale: 0.06,
      roughness: 0.87,
      metalness: 0.04,
    });
  });
}

export function getUnpavedLateriteMaterial(): THREE.MeshStandardMaterial {
  return cachedMaterial('unpaved_laterite', () => {
    const map = cachedTexture('unpaved_laterite_map', () => {
      const [c, ctx] = makeCanvas(256, 256);
      ctx.fillStyle = '#9B6B46';
      ctx.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 3000; i++) {
        const x = Math.floor(hash2d(i, 41) * 256);
        const y = Math.floor(hash2d(i, 42) * 256);
        ctx.fillStyle = i % 2 === 0 ? 'rgba(176,120,76,0.28)' : 'rgba(105,68,42,0.26)';
        ctx.fillRect(x, y, 3, 2);
      }
      return configureTexture(c, true, 12, 2);
    });
    return new THREE.MeshStandardMaterial({
      map,
      roughness: 0.95,
      metalness: 0.01,
    });
  });
}

export function getConcreteSidewalkMaterial(): THREE.MeshStandardMaterial {
  return cachedMaterial('concrete_sidewalk', () => {
    const map = cachedTexture('concrete_sidewalk_map', () => {
      const [c, ctx] = makeCanvas(256, 256);
      ctx.fillStyle = '#9CA3AF';
      ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = 'rgba(75,85,99,0.45)';
      ctx.lineWidth = 2;
      for (let x = 0; x <= 256; x += 64) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, 256);
        ctx.stroke();
      }
      for (let i = 0; i < 2000; i++) {
        const x = Math.floor(hash2d(i, 51) * 256);
        const y = Math.floor(hash2d(i, 52) * 256);
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.07)';
        ctx.fillRect(x, y, 2, 2);
      }
      return configureTexture(c, true, 16, 2);
    });
    return new THREE.MeshStandardMaterial({
      map,
      roughness: 0.88,
      metalness: 0.03,
    });
  });
}

export function getGravelPadMaterial(): THREE.MeshStandardMaterial {
  return cachedMaterial('gravel_pad', () => {
    const map = cachedTexture('gravel_pad_map', () => {
      const [c, ctx] = makeCanvas(256, 256);
      ctx.fillStyle = '#6B7280';
      ctx.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 4500; i++) {
        const x = Math.floor(hash2d(i, 61) * 256);
        const y = Math.floor(hash2d(i, 62) * 256);
        const s = Math.floor(80 + hash2d(i, 63) * 85);
        ctx.fillStyle = `rgb(${s},${s},${s + 4})`;
        ctx.fillRect(x, y, 2, 2);
      }
      return configureTexture(c, true, 6, 6);
    });
    const bumpMap = cachedTexture('gravel_pad_bump', () => {
      const [c, ctx] = makeCanvas(256, 256);
      ctx.fillStyle = '#808080';
      ctx.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 4500; i++) {
        const x = Math.floor(hash2d(i, 64) * 256);
        const y = Math.floor(hash2d(i, 65) * 256);
        const s = Math.floor(60 + hash2d(i, 66) * 140);
        ctx.fillStyle = `rgb(${s},${s},${s})`;
        ctx.fillRect(x, y, 2, 2);
      }
      return configureTexture(c, false, 6, 6);
    });
    return new THREE.MeshStandardMaterial({
      map,
      bumpMap,
      bumpScale: 0.1,
      roughness: 0.94,
      metalness: 0.05,
    });
  });
}

export function getStuccoMaterial(tintHex: string): THREE.MeshStandardMaterial {
  return cachedMaterial(`stucco_${tintHex}`, () => {
    const bumpMap = cachedTexture('stucco_bump', () => {
      const [c, ctx] = makeCanvas(256, 256);
      ctx.fillStyle = '#808080';
      ctx.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 3800; i++) {
        const x = Math.floor(hash2d(i, 71) * 256);
        const y = Math.floor(hash2d(i, 72) * 256);
        const s = Math.floor(98 + hash2d(i, 73) * 58);
        ctx.fillStyle = `rgb(${s},${s},${s})`;
        ctx.fillRect(x, y, 2, 2);
      }
      return configureTexture(c, false, 3, 2);
    });
    const map = cachedTexture(`stucco_albedo_${tintHex}`, () => {
      const [c, ctx] = makeCanvas(256, 256);
      ctx.fillStyle = tintHex;
      ctx.fillRect(0, 0, 256, 256);
      // Subtle plaster weathering near lower plinth
      const grad = ctx.createLinearGradient(0, 210, 0, 256);
      grad.addColorStop(0, 'rgba(92,70,50,0)');
      grad.addColorStop(1, 'rgba(92,70,50,0.22)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 210, 256, 46);
      for (let i = 0; i < 1600; i++) {
        const x = Math.floor(hash2d(i, 75) * 256);
        const y = Math.floor(hash2d(i, 76) * 256);
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.04)';
        ctx.fillRect(x, y, 3, 2);
      }
      return configureTexture(c, true, 2, 1);
    });
    return new THREE.MeshStandardMaterial({
      map,
      bumpMap,
      bumpScale: 0.05,
      roughness: 0.86,
      metalness: 0.02,
    });
  });
}

export function getCorrugatedIronMaterial(tintHex: string, metalness = 0.48): THREE.MeshStandardMaterial {
  return cachedMaterial(`corrugated_${tintHex}_${metalness}`, () => {
    const bumpMap = cachedTexture('corrugated_bump', () => {
      const [c, ctx] = makeCanvas(256, 256);
      for (let x = 0; x < 256; x++) {
        const wave = Math.floor(128 + 115 * Math.sin((x / 256) * Math.PI * 32));
        ctx.fillStyle = `rgb(${wave},${wave},${wave})`;
        ctx.fillRect(x, 0, 1, 256);
      }
      return configureTexture(c, false, 3, 2);
    });
    const map = cachedTexture(`corrugated_albedo_${tintHex}`, () => {
      const [c, ctx] = makeCanvas(256, 256);
      ctx.fillStyle = tintHex;
      ctx.fillRect(0, 0, 256, 256);
      for (let x = 0; x < 256; x++) {
        const shade = Math.sin((x / 256) * Math.PI * 32);
        ctx.fillStyle = shade > 0 ? 'rgba(255,255,255,0.09)' : 'rgba(0,0,0,0.12)';
        ctx.fillRect(x, 0, 1, 256);
      }
      // Sheet lap seams
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.fillRect(0, 126, 256, 2);
      return configureTexture(c, true, 3, 2);
    });
    return new THREE.MeshStandardMaterial({
      map,
      bumpMap,
      bumpScale: 0.09,
      roughness: 0.48,
      metalness,
    });
  });
}

export function getSolarPanelMaterial(pvActive: boolean): THREE.MeshStandardMaterial {
  const key = pvActive ? 'solar_cells_active' : 'solar_cells_dark';
  return cachedMaterial(key, () => {
    const map = cachedTexture('solar_cells_albedo', () => {
      const [c, ctx] = makeCanvas(512, 256);
      ctx.fillStyle = '#0F254A';
      ctx.fillRect(0, 0, 512, 256);
      // 12x6 monocrystalline cell matrix
      const cols = 12;
      const rows = 6;
      const cw = 512 / cols;
      const ch = 256 / rows;
      for (let r = 0; r < rows; r++) {
        for (let col = 0; col < cols; col++) {
          const x = col * cw;
          const y = r * ch;
          ctx.fillStyle = (r + col) % 2 === 0 ? '#142F5E' : '#112952';
          ctx.fillRect(x + 2, y + 2, cw - 4, ch - 4);
          // Thin silver busbars
          ctx.fillStyle = 'rgba(203, 213, 225, 0.35)';
          ctx.fillRect(x + cw * 0.33, y + 2, 1, ch - 4);
          ctx.fillRect(x + cw * 0.66, y + 2, 1, ch - 4);
        }
      }
      // Silver cell grid lines
      ctx.strokeStyle = '#94A3B8';
      ctx.lineWidth = 1.5;
      for (let col = 0; col <= cols; col++) {
        ctx.beginPath();
        ctx.moveTo(col * cw, 0);
        ctx.lineTo(col * cw, 256);
        ctx.stroke();
      }
      for (let r = 0; r <= rows; r++) {
        ctx.beginPath();
        ctx.moveTo(0, r * ch);
        ctx.lineTo(512, r * ch);
        ctx.stroke();
      }
      return configureTexture(c, true, 1, 1);
    });
    return new THREE.MeshStandardMaterial({
      map,
      color: pvActive ? '#FFFFFF' : '#94A3B8',
      roughness: 0.16,
      metalness: 0.58,
      emissive: pvActive ? '#0B2447' : '#000000',
      emissiveIntensity: pvActive ? 0.18 : 0,
    });
  });
}

export function getBessContainerMaterial(): THREE.MeshStandardMaterial {
  return cachedMaterial('bess_container_steel', () => {
    const bumpMap = cachedTexture('bess_corrugation_bump', () => {
      const [c, ctx] = makeCanvas(256, 256);
      for (let x = 0; x < 256; x++) {
        const v = (x % 16) < 8 ? 170 : 90;
        ctx.fillStyle = `rgb(${v},${v},${v})`;
        ctx.fillRect(x, 0, 1, 256);
      }
      return configureTexture(c, false, 4, 1);
    });
    const map = cachedTexture('bess_container_albedo', () => {
      const [c, ctx] = makeCanvas(512, 256);
      ctx.fillStyle = '#E2E8F0';
      ctx.fillRect(0, 0, 512, 256);
      // Container steel ribs shading
      for (let x = 0; x < 512; x += 16) {
        ctx.fillStyle = 'rgba(15, 23, 42, 0.08)';
        ctx.fillRect(x, 0, 6, 256);
      }
      // Subtle safety stripe and technical markings
      ctx.fillStyle = '#0F766E';
      ctx.fillRect(0, 210, 512, 18);
      ctx.fillStyle = '#F59E0B';
      ctx.fillRect(18, 26, 72, 20);
      ctx.fillStyle = '#0F172A';
      ctx.font = 'bold 11px ui-monospace, monospace';
      ctx.fillText('HV BESS', 24, 40);
      ctx.fillStyle = '#1E293B';
      ctx.font = 'bold 14px system-ui, sans-serif';
      ctx.fillText('LiFePO4 ENERGY STORAGE · 720 kWh', 110, 42);
      return configureTexture(c, true, 1, 1);
    });
    return new THREE.MeshStandardMaterial({
      map,
      bumpMap,
      bumpScale: 0.08,
      roughness: 0.45,
      metalness: 0.42,
    });
  });
}

export function getTransformerTankMaterial(): THREE.MeshStandardMaterial {
  return cachedMaterial('transformer_tank_ansi61', () => {
    return new THREE.MeshStandardMaterial({
      color: '#6E7B85',
      roughness: 0.42,
      metalness: 0.52,
    });
  });
}

export function getPorcelainInsulatorMaterial(): THREE.MeshStandardMaterial {
  return cachedMaterial('porcelain_brown', () => {
    return new THREE.MeshStandardMaterial({
      color: '#5C3326',
      roughness: 0.18,
      metalness: 0.08,
    });
  });
}

export function getGalvanizedSteelMaterial(): THREE.MeshStandardMaterial {
  return cachedMaterial('galvanized_steel', () => {
    return new THREE.MeshStandardMaterial({
      color: '#9BA5B0',
      roughness: 0.36,
      metalness: 0.72,
    });
  });
}

export function getSpunConcretePoleMaterial(): THREE.MeshStandardMaterial {
  return cachedMaterial('spun_concrete_pole', () => {
    return new THREE.MeshStandardMaterial({
      color: '#A1A1AA',
      roughness: 0.88,
      metalness: 0.04,
    });
  });
}

export function getWoodPoleMaterial(): THREE.MeshStandardMaterial {
  return cachedMaterial('wood_pole_eucalyptus', () => {
    return new THREE.MeshStandardMaterial({
      color: '#5C4634',
      roughness: 0.9,
      metalness: 0.02,
    });
  });
}

export function getCopperMaterial(): THREE.MeshStandardMaterial {
  return cachedMaterial('copper_bus_earth', () => {
    return new THREE.MeshStandardMaterial({
      color: '#B4693E',
      roughness: 0.28,
      metalness: 0.85,
    });
  });
}

export function getTransformerNameplateTexture(ratedKva: number, hvKv: number, lvKv: number): THREE.CanvasTexture {
  return cachedTexture(`tx_nameplate_${ratedKva}_${hvKv}_${lvKv}`, () => {
    const [c, ctx] = makeCanvas(256, 128);
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(0, 0, 256, 128);
    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, 248, 120);
    ctx.fillStyle = '#E2E8F0';
    ctx.font = 'bold 20px ui-monospace, monospace';
    ctx.fillText(`${ratedKva} kVA · ONAN`, 18, 36);
    ctx.fillStyle = '#38BDF8';
    ctx.font = '16px ui-monospace, monospace';
    ctx.fillText(`HV ${hvKv} kV / LV ${lvKv} kV`, 18, 66);
    ctx.fillStyle = '#FBBF24';
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillText('50 Hz · Dyn11 · Representative', 18, 96);
    return configureTexture(c, true, 1, 1);
  });
}

export function getSafetySignTexture(title: string, subtitle: string): THREE.CanvasTexture {
  return cachedTexture(`sign_${title}_${subtitle}`, () => {
    const [c, ctx] = makeCanvas(256, 128);
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(0, 0, 256, 128);
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 8;
    ctx.strokeRect(6, 6, 244, 116);
    ctx.fillStyle = '#111827';
    ctx.font = 'bold 24px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(title, 128, 56);
    ctx.font = 'bold 17px ui-monospace, monospace';
    ctx.fillText(subtitle, 128, 92);
    return configureTexture(c, true, 1, 1);
  });
}
