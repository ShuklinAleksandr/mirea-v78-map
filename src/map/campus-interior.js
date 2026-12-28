import { withAltairFloor } from "../data/altair.js";
import { altairClasses } from "./altair-classes.js";
import { altairLabs } from "./altair-labs.js";
import { altairLobby } from "./altair.js";
import { conferenceInterior } from "./conference.js";
import { cosmosInterior } from "./cosmos.js";
import { withLaserFloor } from "../data/v316.js";
import { withSituationFloor } from "../data/situation-centre.js";
import { withGeoFloor } from "../data/b217.js";
import { withRadioFloor, withAssemblyFloor } from "../data/radio-labs.js";
import { withIndustryFloor } from "../data/g201.js";
import { industryInterior } from "./g201.js";
import { withGLabFloor } from "../data/g-labs.js";
import { withObservedDoors } from "../data/observed-doors.js";
import { gLabInterior } from "./g-labs.js";
import { radioInterior } from "./radio-labs.js";
import { geoInterior } from "./b217.js";
import { situationInterior } from "./situation-centre.js";
import { laserInterior } from "./v316.js";
import { digitalInterior } from "./g302.js";
import { g322Interior } from "./g322.js";
import { dClassInterior } from "./d-class.js";
import { furnishIitRoom } from "./iit-interior.js";
import { landmarkKit } from "./landmark-kit.js";
import {
  classroomKind,
  classroomObstacles,
  classroomPlan,
} from "./classroom-layout.js";
import { rGalleryInterior } from "./r-gallery.js";
import { withPhysicalFloor } from "../data/o-physical.js";
import { withCatalysisFloor } from "../data/catalysis.js";
import { catalysisInterior } from "./catalysis.js";
import { withAnalysisFloor } from "../data/o-analysis.js";
import { analysisInterior } from "./o-analysis.js";
import { withComputersFloor } from "../data/o-computers.js";
import { computersInterior } from "./o-computers.js";
import { withTPairFloor } from "../data/t-pair.js";
import { materialsInterior } from "./stromynka-materials.js";
import { instrumentsInterior } from "./stromynka-instruments.js";
import { electronicsInterior } from "./stromynka-electronics.js";
import { forensicInterior } from "./stromynka-399.js";
import { vrBayInterior } from "./stromynka-vr.js";
import { classInterior } from "./stromynka-classes.js";
import { printerInterior } from "./stromynka-printers.js";
import { sLabInterior } from "./stromynka-labs.js";
import { tPairInterior } from "./t-pair.js";
import { withBioFloor } from "../data/t119.js";
import { bioInterior } from "./t119.js";
import { physicalInterior } from "./o-physical.js";
import { withOUpperFloor } from "../data/o-upper.js";
import { withOLabFloor } from "../data/o-labs.js";
import { withKClassesFloor } from "../data/k-classes.js";
import { oUpperInterior } from "./o-upper.js";
import { oLabInterior } from "./o-labs.js";
import { kClassesInterior } from "./k-classes.js";
import { t310Interior } from "./t310.js";
import { withRGalleryFloor } from "../data/r-gallery.js";
import { withT310Floor } from "../data/t310.js";
import { museumInterior } from "./itht-museum.js";
import { withMuseumFloor } from "../data/itht-museum.js";
import { classroomDetails } from "./classroom-detail.js";
import { furnishedLectureHall } from "./lecture-hall.js";
export { studySpace } from "./classroom-layout.js";
import {
  assemblyHall,
  localFrame,
  withContactShadows,
  tileFinish,
  table,
  chair,
  porcelain,
  cornflower,
  maple,
  iron,
  walnut,
} from "./interior-furniture.js";
import { withStromynkaFloor } from "../data/stromynka-towers.js";
import { adminInterior } from "./stromynka-gallery.js";
import { stromynkaInterior } from "./stromynka-interior.js";
import { polymerInterior } from "./pirogovskaya-machines.js";
import { amphitheatres } from "./pirogovskaya-halls.js";
import { printedApproaches } from "./pirogovskaya-thresholds.js";
import { pirogovskayaInterior, labBench } from "./pirogovskaya-interior.js";
import { signalGalleryInterior } from "./pirogovskaya-gallery.js";
import { vernadsky78Interior } from "./vernadsky78-interior.js";
import { createV86Interior } from "./vernadsky86-interior.js";

function furnish(kit, details, p, plan) {
  const { frame, hall, labOffset, desks } = plan;
  const { x, z, angle } = frame;
  const room = localFrame(kit, x, z, angle);
  if (hall) return furnishedLectureHall(room, hall);
  if (labOffset) {
    for (const side of [-1, 1])
      labBench(room, side * labOffset, 0, Math.PI / 2);
    return;
  }
  const warm = p.id.startsWith("s-20-") || p.id.startsWith("mp-1-");
  const support = localFrame(details.inRoom(frame), x, z, angle);
  if (plan.board) {
    const { u, v, width } = plan.board;
    // The top rail stays below the 1.2 m cutaway wall. Back-to-back
    // boards in neighbouring rooms should not read as a double board.
    room.box(u, 0.775, v, width, 0.79, 0.076, 0x367766);
    support.box(u, 0.775, v - 0.058, width, 0.795, 0.048, 0x8997a2);
    for (const side of [-1, 1]) {
      support.box(
        u,
        0.775 + side * 0.375,
        v + 0.031,
        width,
        0.046,
        0.069,
        0xc0cac7,
      );
      support.box(
        u + side * (width / 2 - 0.022),
        0.775,
        v + 0.031,
        0.044,
        0.737,
        0.069,
        0xc0cac7,
      );
    }
    // Wide boards are a pair of panels in one frame.
    if (width > 3.8)
      support.box(u, 0.775, v + 0.035, 0.055, 0.704, 0.062, 0xc0cac7);
    support.box(u, 0.4, v + 0.071, width - 0.1, 0.034, 0.042, iron);
  }
  if (plan.teacher) {
    const { u, v, span, depth, chair: offset } = plan.teacher;
    table(room, u, v, span, depth, 0xe3b481, 0, support.box);
    support.box(
      u,
      0.478,
      v + depth / 2 - 0.084,
      span - 0.17,
      0.413,
      0.055,
      walnut,
    );
    chair(support, u, v - offset, Math.PI, 0x445667);
  }
  for (const [i, { u, v, span, seats, short }] of desks.entries()) {
    table(
      room,
      u,
      seats ? v - (short ? 0.183 : 0.167) : v,
      span,
      seats ? (short ? 0.46 : 0.619) : 0.48,
      warm ? porcelain : maple,
      0,
      support.box,
    );
    const offsets =
      seats === 2 ? [-span * 0.25, span * 0.25] : seats ? [0] : [];
    for (const dx of offsets)
      chair(
        support,
        u + dx,
        v + (short ? 0.191 : 0.298),
        0,
        warm && i % 2 ? 0xc07546 : cornflower,
      );
  }
}

export function createCampusInterior(floor, flatGeometry, shapes) {
  floor = withIndustryFloor(floor);
  floor = withGLabFloor(
    floor.id === "v-78-floor3" ? withObservedDoors(floor) : floor,
  );
  floor = withAssemblyFloor(withGeoFloor(withRadioFloor(floor)));
  floor = withSituationFloor(
    withLaserFloor(withAltairFloor(withStromynkaFloor(floor))),
  );
  // The merged classroom on level 2 shortens the source polygon array.
  shapes ??= floor.polygons;
  floor = withCatalysisFloor(withComputersFloor(withAnalysisFloor(floor)));
  floor = withBioFloor(
    withTPairFloor(withPhysicalFloor(withOUpperFloor(withOLabFloor(floor)))),
  );
  floor = withKClassesFloor(
    withRGalleryFloor(withT310Floor(withMuseumFloor(floor))),
  );
  const id = floor.id?.split("-floor")[0];
  if (!["s-20", "mp-1", "v-78", "v-86"].includes(id)) return null;
  const kit = withContactShadows(
    landmarkKit("Ориентиры и обстановка · " + id, 0.14),
  );
  const areas = new Map(floor.polygons.map((p, i) => [p.id, shapes[i]]));
  const details = classroomDetails(kit);
  const props = ["v-78-floor1", "v-78-floor2", "v-78-floor3"].includes(floor.id)
    ? details.fittings()
    : kit;
  const finishes = [];
  const tile = (ids, options) => {
    const surface = tileFinish(
      ids.map((i) => areas.get(i)).filter(Boolean),
      flatGeometry,
      options,
    );
    if (surface) {
      surface.position.y = -0.14;
      finishes.push(surface);
    }
  };
  if (id === "s-20") stromynkaInterior(kit, areas, floor, tile);
  if (id === "mp-1") pirogovskayaInterior(kit, areas, floor, tile);
  if (id === "v-78")
    vernadsky78Interior(
      floor.id === "v-78-floor1" ? props : kit,
      areas,
      floor,
      tile,
      props,
    );
  if (areas.has("v-86--floor-4--4gb"))
    assemblyHall(kit, 1.88, 70.328, 18, 9, 10);
  const rooms = [],
    lectures = [];
  const lab = dClassInterior(props, floor, tile);
  altairLobby(kit, floor, tile, details);
  // The main site and the detached annex share one sheet. Draw small
  // items inside the glass exhibits near the camera, keeping every case,
  // pane and sign on overview. This leaves space for fixed lab equipment.
  const exhibition = floor.id === "v-86-floor1" ? details.fittings() : kit;
  const museum = museumInterior(exhibition, floor, tile);
  const foliage = rGalleryInterior(kit, floor, tile);
  if (foliage) finishes.push(foliage);
  if (museum.glass) finishes.push(museum.glass);
  const admin = adminInterior(kit, floor, tile);

  const theatre = amphitheatres(kit, floor);
  const labs = [
    ...theatre.ids,
    ...altairLabs(kit, floor, tile, details, finishes),
    ...altairClasses(kit, floor, tile, details, finishes),
    ...polymerInterior(kit, floor, tile),
    ...signalGalleryInterior(kit, floor, tile),
    ...(admin ? [admin.id] : []),
    ...bioInterior(kit, floor, tile, details),
    ...tPairInterior(kit, floor, tile, details),
    ...sLabInterior(kit, floor, tile, details, finishes),
    ...printerInterior(kit, floor, tile, details),
    ...classInterior(kit, floor, tile, details),
    ...materialsInterior(floor, tile, details),
    ...instrumentsInterior(floor, tile, details),
    ...electronicsInterior(kit, floor, tile, details),
    ...forensicInterior(kit, floor, tile, details),
    ...vrBayInterior(kit, floor, tile, details),
    ...computersInterior(kit, floor, tile, details),
    ...analysisInterior(kit, floor, tile, details),
    ...catalysisInterior(kit, floor, tile, details),
    ...physicalInterior(kit, floor, tile, details),
    ...museum.ids,
    ...t310Interior(kit, floor, tile),
    ...kClassesInterior(kit, floor, tile),
    ...oLabInterior(kit, floor, tile),
    ...oUpperInterior(kit, floor, tile),
    ...g322Interior(props, floor, tile),
    ...digitalInterior(props, floor, tile),
    ...laserInterior(props, floor, tile),
    ...situationInterior(props, floor, tile),
    ...geoInterior(props, floor, tile),
    ...radioInterior(props, floor, tile),
    ...gLabInterior(props, floor, tile),
    ...industryInterior(props, floor, tile),
    ...cosmosInterior(kit, floor, tile),
  ];
  const auditorium = conferenceInterior(kit, floor, flatGeometry, props);
  if (auditorium) finishes.push(auditorium);
  const obstacles = classroomObstacles(floor);
  for (const [index, p] of floor.polygons.entries()) {
    const kind = classroomKind(p, floor);
    const shape = shapes[index];
    if (!kind || !shape?.points?.length) continue;
    if (furnishIitRoom(kit, p, floor)) {
      rooms.push(p.id);
      continue;
    }
    const plan = classroomPlan(p, shape, obstacles(shape.points), kind);
    if (!plan) continue;
    furnish(kit, details, p, plan);
    rooms.push(p.id);
    if (plan.hall) lectures.push(p.id);
  }
  // Pool the small lobby fixtures with the other furniture. Separate
  // surfaces and seasonal groups still keep independent visibility.
  const v86 =
    id === "v-86" ? createV86Interior(floor, flatGeometry, kit) : null;
  const entries = printedApproaches(floor);
  const group = details.finish(v86 || entries);
  if (entries) group.add(entries);
  theatre.attach(group);
  admin?.addTo(group);
  for (const finish of finishes) group.add(finish);
  if (v86?.children.length) group.add(v86);
  group.userData = {
    approximate: true,
    roomIds: rooms,
    observedRoomIds: lab ? [lab, ...labs] : labs,
    lectureIds: lectures,
    furnitureStatus: "schematic-arrangement-not-surveyed",
    routingStatus: "display-only",
  };
  return group.children.length ? group : null;
}
