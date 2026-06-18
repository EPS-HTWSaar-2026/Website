function formatDate(value) {
  if (!value) return "—";
  try {
    return new Date(value).toLocaleString();
  } catch {
    return "Invalid Date";
  }
}

function formatNumber(value) {
  const n = Number(value);
  return Number.isFinite(n) ? n.toFixed(2) : "—";
}

function hasPosition(tag) {
  return Number.isFinite(Number(tag.x)) && Number.isFinite(Number(tag.y));
}

function statusClass(status, tag) {
  const s = status?.toLowerCase();
  if (s === "online" || s === "active" || hasPosition(tag)) return "badge-online";
  if (s === "stale" || s === "warning") return "badge-stale";
  return "badge-offline";
}

export default function TagTable({ tags, search }) {
  const filteredTags = tags.filter((tag) => {
    const q = search?.trim().toLowerCase();
    if (!q) return true;

    const id = (tag.tag_id || tag.tag_mac || tag.id || "").toLowerCase();
    const event = (tag.last_event || "").toLowerCase();
    const source = (tag.source || "").toLowerCase();

    return id.includes(q) || event.includes(q) || source.includes(q);
  });

  return (
    <section className="panel">
      <div className="panel-header">
        <h2>Detected Tags</h2>
        <span>{filteredTags.length} shown</span>
      </div>

      <div className="table-wrapper">
        <table>
          <thead>
            <tr>
              <th>Tag ID</th>
              <th>Position</th>
              <th>RSSI</th>
              <th>Status</th>
              <th>Last Event</th>
              <th>Channel</th>
              <th>Source</th>
              <th>Last Seen</th>
            </tr>
          </thead>
          <tbody>
            {filteredTags.length === 0 ? (
              <tr>
                <td colSpan="8" className="empty-state">
                  No tags found
                </td>
              </tr>
            ) : (
              filteredTags.map((tag) => {
                const displayId = tag.tag_id || tag.tag_mac || tag.id || "Unknown";
                const rowKey = tag.tag_mac || tag.tag_id || tag.id || Math.random();
                const displayStatus = tag.status || (hasPosition(tag) ? "online" : "offline");

                return (
                  <tr key={rowKey}>
                    <td className="mono">{displayId}</td>
                    <td>
                      {hasPosition(tag)
                        ? `X ${formatNumber(tag.x)} | Y ${formatNumber(tag.y)}`
                        : "—"}
                    </td>
                    <td>{tag.rssi ?? "—"}</td>
                    <td>
                      <span className={`badge ${statusClass(displayStatus, tag)}`}>
                        {displayStatus}
                      </span>
                    </td>
                    <td>{tag.last_event || "N/A"}</td>
                    <td>{tag.channel || "—"}</td>
                    <td>{tag.source || "System"}</td>
                    <td>{formatDate(tag.last_seen || tag.timestamp || tag.lastSeen)}</td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
