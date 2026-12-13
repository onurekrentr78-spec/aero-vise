export interface LatLngPoint {
  lat: number;
  lng: number;
}

export interface PolygonAreaMetrics {
  vertexCount: number;
  isValidArea: boolean;
  areaM2: number;
  areaDecare: number; // dönüm (1.000 m²)
  areaHectare: number; // 10.000 m²
  perimeterM: number;
  centroid: LatLngPoint;
}

const EARTH_RADIUS_M = 6_371_008.8;
const DEG_TO_RAD = Math.PI / 180;

/**
 * Computes Haversine surface distance in meters between two geographic coordinates.
 */
export function haversineDistanceM(a: LatLngPoint, b: LatLngPoint): number {
  const dLat = (b.lat - a.lat) * DEG_TO_RAD;
  const dLng = (b.lng - a.lng) * DEG_TO_RAD;
  const lat1 = a.lat * DEG_TO_RAD;
  const lat2 = b.lat * DEG_TO_RAD;
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h = sinLat * sinLat + Math.cos(lat1) * Math.cos(lat2) * sinLng * sinLng;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(h)));
}

/**
 * Computes spherical geodesic polygon area (m², decare/dönüm, hectare),
 * perimeter (m), and geometric centroid for a parcel polygon drawn on the map.
 */
export function computePolygonMetrics(points: LatLngPoint[]): PolygonAreaMetrics {
  const n = points.length;
  if (n === 0) {
    return {
      vertexCount: 0,
      isValidArea: false,
      areaM2: 0,
      areaDecare: 0,
      areaHectare: 0,
      perimeterM: 0,
      centroid: { lat: 0, lng: 0 },
    };
  }

  const avgLat = points.reduce((acc, p) => acc + p.lat, 0) / n;
  const avgLng = points.reduce((acc, p) => acc + p.lng, 0) / n;

  if (n < 3) {
    const perimeterM = n === 2 ? haversineDistanceM(points[0], points[1]) : 0;
    return {
      vertexCount: n,
      isValidArea: false,
      areaM2: 0,
      areaDecare: 0,
      areaHectare: 0,
      perimeterM: Math.round(perimeterM),
      centroid: { lat: Number(avgLat.toFixed(4)), lng: Number(avgLng.toFixed(4)) },
    };
  }

  // Local equirectangular projection around centroid (accurate to <0.1% for parcels up to tens of km)
  const cosLat = Math.cos(avgLat * DEG_TO_RAD);
  const projected = points.map((p) => ({
    x: (p.lng - avgLng) * DEG_TO_RAD * EARTH_RADIUS_M * cosLat,
    y: (p.lat - avgLat) * DEG_TO_RAD * EARTH_RADIUS_M,
  }));

  let shoelace2 = 0;
  let cxNum = 0;
  let cyNum = 0;
  let perimeterM = 0;

  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const cross = projected[i].x * projected[j].y - projected[j].x * projected[i].y;
    shoelace2 += cross;
    cxNum += (projected[i].x + projected[j].x) * cross;
    cyNum += (projected[i].y + projected[j].y) * cross;
    perimeterM += haversineDistanceM(points[i], points[j]);
  }

  const areaM2 = Math.abs(shoelace2) / 2;

  let centroidLat = avgLat;
  let centroidLng = avgLng;
  if (Math.abs(shoelace2) > 1e-6) {
    const cx = cxNum / (3 * shoelace2);
    const cy = cyNum / (3 * shoelace2);
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (const pt of projected) {
      if (pt.x < minX) minX = pt.x;
      if (pt.x > maxX) maxX = pt.x;
      if (pt.y < minY) minY = pt.y;
      if (pt.y > maxY) maxY = pt.y;
    }
    // Guard against self-intersecting ("bowtie") polygons whose near-zero shoelace2
    // would otherwise project the centroid outside the parcel's bounding box
    if (cx >= minX && cx <= maxX && cy >= minY && cy <= maxY) {
      centroidLat = avgLat + cy / (EARTH_RADIUS_M * DEG_TO_RAD);
      centroidLng = avgLng + cx / (EARTH_RADIUS_M * DEG_TO_RAD * Math.max(0.01, cosLat));
    }
  }

  return {
    vertexCount: n,
    isValidArea: areaM2 >= 10,
    areaM2: Math.round(areaM2),
    areaDecare: Number((areaM2 / 1000).toFixed(2)),
    areaHectare: Number((areaM2 / 10_000).toFixed(2)),
    perimeterM: Math.round(perimeterM),
    centroid: {
      lat: Number(centroidLat.toFixed(4)),
      lng: Number(centroidLng.toFixed(4)),
    },
  };
}

/**
 * Estimates practical turbine capacity count that fits inside a given parcel area
 * using conservative 3.5D × 5D aerodynamic micro-siting spacing (with minimum 1 turbine
 * if parcel covers basic foundation & setback pad).
 */
export function estimateRecommendedMaxTurbines(areaM2: number, rotorDiameterM: number): number {
  if (!Number.isFinite(areaM2) || areaM2 <= 0) return 0;
  const safeD = Math.max(8, rotorDiameterM);
  const padMinArea = safeD <= 25 ? 400 : 2500;
  if (areaM2 < padMinArea) return 0;
  const footprintPerTurbine = 3.5 * safeD * (5 * safeD);
  return Math.max(1, Math.min(50, Math.floor(areaM2 / footprintPerTurbine) || 1));
}
