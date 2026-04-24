import { useEffect, useState } from "react";
import Header from "../components/Header";
import MapView from "../components/MapView";
import TagTable from "../components/TagTable";

export default function Dashboard() {
    const [data, setData] = useState([]);

    const fetchData = async () => {
        try {
            const res = await fetch("http://localhost:3001/tags");
            const json = await res.json();

            const newData = json.map((item) => ({
                ...item,
                time: new Date().toLocaleTimeString()
            }));

            setData(newData);
        } catch (error) {
            console.log("Fetch failed:", error);
        }
    };

    useEffect(() => {
        fetchData();

        const timer = setInterval(() => {
            fetchData();
        }, 2000);

        return () => clearInterval(timer);
    }, []);

    return (
        <div
            style={{
                background: "#0f172a",
                minHeight: "100vh",
                color: "white"
            }}
        >
            <Header />

            <div style={{ padding: 20 }}>
                <MapView data={data} />
                <TagTable data={data} />
            </div>
        </div>
    );
}