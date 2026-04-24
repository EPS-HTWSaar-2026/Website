import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import "leaflet/dist/leaflet.css";

export default function MapView({ data }) {
  const center = [49.4521, 7.0122];

  return (
    <MapContainer
      center={center}
      zoom={18}
      style={{
        height: "500px",
        width: "100%",
        marginBottom: "20px"
      }}
    >
      <TileLayer
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />

      {data.map((item, index) => {
        const lat = center[0] + item.rssi * 0.00001;
        const lng = center[1] + index * 0.00002;

        return (
          <Marker
            key={index}
            position={[lat, lng]}
          >
            <Popup>
              {item.tag}
              <br />
              RSSI: {item.rssi}
            </Popup>
          </Marker>
        );
      })}
    </MapContainer>
  );
}