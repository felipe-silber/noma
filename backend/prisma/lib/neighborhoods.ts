import { readFileSync } from 'fs';
import { join } from 'path';

/**
 * Descobre o distrito oficial e o bairro de um ponto em São Paulo.
 *
 *  - Distrito: polígonos dos 96 distritos do GeoSampa (Prefeitura de São Paulo,
 *    CC BY-SA 4.0) em `prisma/data/distritos-sp.geojson`. É o campo estável,
 *    usado em filtros e rankings.
 *  - Bairro: o ponto de bairro do OpenStreetMap (© colaboradores do OSM, ODbL)
 *    mais próximo dentro do mesmo distrito, até 1,5 km — mais fino que o
 *    distrito ("Vila Madalena" dentro de Pinheiros). Sem nenhum perto, vale o
 *    nome do distrito.
 */

type Ring = number[][]; // [lng, lat]
type Polygon = Ring[]; // [contorno, ...buracos]

interface DistrictFeature {
  properties: { codigo: string; nome: string; subprefeitura: string };
  geometry: { type: 'Polygon'; coordinates: Polygon } | { type: 'MultiPolygon'; coordinates: Polygon[] };
}

interface District {
  name: string;
  bbox: [number, number, number, number];
  polygons: Polygon[];
}

interface Bairro {
  name: string;
  lat: number;
  lng: number;
}

const DATA_DIR = join(__dirname, '..', 'data');
/** O arquivo oficial vem em maiúsculas sem acento; esses dois não existem acentuados no OSM. */
const NAME_FIXES: Record<string, string> = { CARRAO: 'Carrão', SAUDE: 'Saúde' };
const MAX_BAIRRO_METERS = 1500;

export function normalize(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

/** "JARDIM DA SAUDE" / "tatuapé" → "Jardim da Saude" / "Tatuapé". */
export function titleCase(value: string): string {
  const lower = new Set(['da', 'das', 'de', 'do', 'dos', 'e']);
  return value
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .map((word, i) => (i > 0 && lower.has(word) ? word : word.charAt(0).toUpperCase() + word.slice(1)))
    .join(' ');
}

function meters(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371000;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

/** Ray casting: o ponto está dentro do anel? */
function inRing(lng: number, lat: number, ring: Ring): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    const crosses = yi > lat !== yj > lat && lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi;
    if (crosses) inside = !inside;
  }
  return inside;
}

function inPolygon(lng: number, lat: number, polygon: Polygon): boolean {
  const [outer, ...holes] = polygon;
  if (!inRing(lng, lat, outer)) return false;
  return !holes.some((hole) => inRing(lng, lat, hole));
}

export class NeighborhoodResolver {
  private readonly districts: District[];
  /** Bairros do OSM já agrupados pelo distrito em que caem. */
  private readonly bairrosByDistrict = new Map<string, Bairro[]>();

  constructor(dataDir = DATA_DIR) {
    const geo = JSON.parse(readFileSync(join(dataDir, 'distritos-sp.geojson'), 'utf8')) as {
      features: DistrictFeature[];
    };
    const osm = JSON.parse(readFileSync(join(dataDir, 'bairros-osm-sp.json'), 'utf8')) as {
      nome: string;
      lat: number;
      lng: number;
    }[];

    // Nome acentuado do distrito copiado do OSM ("BELEM" → "Belém").
    const accented = new Map<string, string>();
    for (const b of osm) if (!accented.has(normalize(b.nome))) accented.set(normalize(b.nome), b.nome);

    this.districts = geo.features.map((feature) => {
      const polygons =
        feature.geometry.type === 'Polygon' ? [feature.geometry.coordinates] : feature.geometry.coordinates;
      let minLng = Infinity;
      let minLat = Infinity;
      let maxLng = -Infinity;
      let maxLat = -Infinity;
      for (const polygon of polygons) {
        for (const [lng, lat] of polygon[0]) {
          if (lng < minLng) minLng = lng;
          if (lng > maxLng) maxLng = lng;
          if (lat < minLat) minLat = lat;
          if (lat > maxLat) maxLat = lat;
        }
      }
      const raw = feature.properties.nome;
      return {
        name: NAME_FIXES[raw] ?? accented.get(normalize(raw)) ?? titleCase(raw),
        bbox: [minLng, minLat, maxLng, maxLat],
        polygons,
      };
    });

    for (const b of osm) {
      const district = this.district(b.lat, b.lng);
      if (!district) continue;
      const list = this.bairrosByDistrict.get(district);
      const entry = { name: b.nome, lat: b.lat, lng: b.lng };
      if (list) list.push(entry);
      else this.bairrosByDistrict.set(district, [entry]);
    }
  }

  /** Nome do distrito que contém o ponto, ou null fora do município. */
  district(lat: number, lng: number): string | null {
    for (const d of this.districts) {
      const [minLng, minLat, maxLng, maxLat] = d.bbox;
      if (lng < minLng || lng > maxLng || lat < minLat || lat > maxLat) continue;
      if (d.polygons.some((polygon) => inPolygon(lng, lat, polygon))) return d.name;
    }
    return null;
  }

  resolve(lat: number, lng: number): { district: string | null; neighborhood: string | null } {
    const district = this.district(lat, lng);
    if (!district) return { district: null, neighborhood: null };

    let best: Bairro | null = null;
    let bestDistance = MAX_BAIRRO_METERS;
    for (const bairro of this.bairrosByDistrict.get(district) ?? []) {
      const distance = meters(lat, lng, bairro.lat, bairro.lng);
      if (distance <= bestDistance) {
        best = bairro;
        bestDistance = distance;
      }
    }
    return { district, neighborhood: best?.name ?? district };
  }
}
