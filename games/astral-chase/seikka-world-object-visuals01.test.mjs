import test from "node:test";
import assert from "node:assert/strict";
import { describeSeikkaWorldObjectVisual, getSeikkaInteractionPrompt } from "./seikka-world-object-visuals01.mjs";

test("each Seikka quest object has a distinct readable multi-part 3D model", () => {
  const kinds = ["blueprint","seed","island-seed","gateway","energy-core","hell-core"];
  const visuals = kinds.map(kind => describeSeikkaWorldObjectVisual({kind}));
  assert.deepEqual(visuals.map(item => item.kind), kinds);
  assert.ok(visuals.every(item => item.parts.length >= 2));
  assert.ok(visuals.every(item => item.parts.every(part =>
    ["sphere","box","cylinder","torus"].includes(part.shape) &&
    part.offset.length === 3 && part.scale.length === 3 &&
    part.scale.every(value => Number.isFinite(value) && value > 0) &&
    part.color.length === 3 && part.color.every(value => value >= 0 && value <= 1)
  )));
  assert.notDeepEqual(visuals[0].parts, visuals[3].parts);
  assert.notDeepEqual(visuals[1].parts, visuals[5].parts);
});

test("unknown object kinds fail closed with no visual parts", () => {
  assert.deepEqual(describeSeikkaWorldObjectVisual({kind:"missing"}), {kind:"unknown",parts:[]});
  assert.deepEqual(describeSeikkaWorldObjectVisual(null), {kind:"unknown",parts:[]});
});

test("contextual action prompt appears only for a valid nearby object", () => {
  assert.equal(getSeikkaInteractionPrompt(null), null);
  assert.equal(getSeikkaInteractionPrompt({actionId:"harvest-sky-seed"}), null);
  assert.deepEqual(getSeikkaInteractionPrompt({actionId:"harvest-sky-seed",label:"Taivaansiemen"}), {
    actionId:"harvest-sky-seed", label:"Taivaansiemen",
    text:"Toimi: Taivaansiemen", ariaLabel:"Toimi: Taivaansiemen"
  });
});
