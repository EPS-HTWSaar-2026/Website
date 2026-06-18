import { useEffect, useMemo, useState, useReducer } from "react";

import { createDefaultState } from "./state/initialState";
import { layoutReducer } from "./state/layoutReducer";

import Toolbar from "./components/Toolbar";
import MapCanvas from "./components/MapCanvas";
import PropertiesPanel from "./components/PropertiesPanel";
import StatusBar from "./components/StatusBar";
import Header from "./components/Header";
import StatusCard from "./components/StatusCard";
import TagTable from "./components/TagTable";

import { getStatus, getTags, getPackets } from "./services/api";
import useWebSocket from "./hooks/useWebSocket";
import "./App.css";

const STORAGE_KEY = "rtls_layout_data";
const WS_URL = import.meta.env.VITE_WS_URL || "ws://192.168.100.75:8765";

function sanitizePan(pan) {
  const x = Number(pan?.x);
  const y = Number(pan?.y);
  const scale = Number(pan?.scale ?? 1);

  if (
    !Number.isFinite(x) ||
    !Number.isFinite(y) ||
    !Number.isFinite(scale) ||
    Math.abs(x) > 2000 ||
    Math.abs(y) > 2000 ||
    scale < 0.25 ||
    scale > 8
  ) {
    return { x: 24, y: 24, scale: 1 };
  }

  return { x, y, scale };
}

function hydrateState() {
  const defaults = createDefaultState();

  try {
    const savedRaw = localStorage.getItem(STORAGE_KEY);
    if (!savedRaw) return defaults;

    const saved = JSON.parse(savedRaw);

    return {
      ...defaults,
      ...saved,
      mapMeta: {
        ...defaults.mapMeta,
        ...(saved.mapMeta || {}),
      },
      environmentProfiles: saved.environmentProfiles || defaults.environmentProfiles,
      walls: saved.walls || defaults.walls,
      anchors: saved.anchors || defaults.anchors,
      ui: {
        ...defaults.ui,
        ...(saved.ui || {}),
        activeTool: "select",
        selectedEntity: null,
        pendingWallStart: null,
        mouseWorld: { x: 0, y: 0 },
        pan: sanitizePan(saved.ui?.pan),
      },
    };
  } catch {
    return defaults;
  }
}

function getTagId(tag) {
  return tag?.tag_mac || tag?.tag_id || tag?.id;
}

function normalizeTag(tag) {
  const tagId = getTagId(tag);
  return {
    ...tag,
    id: tagId,
    tag_mac: tag.tag_mac || tagId,
    status: tag.status || (tag.x !== undefined && tag.y !== undefined ? "online" : "offline"),
  };
}

function mergeTags(previousTags, incomingTags) {
  const map = new Map(previousTags.map((tag) => [getTagId(tag), tag]));

  incomingTags.forEach((incoming) => {
    const normalized = normalizeTag(incoming);
    const tagId = getTagId(normalized);
    if (!tagId) return;

    map.set(tagId, {
      ...(map.get(tagId) || {}),
      ...normalized,
    });
  });

  return Array.from(map.values());
}

export default function App() {
  const [state, dispatch] = useReducer(layoutReducer, undefined, hydrateState);

  const [status, setStatus] = useState(null);
  const [tags, setTags] = useState([]);
  const [recentPackets, setRecentPackets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search] = useState("");
  const [lastRefresh, setLastRefresh] = useState("");

  const mouseWorld = state?.ui?.mouseWorld ?? { x: 0, y: 0 };

  async function loadAll() {
    try {
      setLoading(true);
      setError("");
      const [s, t, p] = await Promise.all([
        getStatus(),
        getTags(),
        getPackets({ limit: 50 }),
      ]);
      setStatus(s);
      setTags((prev) => mergeTags(prev, Array.isArray(t) ? t : []));
      setRecentPackets(Array.isArray(p) ? p : []);
      setLastRefresh(new Date().toLocaleTimeString());
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  const { connected } = useWebSocket(WS_URL, "locations", (data) => {
    if (!data?.tag_mac && !data?.tag_id && !data?.id) return;

    setTags((prev) =>
      mergeTags(prev, [
        {
          ...data,
          status: "online",
          source: data.source || "WebSocket",
          last_seen: data.last_seen || new Date().toISOString(),
          lastSeen: Date.now(),
        },
      ])
    );
    setLastRefresh(new Date().toLocaleTimeString());
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore browser storage quota errors.
    }
  }, [state]);

  const selectedLabel = useMemo(() => {
    const selected = state.ui.selectedEntity;
    if (!selected) return "None";
    if (selected.type === "tag") return selected.id;
    const source = selected.type === "anchor" ? state.anchors.byId : state.walls.byId;
    return source[selected.id]?.name || selected.id;
  }, [state]);

  if (!state || !state.ui) return <div>Loading state...</div>;

  return (
    <div className="app-shell">
      <Header
        lastUpdated={lastRefresh}
        backendOnline={status?.message || connected}
        websocketOnline={connected}
        onRefresh={loadAll}
        refreshing={loading}
      />

      <div className="main-layout">
        <Toolbar
          activeTool={state.ui.activeTool}
          onSetTool={(tool) => dispatch({ type: "SET_TOOL", payload: tool })}
        />

        <div className="canvas-container">
          {error && <div className="error-banner">{error}</div>}

          <MapCanvas
            state={state}
            tags={tags}
            onMouseWorldChange={(w) =>
              dispatch({ type: "SET_MOUSE_WORLD", payload: w })
            }
            onPanChange={(p) => dispatch({ type: "SET_PAN", payload: p })}
            onSelectEntity={(e) =>
              dispatch({ type: "SET_SELECTED_ENTITY", payload: e })
            }
            onAddAnchor={(pos) =>
              dispatch({ type: "ADD_ANCHOR", payload: pos })
            }
            onUpdateAnchor={(id, pos) =>
              dispatch({ type: "UPDATE_ANCHOR", payload: { id, changes: pos } })
            }
            onAddWall={(wall) => dispatch({ type: "ADD_WALL", payload: wall })}
            onSetPendingWallStart={(pos) =>
              dispatch({ type: "SET_PENDING_WALL_START", payload: pos })
            }
          />
        </div>

        <PropertiesPanel
          selectedEntity={state.ui.selectedEntity}
          state={state}
          tags={tags}
          dispatch={dispatch}
        />
      </div>

      <div className="data-overlays">
        {loading && tags.length === 0 ? (
          <div className="loading-state">Loading data...</div>
        ) : (
          <>
            <div className="status-grid">
              <StatusCard
                title="Backend"
                value={status?.message ? "Online" : "Offline"}
                tone={status?.message ? "good" : "bad"}
              />
              <StatusCard
                title="WS Feed"
                value={connected ? "Live" : "Offline"}
                tone={connected ? "good" : "bad"}
              />
              <StatusCard title="Tags Tracked" value={tags.length} />
              <StatusCard title="Packets" value={recentPackets.length} />
              <StatusCard title="Last Refresh" value={lastRefresh || "—"} />
            </div>

            <TagTable tags={tags} search={search} />
          </>
        )}
      </div>

      <StatusBar
        activeTool={state.ui.activeTool}
        mouseWorld={mouseWorld}
        selectedLabel={selectedLabel}
      />
    </div>
  );
}
