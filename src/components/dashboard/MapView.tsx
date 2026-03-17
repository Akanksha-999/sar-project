import { useEffect, useRef, useState } from "react";
import { MapContainer, TileLayer, GeoJSON, useMap, FeatureGroup } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { getProtectedRegions } from "@/lib/supabase-helpers";
import { Button } from "@/components/ui/button";
import { Crosshair, Layers } from "lucide-react";

// Fix default marker icon
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png",
  iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png",
  shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",
});

interface MapViewProps {
  onAreaSelected?: (geojson: object) => void;
  selectionMode?: boolean;
  highlightAlerts?: Array<{ location: any; severity: string; title: string }>;
}

function DrawControl({ onAreaSelected }: { onAreaSelected?: (geojson: object) => void }) {
  const map = useMap();
  const [drawing, setDrawing] = useState(false);
  const rectRef = useRef<L.Rectangle | null>(null);
  const startRef = useRef<L.LatLng | null>(null);

  useEffect(() => {
    if (!drawing) return;

    const onMouseDown = (e: L.LeafletMouseEvent) => {
      startRef.current = e.latlng;
      map.dragging.disable();
    };

    const onMouseMove = (e: L.LeafletMouseEvent) => {
      if (!startRef.current) return;
      const bounds = L.latLngBounds(startRef.current, e.latlng);
      if (rectRef.current) {
        rectRef.current.setBounds(bounds);
      } else {
        rectRef.current = L.rectangle(bounds, {
          color: "hsl(162, 72%, 45%)",
          weight: 2,
          fillOpacity: 0.15,
        }).addTo(map);
      }
    };

    const onMouseUp = (e: L.LeafletMouseEvent) => {
      map.dragging.enable();
      if (startRef.current && rectRef.current) {
        const bounds = rectRef.current.getBounds();
        const geojson = {
          type: "Polygon",
          coordinates: [[
            [bounds.getWest(), bounds.getSouth()],
            [bounds.getEast(), bounds.getSouth()],
            [bounds.getEast(), bounds.getNorth()],
            [bounds.getWest(), bounds.getNorth()],
            [bounds.getWest(), bounds.getSouth()],
          ]],
        };
        onAreaSelected?.(geojson);
      }
      startRef.current = null;
      setDrawing(false);
    };

    map.on("mousedown", onMouseDown);
    map.on("mousemove", onMouseMove);
    map.on("mouseup", onMouseUp);

    return () => {
      map.off("mousedown", onMouseDown);
      map.off("mousemove", onMouseMove);
      map.off("mouseup", onMouseUp);
    };
  }, [drawing, map, onAreaSelected]);

  return (
    <div className="absolute top-4 right-4 z-[1000] space-y-2">
      <Button
        size="sm"
        variant={drawing ? "default" : "secondary"}
        onClick={() => {
          if (rectRef.current) {
            rectRef.current.remove();
            rectRef.current = null;
          }
          setDrawing(!drawing);
        }}
        className="shadow-lg"
      >
        <Crosshair className="h-4 w-4 mr-2" />
        {drawing ? "Drawing..." : "Select Area"}
      </Button>
    </div>
  );
}

export default function MapView({ onAreaSelected, selectionMode = false, highlightAlerts }: MapViewProps) {
  const [regions, setRegions] = useState<any[]>([]);

  useEffect(() => {
    getProtectedRegions().then(setRegions);
  }, []);

  const severityColor = (severity: string) => {
    switch (severity) {
      case "critical": return "#e53e3e";
      case "warning": return "#dd9a22";
      default: return "#3b82f6";
    }
  };

  return (
    <div className="relative w-full h-full min-h-[500px] rounded-lg overflow-hidden border border-border">
      <MapContainer
        center={[22.5, 78.9]}
        zoom={5}
        className="w-full h-full"
        style={{ minHeight: 500 }}
      >
        <TileLayer
          attribution='&copy; <a href="https://carto.com/">CARTO</a>'
          url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
        />

        {regions.map((region) => (
          <GeoJSON
            key={region.id}
            data={region.geometry}
            style={{
              color: "hsl(162, 72%, 45%)",
              weight: 2,
              fillOpacity: 0.12,
              fillColor: "hsl(162, 72%, 45%)",
            }}
            onEachFeature={(feature, layer) => {
              layer.bindPopup(`
                <div style="font-family: Inter, sans-serif;">
                  <strong>${region.name}</strong><br/>
                  <span style="color: #888;">${region.state} · ${region.region_type?.replace("_", " ")}</span><br/>
                  <span style="color: #888;">${region.area_sq_km} km²</span>
                </div>
              `);
            }}
          />
        ))}

        {highlightAlerts?.map((alert, i) => (
          <GeoJSON
            key={`alert-${i}`}
            data={alert.location}
            style={{
              color: severityColor(alert.severity),
              weight: 3,
              fillOpacity: 0.25,
              fillColor: severityColor(alert.severity),
            }}
            onEachFeature={(_, layer) => {
              layer.bindPopup(`<strong>${alert.title}</strong><br/><span style="color:${severityColor(alert.severity)}">${alert.severity.toUpperCase()}</span>`);
            }}
          />
        ))}

        {selectionMode && <DrawControl onAreaSelected={onAreaSelected} />}
      </MapContainer>
    </div>
  );
}
