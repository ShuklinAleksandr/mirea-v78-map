import { withAdjacentDoorOptions } from "./adjacent-routes.js";
import { withCheckpointCues } from "./checkpoint-cues.js";
import { withRouteSections } from "./route-sections.js";
import { loadRouting } from "./routing.js";
import { findIRouteOptions } from "./i-route-options.js";
import { getJSON } from "./client.js";
import { indexedRoomGroup } from "./indexed-room-neighbors.js";
import { previewDestination } from "./route-destination.js";
self.onmessage = async ({ data }) => {
  try {
    const graph = await loadRouting((data.pick || data.from).campusId);
    if (data.pick) {
      const { floorId } = data.pick;
      if (!Object.hasOwn(graph.floors || {}, floorId))
        throw new Error("Этаж не найден.");
      const read = (id) =>
        getJSON(`/data/campuses/${graph.campusId}/${id}.json`);
      const floor = await read(floorId);
      const related =
        graph.campusId === "v-78" &&
        ["v-78-floor0", "v-78-floor1"].includes(floorId)
          ? await Promise.all(["v-78-floor0", "v-78-floor1"].map(read))
          : [floor];
      self.postMessage({
        id: data.id,
        result: previewDestination(graph, floor, data.pick, related),
      });
      return;
    }
    const ids = [
      ...new Set(
        [data.from, data.to]
          .filter((endpoint) => endpoint?.kind === "user-location")
          .map((endpoint) => endpoint.floorId),
      ),
    ];
    const floors = await Promise.all(
      ids.map((id) => {
        if (!graph.floors?.[id])
          throw new Error("План выбранного этажа отсутствует.");
        return getJSON(`/data/campuses/${graph.campusId}/${id}.json`);
      }),
    );
    const walkingFloors = (
      await Promise.all(
        [...new Set(data.walkingFloorIds)]
          .filter((id) => Object.hasOwn(graph.floors || {}, id))
          .map((id) =>
            getJSON(`/data/campuses/${graph.campusId}/${id}.json`).catch(
              () => null,
            ),
          ),
      )
    ).filter(Boolean);
    const options = { floors, walkingFloors };
    let result = findIRouteOptions(graph, data.from, data.to, options);
    if (
      (!result.ok && result.code === "no-path") ||
      result.firstLeg?.kind === "area-landmark" ||
      result.lastLeg?.kind === "area-landmark"
    ) {
      for (const endpoint of [data.to, data.from]) {
        const room = graph.rooms[endpoint?.roomId || endpoint?.id || endpoint];
        if (
          !indexedRoomGroup(room?.label)?.index ||
          !graph.floors?.[room.floorId] ||
          floors.some((floor) => floor.id === room.floorId)
        )
          continue;
        try {
          floors.push(
            await getJSON(
              `/data/campuses/${graph.campusId}/${room.floorId}.json`,
            ),
          );
        } catch {
          // A missing plan cannot establish adjacency. Never replace it
          // with a nearest room number or an invented connector.
        }
      }
      if (floors.length > ids.length)
        result = findIRouteOptions(graph, data.from, data.to, options);
    }
    result = withRouteSections(
      graph,
      data.from,
      data.to,
      options,
      result,
      data.sectionId,
    );
    result = withAdjacentDoorOptions(
      graph,
      data.from,
      data.to,
      options,
      result,
    );
    self.postMessage({
      id: data.id,
      result: data.includeGuidance
        ? withCheckpointCues(result, graph, walkingFloors)
        : result,
    });
  } catch (error) {
    self.postMessage({
      id: data.id,
      result: {
        ok: false,
        message: `Не удалось загрузить граф проходов. ${error.message}`,
      },
    });
  }
};
