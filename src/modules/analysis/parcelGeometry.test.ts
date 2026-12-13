import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computePolygonMetrics,
  estimateRecommendedMaxTurbines,
  haversineDistanceM,
} from './parcelGeometry';

test('haversineDistanceM computes ~111.2 km per degree of latitude', () => {
  const dist = haversineDistanceM({ lat: 39.0, lng: 32.0 }, { lat: 40.0, lng: 32.0 });
  assert.ok(dist > 110_500 && dist < 111_800, `Unexpected distance: ${dist}`);
});

test('computePolygonMetrics computes accurate area and centroid for a ~1 km² parcel', () => {
  // At ~39°N, 0.009 deg lat ≈ 1000m, 0.01158 deg lng ≈ 1000m -> ~1,000,000 m² (100 ha)
  const square = [
    { lat: 39.0, lng: 32.0 },
    { lat: 39.0, lng: 32.01158 },
    { lat: 39.009, lng: 32.01158 },
    { lat: 39.009, lng: 32.0 },
  ];
  const m = computePolygonMetrics(square);
  assert.equal(m.isValidArea, true);
  assert.equal(m.vertexCount, 4);
  assert.ok(m.areaM2 > 950_000 && m.areaM2 < 1_050_000, `areaM2=${m.areaM2}`);
  assert.ok(m.areaHectare > 95 && m.areaHectare < 105, `areaHectare=${m.areaHectare}`);
  assert.ok(Math.abs(m.centroid.lat - 39.0045) < 0.0005);
  assert.ok(Math.abs(m.centroid.lng - 32.0058) < 0.0005);
});

test('computePolygonMetrics returns invalid area for fewer than 3 vertices', () => {
  const m = computePolygonMetrics([
    { lat: 38.28, lng: 26.37 },
    { lat: 38.29, lng: 26.38 },
  ]);
  assert.equal(m.isValidArea, false);
  assert.equal(m.areaM2, 0);
  assert.ok(m.perimeterM > 1000);
});

test('estimateRecommendedMaxTurbines scales with parcel area and rotor size', () => {
  assert.equal(estimateRecommendedMaxTurbines(500, 77), 0);
  assert.equal(estimateRecommendedMaxTurbines(15_000, 77), 1);
  assert.ok(estimateRecommendedMaxTurbines(500_000, 77) >= 4);
});

test('computePolygonMetrics keeps centroid within parcel bounding box on self-intersecting bowtie vertices', () => {
  const bowtie = [
    { lat: 39.0, lng: 32.0 },
    { lat: 39.01, lng: 32.01 },
    { lat: 39.0, lng: 32.01 },
    { lat: 39.01, lng: 32.0 },
  ];
  const m = computePolygonMetrics(bowtie);
  assert.ok(m.centroid.lat >= 39.0 && m.centroid.lat <= 39.01, `Out-of-bounds lat=${m.centroid.lat}`);
  assert.ok(m.centroid.lng >= 32.0 && m.centroid.lng <= 32.01, `Out-of-bounds lng=${m.centroid.lng}`);
});
