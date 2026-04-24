export default function Header() {
  return (
    <div
      style={{
        background: "#111827",
        padding: "16px 24px",
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center"
      }}
    >
      <h2>Device Monitoring Dashboard</h2>
      <span>System Status: Running</span>
    </div>
  );
}