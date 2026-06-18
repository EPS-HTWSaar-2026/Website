export default function Toolbar({ activeTool, onSetTool }) {
  const tools = [
    { id: "select", label: "Select", icon: "🖱️" },
    { id: "pan", label: "Pan", icon: "✋" },
    { id: "anchor", label: "Add ESP receiver", icon: "📡" },
    { id: "wall", label: "Add wall", icon: "🧱" },
  ];

  return (
    <div className="toolbar" aria-label="Layout tools">
      {tools.map((tool) => (
        <button
          key={tool.id}
          className={activeTool === tool.id ? "active" : ""}
          onClick={() => onSetTool(tool.id)}
          title={tool.label}
          aria-label={tool.label}
        >
          <span>{tool.icon}</span>
        </button>
      ))}
    </div>
  );
}
