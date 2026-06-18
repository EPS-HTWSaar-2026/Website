function makeId(prefix = "id") {
  const randomPart = globalThis.crypto?.randomUUID?.() || Math.random().toString(36).slice(2, 10);
  return `${prefix}_${randomPart}`;
}

function makeAnchor(id, name, x, y) {
  return {
    id,
    anchorId: id,
    name,
    x,
    y,
    z: 1.8,
    environmentProfile: "tunnel_standard",
    nValue: 2.3,
    rssiBase: -48,
    isActive: true,
    color: "#2563eb",
    notes: "",
  };
}

export function createDefaultState() {
  const anchorsById = {
    esp_1: makeAnchor("esp_1", "ESP 1", 3.5, 3.5),
    esp_4: makeAnchor("esp_4", "ESP 4", 7.5, 4.0),
    esp_5: makeAnchor("esp_5", "ESP 5", 12.0, 2.5),
    esp_6: makeAnchor("esp_6", "ESP 6", 11.0, 5.5),
    esp_2: makeAnchor("esp_2", "ESP 2", 15.0, 4.0),
  };

  const wallsById = {
    wall_1: {
      id: "wall_1",
      name: "Wall 1",
      x1: 6.0,
      y1: 2.0,
      x2: 12.0,
      y2: 2.0,
      thickness: 0.15,
      material: "concrete",
    },
    wall_2: {
      id: "wall_2",
      name: "Wall 2",
      x1: 17.0,
      y1: 2.0,
      x2: 17.0,
      y2: 7.5,
      thickness: 0.15,
      material: "concrete",
    },
  };

  return {
    version: 2,
    mapMeta: {
      mapId: makeId("map"),
      name: "Mine Layout",
      width: 20,
      height: 10,
      unit: "m",
      gridSize: 0.5,
      scale: 50,
    },
    environmentProfiles: {
      byId: {
        tunnel_standard: {
          profileId: "tunnel_standard",
          name: "Tunnel Standard",
          nValue: 2.3,
          rssiBaseDefault: -48,
        },
      },
      allIds: ["tunnel_standard"],
    },
    walls: { byId: wallsById, allIds: Object.keys(wallsById) },
    anchors: { byId: anchorsById, allIds: Object.keys(anchorsById) },
    ui: {
      activeTool: "select",
      selectedEntity: null,
      showGrid: true,
      snapToGrid: true,
      pendingWallStart: null,
      mouseWorld: { x: 0, y: 0 },
      pan: { x: 24, y: 24, scale: 1 },
    },
  };
}
