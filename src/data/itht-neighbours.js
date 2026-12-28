import { planOutlineKey } from "./plan-guard.js";
import numbers from "./numbered-room-hints.json" with { type: "json" };

// Contact on the source plan only. The hints don't participate in routing.
// Row fields are label, wing, outline signature and adjoining catalogue IDs.
// A shared boundary is never a door. The tests check every listed pair.
const outlines = {
  "2n7": ["Л-103", "Л", "090b12c5"],
  "2nk": ["Л-101а", "Л", "3b6357ba"],
  "2nx": ["Л-103а", "Л", "b574adb9"],
  "2o8": ["K-103б", "К", "94dcf330", "2n7", "2nx"],
  "2o9": ["Л-103в", "Л", "54830f48", "2nk", "2o8"],
  "2pj": ["Н-105", "Н", "185e6348"],
  "2pk": ["Н-116-а", "Н", "5268091f", "2pp", "2qi"],
  "2pm": ["Н-113-1", "Н", "ad50d852", "2pv", "2r2"],
  "2pn": ["Н-105", "Н", "39bc3445", "2qg", "2q5"],
  "2pp": ["Н-116-в", "Н", "ad201f0b", "2pk", "2ql"],
  "2pr": ["Н-114", "Н", "539b58de", "2r2"],
  "2ps": ["Н-103.8", "Н", "8d40bbd6"],
  "2pv": ["Н-113-2", "Н", "3194f19c", "2pm", "2rl"],
  "2pw": ["Н-105", "Н", "fc15d803"],
  "2px": ["Н-111, Н-112", "Н", "3c07d555", "2rb", "2r0"],
  "2py": ["Н-103.2", "Н", "c17dc63a"],
  "2q0": ["Н-103.3", "Н", "43e04dae"],
  "2q3": ["Н-103", "Н", "eeb85122", "2q6", "2rc"],
  "2q5": ["Н-105", "Н", "147aa7b4", "2pw", "2pn"],
  "2q6": ["Н-103.5", "Н", "ca23a03b", "2q3", "2rp"],
  "2qb": ["Н-111, Н-112", "Н", "12bfbac0", "2r0", "2pm"],
  "2qc": ["Н-109", "Н", "029cfb30", "2rb", "2qm"],
  "2qg": ["Н-105", "Н", "6df43142"],
  "2qi": ["Н-116-в", "Н", "7b4205d4", "2qu", "2pk"],
  "2ql": ["К-115", "К", "7e97f23f"],
  "2qm": ["Н-109", "Н", "b9e5f06f", "2qc", "2qr"],
  "2qo": ["Н-105", "Н", "6685f280", "2pj", "2qg"],
  "2qr": ["Н-109", "Н", "8f0f16b8", "2rb", "2qm"],
  "2qu": ["К-115", "К", "5a07ce53"],
  "2r0": ["Н-111, Н-112", "Н", "c1a5a542", "2r2", "2pm"],
  "2r2": ["Н-113", "Н", "36ffe6bc", "2pr", "2pm"],
  "2ra": ["Н-111, Н-112", "Н", "341240af", "2r0", "2rf"],
  "2rb": ["Н-110", "Н", "d0948167", "2qr", "2px"],
  "2rc": ["Н-103.1", "Н", "97a16c10", "2q0", "2ps"],
  "2rf": ["Н-111, Н-112", "Н", "899698c9", "2rb", "2r0"],
  "2rj": ["Н-105", "Н", "c4be629b", "2pj", "2pw"],
  "2rk": ["Н-103.9", "Н", "691de718"],
  "2rl": ["Н-113-3", "Н", "c3edeb71", "2pv", "2r2"],
  "2rp": ["Н-103.4", "Н", "5e80f14f", "2q6", "2q0"],
  "2rq": ["Н-104", "Н", "b2792d71", "2py", "2rk"],
  // 3-22 is nearby on the same sheet, without a shared boundary.
  "4e9": ["3-22", null, "535ebde7", "4gb"],
  "4gb": ["Актовый зал", null, "630c1efe"],
  "4gk": ["З-08", "З", "3a593b69", "4gb", "4gz"],
  "4gz": ["З-09", "З", "0b91410b", "4gb", "4gk"],
  "6u3": ["Химический склад", null, "fb4e6252", "6u8"],
  "6u6": ["Химический склад", null, "15034489", "6u3"],
  "6u8": ["О-609", "О", "c0e0ac07"],
  "6u9": ["Химический склад", null, "83ae81a6", "6u6"],
  "6uh": ["О-605", "О", "bb313974"],
  "6uj": ["Химический склад", null, "90ccab40", "6u8"],
  "6ul": ["Химический склад", null, "f553f762", "6u8"],
  "6um": ["О-605", "О", "3281df44", "6ur", "6uh"],
  "6ur": ["О-604", "О", "e366ccda"],
};
const sheets = {
  "v-86-floor1": [
    "v-86--floor-3--",
    "f6116753e02191d83ac044aa480549aacbc0efbdfe60a7eef7f1c3e7098283fb",
  ],
  "v-86-floor2": [
    "v-86--floor-4--",
    "a96754c89d9517b89dcac3304648085969d3f2b72c4c2b3605d610ce59eec06b",
  ],
  "v-86-floor6": [
    "v-86--floor-8--",
    "6b2080e79aee03e79bf631feb9154962824bf9f7ee027e4a70143fe4cbd7fdb7",
  ],
};
function atDoor(area, doors) {
  return doors.some((d) => {
    if (!d?.a || !d.b || d.roomId === area.id) return true;
    const [x, z] = d.a.map((v, k) => (v + d.b[k]) / 2);
    return area.points.some(([u, v], i, ring) => {
      const [a, b] = ring[(i + 1) % ring.length],
        dx = a - u,
        dz = b - v;
      const t = Math.max(
        0,
        Math.min(1, ((x - u) * dx + (z - v) * dz) / (dx * dx + dz * dz || 1)),
      );
      return Math.hypot(u + dx * t - x, v + dz * t - z) < 0.015;
    });
  });
}
function display(p) {
  const hint = numbers[p.id];
  return hint?.[0] === p.label
    ? p.label + " (" + hint[1] + " из " + hint[2] + ")"
    : p.label;
}
export function planNeighbourHint(room, floor) {
  if (
    floor?.campusId !== "v-86" ||
    floor.units !== "meters" ||
    !Array.isArray(floor.doors) ||
    !Array.isArray(floor.polygons)
  )
    return null;
  const sheet = sheets[floor.id],
    id = room?.roomId || room?.id;
  if (
    !sheet ||
    !id?.startsWith(sheet[0]) ||
    room.kind !== "room" ||
    room.floorId !== floor.id ||
    (room.campusId && room.campusId !== "v-86") ||
    floor.source?.svgSha256 !== sheet[1]
  )
    return null;
  const key = id.slice(sheet[0].length);
  const spec = outlines[key];
  if (
    !Array.isArray(spec) ||
    spec.length < 4 ||
    spec[0] !== room.label ||
    spec[1] !== room.building
  )
    return null;
  const checked = (s) => {
    const p = floor.polygons.find((a) => a.id === sheet[0] + s),
      [label, wing, signature] = outlines[s];
    return p?.kind === "room" &&
      p.label === label &&
      p.building === wing &&
      planOutlineKey(p) === signature
      ? p
      : null;
  };
  const area = checked(key);
  if (
    !area ||
    atDoor(area, floor.doors) ||
    !room.center ||
    !area.center ||
    Math.hypot(
      room.center[0] - area.center[0],
      room.center[1] - area.center[1],
    ) > 0.001
  )
    return null;
  if (key === "4e9") {
    const hall = checked(spec[3]);
    return hall
      ? {
          label: "Ориентир на плане",
          note: "Отметка «3-22» рядом с актовым залом. Корпус и вход в помещение не подтверждены. Сверьте номер на месте.",
          viaRoomId: hall.id,
          viaLabel: "актовый зал",
        }
      : null;
  }
  const adjacent = spec.slice(3).map(checked);
  if (adjacent.some((a) => !a)) return null;
  let via = adjacent[0],
    note;
  if (room.label === "Химический склад") {
    // Only three of the five outlines border О-609 directly. Check
    // the whole cluster before referring to it collectively.
    if (!["6u3", "6uj", "6ul", "6u6", "6u9", "6u8"].every(checked)) return null;
    via = checked("6u8");
    note =
      "На листе пять отметок склада у О-609. Вход в эту часть склада не отмечен.";
  } else if (via.id === "v-86--floor-4--4gb") {
    note =
      "На плане эта комната граничит с актовым залом. Уточните вход на месте. Проход через зал не подтверждён.";
  } else {
    const names = adjacent.map(display);
    const contacts = names.map((t) => "«" + t + "»").join(" и ");
    note =
      "На плане рядом " +
      (names.length === 1 ? "отметка " : "отметки ") +
      contacts +
      ". Дверь в выбранную комнату не отмечена.";
  }
  return {
    label: "Ориентир на плане",
    note,
    adjoining: adjacent.map((p) => p.id),
    viaRoomId: via.id,
    viaLabel: via.label === "Актовый зал" ? "актовый зал" : display(via),
  };
}
