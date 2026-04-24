export default function Login({ onLogin }) {
  return (
    <div
      style={{
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        height: "100vh",
        flexDirection: "column",
        background: "#0f172a",
        color: "white"
      }}
    >
      <h1>Indoor Positioning System</h1>
      <button
        style={{
          padding: "12px 24px",
          fontSize: "16px",
          cursor: "pointer"
        }}
        onClick={() => onLogin(true)}
      >
        Login
      </button>
    </div>
  );
}