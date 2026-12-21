import * as THREE from "three";

/**
 * Sort a bone's triangles into named pieces, by where the middle of each triangle falls.
 * The pieces share the original vertex buffers, so nothing is copied and a dent in the bone shows in every piece.
 */
export function splitGeometry<K extends string>(
  geometry: THREE.BufferGeometry,
  names: readonly K[],
  pieceAt: (center: THREE.Vector3) => K,
): Record<K, THREE.BufferGeometry> {
  const position = geometry.getAttribute("position");
  const normal = geometry.getAttribute("normal");
  const index = geometry.getIndex();
  const count = index ? index.count : position.count;
  const vertexAt = (i: number) => (index ? index.getX(i) : i);

  const triangles = Object.fromEntries(names.map((n) => [n, [] as number[]])) as Record<K, number[]>;
  const center = new THREE.Vector3();
  const corner = new THREE.Vector3();
  for (let i = 0; i < count; i += 3) {
    const corners = [vertexAt(i), vertexAt(i + 1), vertexAt(i + 2)];
    center.set(0, 0, 0);
    for (const v of corners) center.add(corner.fromBufferAttribute(position, v));
    triangles[pieceAt(center.divideScalar(3))].push(...corners);
  }

  const pieces = names.map((n) => {
    const piece = new THREE.BufferGeometry();
    piece.setAttribute("position", position);
    piece.setAttribute("normal", normal);
    piece.setIndex(triangles[n]);
    return [n, piece];
  });
  return Object.fromEntries(pieces) as Record<K, THREE.BufferGeometry>;
}
