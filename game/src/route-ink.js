// Click-to-route: the mouse sets a waypoint, the route is drawn dashed over
// corridors the robot has actually found, and the robot drives it until any
// key press takes back control. The route is the decision, drawn — and a
// plate turn voids it, which is exactly the decision that matters.

import { idx, isFloor, shortestPath } from './maze-gen.js';

// A route may end AT a closed gate (so the player can plot a course
// to the barred door) but never passes through one without opening it.
export function findInkRoute(world, target) {
  const { maze } = world.level;
  if (!isFloor(maze, target.x, target.y)) return null;
  const blocked = new Set(
    world.level.gates.filter((g) => !g.open).map((g) => idx(maze, g.x, g.y)),
  );
  const targetIdx = idx(maze, target.x, target.y);
  const targetIsGate = blocked.has(targetIdx);
  if (targetIsGate) blocked.delete(targetIdx);
  const path = shortestPath(maze, { x: world.hero.x, y: world.hero.y }, target, blocked);
  if (!path || path.length < 2) return null;
  // Only found corridors may be routed over: no free knowledge of the dark.
  const found = path.every((p, i) => i === 0 || world.explored.has(idx(maze, p.x, p.y)) || targetIsGate && i === path.length - 1);
  return found ? path : null;
}

export function setWaypoint(world, target) {
  const route = findInkRoute(world, target);
  if (!route) {
    world.message = 'That corridor is still unfound — scan it or drive it first.';
    world.messageT = 2.2;
    return false;
  }
  world.route = route;
  world.waypoint = { ...target };
  world.message = `Route plotted — ${route.length - 1} tiles. Any key takes back control.`;
  world.messageT = 2.2;
  return true;
}

export function clearRoute(world) {
  world.route = null;
  world.waypoint = null;
}
