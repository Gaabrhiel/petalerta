"use client";

import { useEffect } from "react";
import {
  MapContainer,
  TileLayer,
  CircleMarker,
  useMap,
  useMapEvents,
} from "react-leaflet";

import "leaflet/dist/leaflet.css";

interface Localizacao {
  latitude: number;
  longitude: number;
}

interface Props {
  localizacao: Localizacao | null;
  onChange: (localizacao: Localizacao) => void;
}

function EventosMapa({ localizacao, onChange }: Props) {
  const map = useMap();

  useMapEvents({
    click(event) {
      onChange({
        latitude: event.latlng.lat,
        longitude: event.latlng.lng,
      });
    },
  });

  useEffect(() => {
    if (localizacao) {
      map.setView(
        [localizacao.latitude, localizacao.longitude],
        map.getZoom()
      );
    }
  }, [localizacao, map]);

  return null;
}

export default function SeletorLocalizacao({
  localizacao,
  onChange,
}: Props) {
  return (
    <div
      style={{
        height: "320px",
        borderRadius: "16px",
        overflow: "hidden",
        position: "relative",
        zIndex: 0,
      }}
    >
      <MapContainer
        center={[-3.119, -60.0217]}
        zoom={13}
        scrollWheelZoom={false}
        style={{
          height: "100%",
          width: "100%",
        }}
      >
        <TileLayer
          attribution='&copy; OpenStreetMap contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <EventosMapa
          localizacao={localizacao}
          onChange={onChange}
        />

        {localizacao && (
          <CircleMarker
            center={[
              localizacao.latitude,
              localizacao.longitude,
            ]}
            radius={10}
            pathOptions={{
              color: "#ffffff",
              fillColor: "#0F766E",
              fillOpacity: 1,
              weight: 3,
            }}
          />
        )}
      </MapContainer>
    </div>
  );
}
