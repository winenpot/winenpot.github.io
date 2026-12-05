/** A tetrakis hexahedron: a cube with one four-sided pyramid on each face. */
export type Point3 = readonly [number, number, number];
export type Face = readonly [number, number, number];

export function makeD24(): { vertices: Point3[]; faces: Face[] } {
  const vertices: Point3[] = [];
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) {
    vertices.push([x, y, z]);
  }
  const corners = new Map(vertices.map((p, index) => [p.join(','), index]));
  const faces: Face[] = [];
  const square: Array<readonly [number, number]> = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  for (let axis = 0; axis < 3; axis++) for (const side of [-1, 1]) {
    const apex: [number, number, number] = [0, 0, 0];
    apex[axis] = side * 1.5;
    const summit = vertices.push(apex) - 1;
    const [u, v] = [0, 1, 2].filter(i => i !== axis);
    const ring = square.map(([a, b]) => {
      const point = [0, 0, 0];
      point[axis] = side; point[u] = a; point[v] = b;
      const index = corners.get(point.join(','));
      if (index === undefined) throw new Error('D24 corner is missing');
      return index;
    });
    for (let i = 0; i < ring.length; i++) faces.push([summit, ring[i], ring[(i + 1) % ring.length]]);
  }
  return { vertices, faces };
}

const minus = (a: Point3, b: Point3): Point3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: Point3, b: Point3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Point3, b: Point3): Point3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const unit = (p: Point3): Point3 => {
  const length = Math.hypot(...p);
  return [p[0] / length, p[1] / length, p[2] / length];
};

/** One camera angle, perspective projection and directional face lighting. */
function orient(p: Point3): Point3 {
  const yaw = 0.64, pitch = -0.46, roll = -0.12;
  const x = p[0] * Math.cos(yaw) + p[2] * Math.sin(yaw);
  const z = -p[0] * Math.sin(yaw) + p[2] * Math.cos(yaw);
  const y = p[1] * Math.cos(pitch) - z * Math.sin(pitch);
  const depth = p[1] * Math.sin(pitch) + z * Math.cos(pitch);
  return [x * Math.cos(roll) - y * Math.sin(roll), x * Math.sin(roll) + y * Math.cos(roll), depth];
}

export function projectD24Faces() {
  const { vertices, faces } = makeD24();
  const light = unit([-0.55, 0.85, 1]);
  return faces.flatMap((face) => {
    const points = face.map(i => vertices[i]);
    const center: Point3 = [
      (points[0][0] + points[1][0] + points[2][0]) / 3,
      (points[0][1] + points[1][1] + points[2][1]) / 3,
      (points[0][2] + points[1][2] + points[2][2]) / 3,
    ];
    const raw = cross(minus(points[1], points[0]), minus(points[2], points[0]));
    const normal = unit(dot(raw, center) < 0 ? [-raw[0], -raw[1], -raw[2]] : raw);
    const facing = orient(normal);
    if (facing[2] <= 0) return [];
    const projected = points.map((point) => {
      const [x, y, z] = orient(point);
      const scale = 22 * 5 / (5 - z);
      return [(50 + x * scale).toFixed(2), (48 - y * scale).toFixed(2)];
    });
    const shade = Math.max(0, Math.min(5, Math.floor((dot(facing, light) + 0.3) * 4)));
    const depth = points.reduce((sum, p) => sum + orient(p)[2], 0) / 3;
    return [{ path: `M${projected[0].join(' ')} L${projected[1].join(' ')} L${projected[2].join(' ')} Z`, shade, depth }];
  }).sort((a, b) => a.depth - b.depth);
}
