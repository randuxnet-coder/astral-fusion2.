/**
 * Astral/Fusion 2 — CP-R0 maintenance hand-off contract (isolated prototype).
 * This is intentionally NOT wired to the live reactor or chalkboard.
 * No installer, solver mutator, GPU replacement, network or storage access.
 */
export const TRANSFER_SCHEMA = "astral.maintenance.part-transfer.v1";

const copy = value => JSON.parse(JSON.stringify(value));
const fail = reason => { throw new TypeError("ASTRAL_TRANSFER_" + reason); };
const str = (s, limit = 128) => (
  typeof s === "string" && s.length >= 1 && s.length <= limit && !/[\x00-\x1f]/.test(s)
);
const finite = n => Number.isFinite(n) && Math.abs(n) <= 1e9;
const vec3 = v => Array.isArray(v) && v.length === 3 && v.every(finite);
const arrayOfVec3 = x => Array.isArray(x) && x.length > 0 &&
  x.length <= 50000 && x.every(vec3);
const idxPairs = (edges, vertexCount) =>
  edges === undefined || (
    Array.isArray(edges) && edges.length <= 100000 &&
    edges.every(e => Array.isArray(e) && e.length === 2 &&
      e.every(i => Number.isInteger(i) && i >= 0 && i < vertexCount))
  );
const idxTriples = (faces, vertexCount) =>
  faces === undefined || (
    Array.isArray(faces) && faces.length <= 100000 &&
    faces.every(t => Array.isArray(t) && t.length === 3 &&
      t.every(i => Number.isInteger(i) && i >= 0 && i < vertexCount))
  );
function validateMesh(mesh) {
  if (!Array.isArray(mesh) || mesh.length < 1 || mesh.length > 4096) fail("MESH_COUNT");
  const keys = new Set();
  for (const part of mesh) {
    if (!str(part?.name) || keys.has(part.name)) fail("MESH_NAME");
    keys.add(part.name);
    if (!arrayOfVec3(part.points)) fail("XYZ");
    if (!idxPairs(part.edges, part.points.length)) fail("EDGES");
    if (!idxTriples(part.faces, part.points.length)) fail("FACES");
    if (part.materialId !== undefined && !str(part.materialId)) fail("MATERIAL_ID");
  }
}
function validateConnections(connections) {
  if (!Array.isArray(connections) || connections.length > 1024 ||
      !connections.every(c => str(c?.name) && str(c?.kind) && vec3(c?.position)))
    fail("CONNECTIONS");
}
function validateMount(mount) {
  if (!mount || !Array.isArray(mount.matrix) ||
      mount.matrix.length !== 16 || !mount.matrix.every(finite))
    fail("MOUNT_MATRIX");
  if (!str(mount.coordinateSystem) || mount.coordinateSystem !== "xyz") fail("COORDINATES");
  if (!["source-model-units","mm","m"].includes(mount.units)) fail("EXPLICIT_UNITS");
  // The source explicitly supplies a reversible transform; no guessed scales.
}
function ensureReactorSlot(status, id, geometryId) {
  if (!status || status.capacity !== 1 || !status.slot ||
      status.slot.id !== id || status.slot.geometry !== geometryId)
    fail("SERVICE_SLOT_MISMATCH");
  if (!Array.isArray(status.detached) || status.detached.length !== 1 ||
      status.detached[0].id !== id || status.detached[0].geometry !== geometryId ||
      status.count !== 1)
    fail("SERVICE_SLOT_NOT_RESERVED");
  if (status.oneOriginalCanvas === false || status.renderDuplication === true ||
      status.solverWrites > 0) fail("REACTOR_INVARIANT");
}
/**
 * Safely CAPTURES a read-only transfer from an already detached CP209 part.
 * cp209Install is never invoked. Caller must retain the original service slot.
 */
export function createOutboundTransfer({ status, component, ticketId }) {
  if (!str(ticketId, 200)) fail("TICKET_ID");
  if (!str(component?.id) || !str(component?.geometryId)) fail("PART_ID");
  ensureReactorSlot(status, component.id, component.geometryId);
  validateMount(component.mount);
  validateMesh(component.mesh);
  const connections = component.connections || [];
  validateConnections(connections);
  return copy({
    schema: TRANSFER_SCHEMA,
    ticketId,
    direction: "reactor-to-chalkboard",
    origin: {module: "reactor", slotId: "CP209:1",
      partId: component.id, geometryId: component.geometryId},
    retention: {serviceSlotMustStayReserved: true,
      reactorSourceMustNotChange: true, installationAllowed: false},
    units: component.mount.units,
    mount: component.mount,
    component: {id: component.id, geometryId: component.geometryId,
      mount: component.mount, mesh: component.mesh, connections}
  });
}
export function openOnChalkboard(transfer) {
  if (transfer?.schema !== TRANSFER_SCHEMA ||
      transfer?.direction !== "reactor-to-chalkboard" ||
      !str(transfer.ticketId, 200) ||
      transfer.origin?.module !== "reactor" ||
      transfer.retention?.serviceSlotMustStayReserved !== true ||
      transfer.retention?.installationAllowed !== false ||
      transfer.origin?.partId !== transfer.component?.id ||
      transfer.origin?.geometryId !== transfer.component?.geometryId)
    fail("TRANSFER_ENVELOPE");
  validateMount(transfer.mount);
  validateMesh(transfer.component.mesh);
  validateConnections(transfer.component.connections);
  validateMount(transfer.component.mount);
  if (transfer.units !== transfer.component.mount.units ||
      JSON.stringify(transfer.mount) !== JSON.stringify(transfer.component.mount))
    fail("SOURCE_MOUNT_MISMATCH");
  const draft = copy(transfer.component);
  return {ticketId: transfer.ticketId,
    original: copy(transfer.component),
    draft,
    source: copy(transfer.origin),
    state: "editing-copy",
    reactorSlotReleased: false};
}
/**
 * A proposed return is not an installation command.
 * Caller must run engineering/maintenance validation in the reactor later.
 */
export function proposeReturnToService({transfer, draft, currentServiceStatus}) {
  const opened = openOnChalkboard(transfer);
  ensureReactorSlot(currentServiceStatus,
    transfer.origin.partId, transfer.origin.geometryId);
  if (!draft || draft.id !== opened.source.partId ||
      draft.geometryId !== opened.source.geometryId) fail("WRONG_RETURN_PART");
  validateMount(draft.mount);
  validateMesh(draft.mesh);
  validateConnections(draft.connections);
  if (draft.mount.units !== transfer.units) fail("UNITS_CHANGED");
  const unchanged = JSON.stringify(draft) === JSON.stringify(opened.original);
  return copy({
    schema: "astral.maintenance.return-proposal.v1",
    sourceTicketId: transfer.ticketId,
    targetSlot: copy(opened.source),
    proposal: {component: draft, geometryUnchanged: unchanged},
    state: "requires-maintenance-review",
    installationAuthorized: false,
    requiresChecks: ["dimensions","connectors","materials","position",
      "clearances","isolation","refill-and-reconnection","model-physics-separation"]
  });
}
