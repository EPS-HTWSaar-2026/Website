function formatNumber(value) {
  const n = Number(value);
  return Number.isFinite(n) ? n.toFixed(2) : "—";
}

function getTagId(tag) {
  return tag?.tag_mac || tag?.tag_id || tag?.id;
}

export default function PropertiesPanel({ selectedEntity, state, tags = [], dispatch }) {
  if (!selectedEntity) {
    return (
      <aside className="properties-panel">
        <p className="placeholder">Select an entity on the map to inspect its properties.</p>
      </aside>
    );
  }

  const { type, id } = selectedEntity;

  if (type === "tag") {
    const tag = tags.find((item) => getTagId(item) === id);

    return (
      <aside className="properties-panel">
        <h3>Tag properties</h3>
        <hr />

        {!tag ? (
          <p className="error">No data was found for the selected tag.</p>
        ) : (
          <>
            <div className="prop-group">
              <label>Tag ID:</label>
              <span className="mono">{getTagId(tag)}</span>
            </div>
            <div className="prop-group">
              <label>Position:</label>
              <span>X: {formatNumber(tag.x)} | Y: {formatNumber(tag.y)}</span>
            </div>
            <div className="prop-group">
              <label>RSSI:</label>
              <span>{tag.rssi ?? "—"}</span>
            </div>
            <div className="prop-group">
              <label>Channel:</label>
              <span>{tag.channel ?? "—"}</span>
            </div>
            <div className="prop-group">
              <label>Status:</label>
              <span>{tag.status || "offline"}</span>
            </div>
            <div className="prop-group">
              <label>Source:</label>
              <span>{tag.source || "System"}</span>
            </div>
          </>
        )}
      </aside>
    );
  }

  const data = type === "anchor" ? state.anchors.byId[id] : state.walls.byId[id];

  if (!data) {
    return (
      <aside className="properties-panel">
        <p className="error">No data was found for the selected entity.</p>
      </aside>
    );
  }

  const handleDelete = () => {
    if (window.confirm(`Delete selected ${type}?`)) {
      dispatch({ type: "DELETE_ENTITY", payload: { type, id } });
    }
  };

  const updateType = type === "anchor" ? "UPDATE_ANCHOR" : "UPDATE_WALL";

  return (
    <aside className="properties-panel">
      <h3>{type === "anchor" ? "ESP receiver properties" : "Wall properties"}</h3>
      <hr />

      <div className="prop-group">
        <label>Name:</label>
        <input
          value={data.name || ""}
          onChange={(e) =>
            dispatch({
              type: updateType,
              payload: { id, changes: { name: e.target.value } },
            })
          }
        />
      </div>

      <div className="prop-group">
        <label>ID:</label>
        <span className="mono">{id}</span>
      </div>

      {type === "anchor" ? (
        <>
          <div className="prop-row">
            <label>X:</label>
            <input
              type="number"
              step="0.5"
              value={data.x}
              onChange={(e) =>
                dispatch({ type: updateType, payload: { id, changes: { x: Number(e.target.value) } } })
              }
            />
          </div>
          <div className="prop-row">
            <label>Y:</label>
            <input
              type="number"
              step="0.5"
              value={data.y}
              onChange={(e) =>
                dispatch({ type: updateType, payload: { id, changes: { y: Number(e.target.value) } } })
              }
            />
          </div>
        </>
      ) : (
        <div className="prop-group">
          <label>Coordinates:</label>
          <span>
            ({formatNumber(data.x1)}, {formatNumber(data.y1)}) → ({formatNumber(data.x2)}, {formatNumber(data.y2)})
          </span>
        </div>
      )}

      <div className="delete-section">
        <button className="delete-btn" onClick={handleDelete}>
          Delete selected item
        </button>
      </div>
    </aside>
  );
}
