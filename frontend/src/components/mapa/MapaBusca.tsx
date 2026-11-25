"use client";

import { useEffect } from "react";
import {
  MapContainer,
  TileLayer,
  Circle,
  CircleMarker,
  Popup,
  useMap,
  useMapEvents,
} from "react-leaflet";

import type { ResultadoBusca } from "@/types/alerta";

import "leaflet/dist/leaflet.css";

interface Localizacao {
  latitude: number;
  longitude: number;
}

interface Props {
  centro: Localizacao;
  raio: number;
  resultados: ResultadoBusca[];
  onChange: (localizacao: Localizacao) => void;
}

function ControleMapa({
  centro,
  raio,
  onChange,
}: Omit<Props, "resultados">) {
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
    const zoom =
      raio <= 1000 ? 15 :
      raio <= 3000 ? 14 :
      raio <= 5000 ? 13 : 12;

    map.setView(
      [centro.latitude, centro.longitude],
      zoom
    );
  }, [centro, raio, map]);

  return null;
}

export default function MapaBusca({
  centro,
  raio,
  resultados,
  onChange,
}: Props) {
  return (
    <div
      style={{
        height: "420px",
        borderRadius: "16px",
        overflow: "hidden",
        position: "relative",
        zIndex: 0,
      }}
    >
      <MapContainer
        center={[centro.latitude, centro.longitude]}
        zoom={13}
        scrollWheelZoom={false}
        style={{
          height: "100%",
          width: "100%",
        }}
      >
        <TileLayer
          attribution='&copy; OpenStreetMap contributors'
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <ControleMapa
          centro={centro}
          raio={raio}
          onChange={onChange}
        />

        <Circle
          center={[centro.latitude, centro.longitude]}
          radius={raio}
          interactive={false}
          pathOptions={{
            color: "#0F766E",
            fillColor: "#0F766E",
            fillOpacity: 0.08,
            weight: 2,
            dashArray: "6 6",
          }}
        />

        <CircleMarker
          center={[centro.latitude, centro.longitude]}
          radius={7}
          pathOptions={{
            color: "#ffffff",
            fillColor: "#2563EB",
            fillOpacity: 1,
            weight: 2,
          }}
        >
          <Popup>Centro da pesquisa</Popup>
        </CircleMarker>

        {resultados.map((alerta) => {
          const [lng, lat] =
            alerta.localizacaoAproximada.coordinates;

          return (
            <CircleMarker
              key={alerta._id}
              center={[lat, lng]}
              radius={11}
              pathOptions={{
                color: "#ffffff",
                fillColor:
                  alerta.tipo === "perdido"
                    ? "#EA580C"
                    : "#0F766E",
                fillOpacity: 0.95,
                weight: 3,
              }}
            >
              <Popup>
                <strong>
                  {alerta.tipo === "perdido"
                    ? "Animal perdido"
                    : "Animal encontrado"}
                </strong>

                <p className="mt-2 mb-1">
                  {alerta.descricao || "Sem descrição"}
                </p>

                <small>
                  Distância:{" "}
                  {(alerta.distanciaMetros / 1000)
                    .toFixed(2)} km
                </small>
              </Popup>
            </CircleMarker>
          );
        })}
      </MapContainer>
    </div>
  );
}
