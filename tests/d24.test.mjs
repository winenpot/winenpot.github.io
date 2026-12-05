import test from 'node:test';
import assert from 'node:assert/strict';
import { makeD24, projectD24Faces } from '../src/lib/d24.ts';

test('d24 uses 24 triangular faces, 14 vertices and 36 unique edges', () => {
  const { vertices, faces } = makeD24();
  assert.equal(vertices.length, 14);
  assert.equal(faces.length, 24);
  assert.equal(new Set(faces.flat()).size, 14);
  const edges = new Set(faces.flatMap(([a, b, c]) => [[a, b], [b, c], [c, a]]
    .map(([u, v]) => [u, v].sort((x, y) => x - y).join('-'))));
  assert.equal(edges.size, 36);
  assert.ok(faces.every(f => f.length === 3 && f.every(i => Number.isInteger(i) && i >= 0 && i < vertices.length)));
});

test('visible dice faces are projected inside the icon with directional shading', () => {
  const facets = projectD24Faces();
  assert.ok(facets.length >= 7 && facets.length <= 17, 'front-facing facets only');
  assert.ok(new Set(facets.map(f => f.shade)).size >= 3, 'light and shadow separate the facets');
  for (const facet of facets) {
    assert.match(facet.path, /^M[\d. -]+ L[\d. -]+ L[\d. -]+ Z$/);
    const coordinates = [...facet.path.matchAll(/-?\d+(?:\.\d+)?/g)].map(m => Number(m[0]));
    assert.equal(coordinates.length, 6);
    assert.ok(coordinates.every(n => Number.isFinite(n) && n >= 5 && n <= 95), 'facet stays inside the SVG viewBox');
    assert.ok(facet.shade >= 0 && facet.shade <= 5);
  }
});
