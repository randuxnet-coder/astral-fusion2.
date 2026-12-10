// Seikka world object placement and proximity-gated interaction 01.
// Objects are placed only on cells reachable from the active world's spawn.
import { worldToFieldCell, isFieldCellWalkable } from "./seikka-field-core01.mjs";

const TASKS = Object.freeze({
  surface: Object.freeze([
    { actionId: "discover-sky-blueprint", kind: "blueprint", label: "Taivaskoneen piirustus" },
    { actionId: "harvest-sky-seed", kind: "seed", label: "Taivaansiemen" }
  ]),
  sky: Object.freeze([
    { actionId: "activate-sky-gateway", kind: "gateway", label: "Taivasportin ohjain" },
    { actionId: "install-hell-core", kind: "energy-core", label: "Energiavoimalan ydinpaikka" },
    { actionId: "grow-sky-island", kind: "island-seed", label: "Saaren kasvualusta" }
  ]),
  hell: Object.freeze([
    { actionId: "recover-hell-core", kind: "hell-core", label: "Tulivuoren energiaydin" }
  ])
});
const finite = Number.isFinite;
const key = cell => cell.row + ":" + cell.col;
const distance = (a,b) => Math.hypot(a.x-b.x,a.z-b.z);

function availableTasks(snapshot) {
  const state = snapshot?.progression;
  const world = snapshot?.activeWorld;
  if (!state || !TASKS[world] || !Array.isArray(state.completedActions)) return [];
  const done = new Set(state.completedActions);
  const inventory = state.inventory || {};
  return TASKS[world].filter(task => {
    if (done.has(task.actionId)) return false;
    if (task.actionId === "install-hell-core") return (inventory["hell-core"] || 0) > 0;
    if (task.actionId === "grow-sky-island") return !!state.worldProgress?.sky?.islandGrowthUnlocked && (inventory["sky-seed"] || 0) > 0;
    if (task.actionId === "activate-sky-gateway") return (inventory["sky-blueprint"] || 0) > 0;
    return true;
  });
}

function reachableCells(field, start) {
  if (!field?.cells?.length || !field.bounds || !finite(field.cellSize)) return [];
  const origin = worldToFieldCell(field, start);
  if (!origin || !isFieldCellWalkable(field, origin)) return [];
  const queue = [{ ...origin, steps: 0 }], seen = new Set([key(origin)]), found = [];
  for (let cursor = 0; cursor < queue.length; cursor++) {
    const cell = queue[cursor];
    const point = field.cells[cell.row][cell.col];
    found.push({ row: cell.row, col: cell.col, x: point.x, y: point.y, z: point.z, steps: cell.steps });
    for (const [dr,dc] of [[1,0],[-1,0],[0,1],[0,-1]]) {
      const next = { row: cell.row+dr, col: cell.col+dc }, id = key(next);
      if (seen.has(id) || !isFieldCellWalkable(field,next)) continue;
      seen.add(id); queue.push({ ...next, steps: cell.steps + 1 });
    }
  }
  return found;
}

export function createSeikkaWorldInteractables({ snapshot, field, start, minimumSpacing = 1.8 } = {}) {
  const tasks = availableTasks(snapshot);
  if (!tasks.length || !start || !finite(start.x) || !finite(start.z)) return Object.freeze([]);
  const cells = reachableCells(field,start).filter(cell => distance(cell,start) >= 1.8);
  if (cells.length < tasks.length) return Object.freeze([]);
  cells.sort((a,b) => a.steps-b.steps || a.row-b.row || a.col-b.col);
  const selected = [];
  for (let index=0; index<tasks.length; index++) {
    const targetIndex = Math.min(cells.length-1, Math.max(0, Math.round((index+1)/(tasks.length+1)*(cells.length-1))));
    let candidate = cells[targetIndex];
    if (selected.some(item => distance(item,candidate) < minimumSpacing)) {
      candidate = cells.find(cell => !selected.some(item => distance(item,cell) < minimumSpacing)) || null;
    }
    if (!candidate) return Object.freeze([]);
    selected.push(candidate);
  }
  return Object.freeze(tasks.map((task,index) => Object.freeze({
    ...task, world: snapshot.activeWorld,
    position: Object.freeze({ x:selected[index].x, y:selected[index].y, z:selected[index].z }),
    interactionRadius: 1.25
  })));
}

export function findNearbySeikkaInteractable(interactables, player, radius = 1.25) {
  if (!Array.isArray(interactables) || !player || !finite(player.x) || !finite(player.z) || !finite(radius) || radius <= 0) return null;
  let nearest = null, nearestDistance = Infinity;
  for (const item of interactables) {
    const d = distance(item.position,player);
    const limit = Math.min(radius,item.interactionRadius);
    if (d <= limit && d < nearestDistance) { nearest=item; nearestDistance=d; }
  }
  return nearest ? Object.freeze({ actionId:nearest.actionId,kind:nearest.kind,label:nearest.label,distance:nearestDistance }) : null;
}

export function evaluateSeikkaWorldInteraction({ snapshot, interactables, player, actionId, radius = 1.25 } = {}) {
  if (!snapshot?.progression || typeof actionId !== "string" || !player || !finite(player.x) || !finite(player.z) || !Array.isArray(interactables)) return Object.freeze({ accepted:false,reason:"invalid-request" });
  const item = (interactables || []).find(candidate => candidate.actionId === actionId && candidate.world === snapshot.activeWorld);
  if (!item) return Object.freeze({ accepted:false,reason:"object-unavailable" });
  if (snapshot.progression.completedActions.includes(actionId)) return Object.freeze({ accepted:false,reason:"already-completed" });
  if (distance(item.position,player) > Math.min(radius,item.interactionRadius)) return Object.freeze({ accepted:false,reason:"out-of-range" });
  return Object.freeze({ accepted:true,reason:"in-range",actionId });
}
