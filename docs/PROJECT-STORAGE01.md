# PROJECT-STORE01A — shared project storage, staged migration

Base / rollback: `14f8e9ccb61553b378ec12bbcaf4bcaa19864461` (MENU-CORE01W1 green).
User decision: a project save must include its actual dependencies, not merely its XYZ proxies. No production deployment.

## Scope of this checkpoint

- Central explicit project-field registry, with owning modules and JSON/raw text validation. Existing D16ZK project API and list stay the single project library. Legacy packets without 3MF remain readable; a locally saved legacy 3MF packet may be upgraded only if its original archive still exists.
- Source audit: 02CZ, animator D05A, app.js, Muistitaulu, D16C/J/K/L/S/T/U/V, D14 terrain/light/excavation, K04M/T/O/W/V and D12. Animator's scene record already contains entries, scene objects, routes, timeline and circus. Newly registered drawing links/anchors, current note, pose, fur/image textures, wizard starter and workdesk mode. No copying arbitrary localStorage or account/preferences/history/test/service data.
- 3MF original ZIP files are captured by stable referenced ID, validated, stored with packet, checked for conflicting IDs, and restored before geometry. D12 validates the actual archive and referenced part indexes before opening/importing. Native mesh parser recreates missing derived print records on reload; existing records are retained. The test uses a second fresh browser context with no prior archives or print database.
- Recovery is written before modifying live fields; rollback includes newly added archive entries. Unknown/invalid fields, absent resource, unsupported assembly dependency, size/quota failures are errors, never partial success.
- **Not full coverage yet:** other IndexedDB assembly parts (reactor meshes, generated supports, arbitrary assemblyKey records) need their own resource provider and cross-store rollback. Their save is deliberately blocked rather than silently dropping data. Separate historical/local model catalogs, user UI preferences, journal, temporary session state and diagnostic logs are not project data in this phase; complete remaining-module audit and classify ambiguous keys before expanding. New registry fields require version migration policy. Large project packets need dedicated IndexedDB/project package storage rather than duplicating archives in localStorage. Current size limits are explicit and quota errors preserve current work. No claim of device validation or all-project completeness until remaining tests/providers are done.

## Acceptance

1. Original 3MF test remains exact; save real project after import, verify source archive and current note.
2. Reject a packet missing its required archive; no changes to current workspace.
3. In fresh browser context, import, open, reload, hydrate original XYZ mesh and reconstruct derived print record; same draft/3MF ID, archive, dimensions and triangles.
4. Existing 7 browser regressions, source/build checks and performance baseline remain required. Physical phone test is separate.

## PROJECT-STORE01B — exact assembly resource provider

- A is green (CI 46233379358). B uses the native print-library IndexedDB: capture only scene-referenced records and recursive supportFor/derivedFrom dependencies, preserve exact triangle coordinates and metadata, validate counts and finite coordinates, and include 3MF source archives if referenced by these records. Missing or extra dependencies fail closed. Legacy packets lacking required assembly records are rejected, not silently opened.
- Restore stages immutable missing rows in a single IndexedDB transaction, refuses same-ID different data, then writes recovery and scene state. On local-state failure roll back newly staged records. Crash-safe cross-store journaling and concurrent-tab coordination are not yet implemented; no existing rows are overwritten. Local project packet size/quota remains limited until dedicated project IndexedDB storage.
- Browser tests extend A with original exact tetrahedron meshes and a separate support record, verify dependency closure, reject a missing parent, import/open in fresh context and compare restored complete records including all coordinates. Physical device and large real reactor/support projects still require validation.

## PROJECT-STORE01C — packet capacity and migration

- B green: CI 46234868703. Named packets and previous-work recovery now use dedicated IndexedDB with separate metadata and packet stores. Index and packet insert/delete are atomic; eight-item policy remains. Old index and packet copies are migrated together once and retained intact, including old recovery. Deleting a migrated item does not resurrect it after reload. Preview packets use isolated session-specific DB names; no production DB access in the pilot.
- Browser tests keep A/B, add an exact >5 MiB packet and reload, plus legacy import/delete/reload. The size ceiling for portable resources remains 12 MiB, and live native state and original 3MF archives still use localStorage; thus opening very large 3MF projects may fail closed. Dedicated live archive storage and crash-safe cross-store journal/other-tab coordination are not finished. No blanket unlimited capacity claim.
