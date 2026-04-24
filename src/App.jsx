import { useState } from "react";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";

export default function App() {
  const [logged, setLogged] = useState(false);

  return (
    <div>
      {!logged ? (
        <Login onLogin={setLogged} />
      ) : (
        <Dashboard />
      )}
    </div>
  );
}