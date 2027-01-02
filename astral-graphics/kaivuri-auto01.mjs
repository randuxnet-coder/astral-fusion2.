// Kaivurin automaattikaivuu — puhdas tilakone (ei DOMia, ei Babylonia).
// Demo kytkee sen koneen funktioihin (driveControl, kaivuriDigAtBucket,
// depositKaivuriSoil); testit ajavat sitä feikkiympäristöllä.
// (Mika 2027-01-02 16:32: käyttäjä valitsee kaivu- ja purkupaikan,
// automatiikka jatkaa kunnes käyttäjä puuttuu väliin.)
// V1: vain etuasema (ETUPÄÄ). Autoajo on yksinkertainen seuranta
// kohti kohdetta — taikurin A*-reititin on 0,5 m kävelijälle,
// ei 10 m koneelle. Automaatti on koneen ohjelma: se jatkuu
// vaikka taikuri jäisi 30 m kauko-ohjauksen kantaman ulkopuolelle.
import {
  KAIVURI_SOIL_CAPACITY_FRONT_M3,
  KAIVURI_SOIL_DUMP_MIN_M3,
} from "../games/senatintori-kentta01.mjs";

// Saavutusraja: koneen katsotaan olevan kohteella, kun sen
// keskipiste on tämän verran merkitystä paikasta.
export const KAIVURI_AUTO_ARRIVE_M = 1.5;
// Jumiutuminen: käsketty eteenpäin mutta paikka ei muutu
// tämän ajan — automaatti pysähtyy ("kone jumissa").
export const KAIVURI_AUTO_STUCK_SECONDS = 5;
// Kaivu yhden kauhallisen välein (Kaiva-napin yksi kaivu
// 0,18 m; täysi etukauha 7,8 m³ täyttyy ~6 kaivulla).
export const KAIVURI_AUTO_DIG_INTERVAL_S = 0.4;

export function createKaivuriAuto({
  capacityM3 = KAIVURI_SOIL_CAPACITY_FRONT_M3,
  arriveM = KAIVURI_AUTO_ARRIVE_M,
  stuckSeconds = KAIVURI_AUTO_STUCK_SECONDS,
  digIntervalS = KAIVURI_AUTO_DIG_INTERVAL_S,
} = {}) {
  return {
    running: false,
    // idle | dig | driveToDump | dump | driveToDig | stopped
    phase: "idle",
    digSpot: null, // {x, z}
    dumpSpot: null, // {x, z}
    // manual | stuck | no-dig | dump-failed | no-target
    stopReason: null,
    // Käynnistyksen eston syy: "dig" | "dump" | "dig+dump" | null
    notice: null,
    capacityM3,
    arriveM,
    stuckSeconds,
    digIntervalS,
    digTimer: 0,
    lastX: null,
    lastZ: null,
    stillTime: 0,
  };
}

export function kaivuriAutoMarkDig(auto, x, z) {
  auto.digSpot = { x, z };
  auto.notice = null;
}

export function kaivuriAutoMarkDump(auto, x, z) {
  auto.dumpSpot = { x, z };
  auto.notice = null;
}

export function kaivuriAutoMissing(auto) {
  if (!auto.digSpot && !auto.dumpSpot) return "dig+dump";
  if (!auto.digSpot) return "dig";
  if (!auto.dumpSpot) return "dump";
  return null;
}

// Käynnistys vaatii molemmat paikat; muuten palauttaa false
// ja notice kertoo mikä puuttuu (tilarivi näyttää sen).
// Jos kone on jo kaivupaikalla, aloitetaan kaivusta,
// muuten ajetaan ensin kaivupaikalle.
export function kaivuriAutoStart(auto, x, z) {
  const missing = kaivuriAutoMissing(auto);
  if (missing) {
    auto.notice = missing;
    return false;
  }
  auto.running = true;
  auto.stopReason = null;
  auto.notice = null;
  auto.digTimer = 0;
  auto.lastX = null;
  auto.lastZ = null;
  auto.stillTime = 0;
  auto.phase = Math.hypot(auto.digSpot.x - x, auto.digSpot.z - z) <= auto.arriveM
    ? "dig"
    : "driveToDig";
  return true;
}

// Idempotentti: pysäytys kun automaatti ei käy ei tee mitään
// (manuaaliset syötteet kutsuvat tätä joka ruudulla).
export function kaivuriAutoStop(auto, reason) {
  if (!auto.running) return;
  auto.running = false;
  auto.phase = "stopped";
  auto.stopReason = reason;
}

// Seuranta kohti kohdetta driveControl-akselien muodossa.
// Keula on (sin(yaw), cos(yaw)), joten suuntima on
// atan2(dx, dz). Ohjaus rajataan alle ravan rajan (0,82):
// täysi sivuttaisvipu valitsisi sivuttaisajon, ei käännöstä.
// Kaasu 0 kun keula on yli ~57° sivussa — kone kääntyy
// paikallaan ennen kuin ajaa eteenpäin.
export function kaivuriAutoSteer(x, z, heading, tx, tz) {
  const dx = tx - x;
  const dz = tz - z;
  const dist = Math.hypot(dx, dz);
  const bearing = Math.atan2(dx, dz);
  let err = bearing - heading;
  while (err > Math.PI) err -= Math.PI * 2;
  while (err < -Math.PI) err += Math.PI * 2;
  const steering = Math.max(-0.8, Math.min(0.8, err * 1.5));
  const throttle = Math.abs(err) > 1.0 ? 0 : 0.8;
  return { throttle, steering, dist, err };
}

// Yksi askel. env: { x, z, heading, load: () => m³,
// dig: () => kaivettu m³ (0 = ei tuottanut mitään),
// dump: () => true jos kippaus onnistui,
// drive: (throttle, steering, dt) => void }.
export function kaivuriAutoStep(auto, env, dt) {
  if (!auto.running) return;
  const stepDt = Math.max(0, Math.min(dt, 0.1));
  if (auto.phase === "dig") {
    if (env.load() >= auto.capacityM3 - 0.001) {
      auto.phase = "driveToDump";
      auto.lastX = null;
      auto.lastZ = null;
      auto.stillTime = 0;
      return;
    }
    auto.digTimer += stepDt;
    if (auto.digTimer >= auto.digIntervalS) {
      auto.digTimer = 0;
      const dug = env.dig();
      if (!(dug > 0)) {
        kaivuriAutoStop(auto, "no-dig");
        return;
      }
    }
    return;
  }
  if (auto.phase === "dump") {
    // Kauha on voinut tyhjentyä jo ajossa (kallistuskippaus) —
    // silloin ei ole mitään kipattavaa, jatketaan kaivamaan.
    if (env.load() <= KAIVURI_SOIL_DUMP_MIN_M3) {
      auto.phase = "driveToDig";
      auto.lastX = null;
      auto.lastZ = null;
      auto.stillTime = 0;
      return;
    }
    if (env.dump()) {
      auto.phase = "driveToDig";
      auto.lastX = null;
      auto.lastZ = null;
      auto.stillTime = 0;
    } else {
      kaivuriAutoStop(auto, "dump-failed");
    }
    return;
  }
  // driveToDump | driveToDig
  const target = auto.phase === "driveToDump" ? auto.dumpSpot : auto.digSpot;
  if (!target) {
    kaivuriAutoStop(auto, "no-target");
    return;
  }
  const { throttle, steering, dist } = kaivuriAutoSteer(
    env.x, env.z, env.heading, target.x, target.z);
  if (dist <= auto.arriveM) {
    auto.phase = auto.phase === "driveToDump" ? "dump" : "dig";
    auto.digTimer = 0;
    auto.lastX = null;
    auto.lastZ = null;
    auto.stillTime = 0;
    return;
  }
  // Jumiutuminen: käsketty eteenpäin mutta paikka ei muutu.
  // Paikallaan kääntyminen (throttle 0) ei ole jumiutumista.
  if (auto.lastX !== null) {
    const moved = Math.hypot(env.x - auto.lastX, env.z - auto.lastZ);
    if (throttle > 0 && moved < 0.001) auto.stillTime += stepDt;
    else auto.stillTime = 0;
    if (auto.stillTime >= auto.stuckSeconds) {
      kaivuriAutoStop(auto, "stuck");
      return;
    }
  }
  auto.lastX = env.x;
  auto.lastZ = env.z;
  env.drive(throttle, steering, stepDt);
}
