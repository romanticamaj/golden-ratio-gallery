/**
 * The gallery index is itself a golden-rectangle subdivision. Each "room" is a
 * landscape golden rectangle; its first `perRoom` squares hold works in spiral
 * order, the remaining squares + the eye hold the room label.
 * All coordinates are fractions of the room (x, w of width; y, h of height).
 */
import { PHI } from "./phi";
import type { Orientation } from "./orient";
import { goldenSubdivide } from "./subdivide";

export interface Tile {
  room: number;
  slot: number; // 0 = largest
  item: number; // index into the item list, or -1 for a decorative tile
  x: number;
  y: number;
  w: number;
  h: number;
}

export const ROOM_PATTERN: Orientation[] = [
  { rotation: 0, flipX: false },
  { rotation: 0, flipX: true },
];

export function goldenRooms(n: number, perRoom = 5, decorative = 2): Tile[][] {
  const rooms: Tile[][] = [];
  const roomCount = Math.ceil(n / perRoom);
  let item = 0;
  for (let r = 0; r < roomCount; r++) {
    const o = ROOM_PATTERN[r % ROOM_PATTERN.length];
    const depth = perRoom + decorative;
    const { squares, rest } = goldenSubdivide({ x: 0, y: 0, w: PHI, h: 1 }, o, depth);
    const tiles: Tile[] = squares.map((s, slot) => ({
      room: r,
      slot,
      item: slot < perRoom && item < n ? item++ : -1,
      x: s.x / PHI,
      y: s.y,
      w: s.size / PHI,
      h: s.size,
    }));
    tiles.push({ room: r, slot: depth, item: -1, x: rest.x / PHI, y: rest.y, w: rest.w / PHI, h: rest.h });
    rooms.push(tiles);
  }
  return rooms;
}
