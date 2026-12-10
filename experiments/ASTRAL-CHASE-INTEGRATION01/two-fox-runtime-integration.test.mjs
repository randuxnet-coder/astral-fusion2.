import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const source=await readFile(new URL("../../board-source/board/pupupeli/game.js",import.meta.url),"utf8");
const patch=await readFile(new URL("./publish.mjs",import.meta.url),"utf8");

test("build integration anchors the rabbit as player and spawns two fox AI actors",()=>{
 const original="actorWorld=actorSimulation?.createActorWorld?.()||null;if(actorWorld){actorWorld.rabbit.x=-2.8;actorWorld.rabbit.z=-1.6;actorWorld.fox.x=0;actorWorld.fox.z=0;actorWorld.fox.yaw=Math.PI;actorWorld.snake.x=1.7;actorWorld.snake.z=1.3;actorWorld.selected='fox';}";
 assert.ok(source.includes(original),"original actor initialization anchor changed");
 assert.ok(patch.includes("actorWorld.fox2.x=-3.8;actorWorld.fox2.z=3.2;actorWorld.snake.x=1.7;actorWorld.snake.z=1.3;actorWorld.selected='rabbit';"));
 assert.ok(patch.includes("let selectedCharacter='rabbit';let parts=actorParts.rabbit.map"));
});

test("build integration renders both foxes with the shared fox model",()=>{
 assert.ok(source.includes("const modelParts=actorParts[kind]||[];"));
 assert.ok(patch.includes("const modelParts=actorParts[kind==='fox2'?'fox':kind]||[];"));
 assert.ok(source.includes("for(const kind of ['rabbit','fox','snake'])"));
 assert.ok(patch.includes("for(const kind of ['rabbit','fox','fox2','snake'])"));
});

test("both AI foxes are in the runtime simulation and local test suite",async()=>{
 assert.ok(source.includes("actorSimulation?.stepActorWorld"));
 assert.ok(patch.includes("actorWorld.fox2.x=-3.8"));
 const packageJson=JSON.parse(await readFile(new URL("../../package.json",import.meta.url),"utf8"));
 assert.ok(packageJson.scripts["test:seikka:fox-chase"].includes("actor-simulation.test.mjs"));
});
