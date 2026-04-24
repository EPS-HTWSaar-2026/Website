export default function TagTable({ data }) {
  return (
    <table
      border="1"
      cellPadding="10"
      style={{
        width: "100%",
        background: "white",
        color: "black"
      }}
    >
      <thead>
        <tr>
          <th>Tag</th>
          <th>RSSI</th>
          <th>Access Point</th>
          <th>Time</th>
          <th>Status</th>
        </tr>
      </thead>

      <tbody>
        {data.map((item, index) => {
          const online = item.rssi > -70;

          return (
            <tr key={index}>
              <td>{item.tag}</td>
              <td>{item.rssi}</td>
              <td>{item.ap}</td>
              <td>{item.time}</td>
              <td>
                {online ? "Online" : "Offline"}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}