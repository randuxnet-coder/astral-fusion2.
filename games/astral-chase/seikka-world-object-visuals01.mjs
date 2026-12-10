// Seikka world-object visuals and contextual touch action prompt 01.
const PARTS = Object.freeze({
  blueprint: Object.freeze([
    Object.freeze({ shape:"box", offset:[0,.18,0], scale:[.48,.055,.34], rotation:[0,0,0], color:[.88,.72,.42] }),
    Object.freeze({ shape:"sphere", offset:[-.42,.18,0], scale:[.075,.20,.075], rotation:[0,0,0], color:[.70,.47,.23] }),
    Object.freeze({ shape:"sphere", offset:[.42,.18,0], scale:[.075,.20,.075], rotation:[0,0,0], color:[.70,.47,.23] })
  ]),
  seed: Object.freeze([
    Object.freeze({ shape:"sphere", offset:[0,.22,0], scale:[.18,.30,.16], rotation:[0,0,-.12], color:[.28,.88,.36] }),
    Object.freeze({ shape:"sphere", offset:[-.16,.43,0], scale:[.20,.07,.08], rotation:[0,0,-.55], color:[.12,.62,.28] }),
    Object.freeze({ shape:"sphere", offset:[.16,.43,0], scale:[.20,.07,.08], rotation:[0,0,.55], color:[.12,.62,.28] })
  ]),
  "island-seed": Object.freeze([
    Object.freeze({ shape:"sphere", offset:[0,.22,0], scale:[.19,.30,.17], rotation:[0,0,-.12], color:[.34,.96,.46] }),
    Object.freeze({ shape:"sphere", offset:[-.17,.44,0], scale:[.22,.075,.08], rotation:[0,0,-.58], color:[.16,.72,.34] }),
    Object.freeze({ shape:"sphere", offset:[.17,.44,0], scale:[.22,.075,.08], rotation:[0,0,.58], color:[.16,.72,.34] })
  ]),
  gateway: Object.freeze([
    Object.freeze({ shape:"torus", offset:[0,.63,0], scale:[.62,.76,.10], rotation:[0,0,0], color:[1,.70,.16] }),
    Object.freeze({ shape:"cylinder", offset:[-.58,.38,0], scale:[.12,.76,.12], rotation:[0,0,0], color:[.83,.57,.18] }),
    Object.freeze({ shape:"cylinder", offset:[.58,.38,0], scale:[.12,.76,.12], rotation:[0,0,0], color:[.83,.57,.18] })
  ]),
  "energy-core": Object.freeze([
    Object.freeze({ shape:"sphere", offset:[0,.38,0], scale:[.25,.36,.25], rotation:[0,0,.12], color:[1,.48,.12] }),
    Object.freeze({ shape:"torus", offset:[0,.38,0], scale:[.48,.48,.075], rotation:[0,0,0], color:[1,.78,.20] })
  ]),
  "hell-core": Object.freeze([
    Object.freeze({ shape:"sphere", offset:[0,.38,0], scale:[.27,.39,.27], rotation:[0,0,.18], color:[1,.20,.08] }),
    Object.freeze({ shape:"torus", offset:[0,.38,0], scale:[.50,.50,.08], rotation:[0,0,0], color:[1,.46,.08] }),
    Object.freeze({ shape:"sphere", offset:[-.30,.20,0], scale:[.09,.16,.09], rotation:[0,0,-.3], color:[.86,.12,.06] }),
    Object.freeze({ shape:"sphere", offset:[.30,.20,0], scale:[.09,.16,.09], rotation:[0,0,.3], color:[.86,.12,.06] })
  ])
});

export function describeSeikkaWorldObjectVisual(item) {
  if (!item || typeof item.kind !== "string" || !PARTS[item.kind]) return Object.freeze({ kind:"unknown", parts:Object.freeze([]) });
  return Object.freeze({ kind:item.kind, parts:PARTS[item.kind] });
}

export function getSeikkaInteractionPrompt(nearby) {
  if (!nearby || typeof nearby.actionId !== "string" || typeof nearby.label !== "string") return null;
  return Object.freeze({
    actionId: nearby.actionId,
    label: nearby.label,
    text: "Toimi: " + nearby.label,
    ariaLabel: "Toimi: " + nearby.label
  });
}
