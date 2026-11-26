"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";

import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";

import { alertaService } from "@/services/alertaService";

import type {
  TipoAlerta,
  ResultadoBusca,
  MetaBusca,
} from "@/types/alerta";

const MapaBusca = dynamic(
  () => import("@/components/mapa/MapaBusca"),
  {
    ssr: false,
    loading: () => (
      <div
        className="d-flex align-items-center justify-content-center"
        style={{ height: "420px" }}
      >
        Carregando mapa...
      </div>
    ),
  }
);

const CENTRO_MANAUS = {
  latitude: -3.119,
  longitude: -60.0217,
};

function formatarDistancia(metros: number) {
  if (metros < 1000) {
    return `${Math.round(metros)} m`;
  }

  return `${(metros / 1000)
    .toFixed(2)
    .replace(".", ",")} km`;
}

export default function MapaPage() {
  const [centro, setCentro] = useState(CENTRO_MANAUS);
  const [raio, setRaio] = useState(5000);
  const [tipo, setTipo] = useState<TipoAlerta | "">("");
  const [especie, setEspecie] = useState("");

  const [resultados, setResultados] =
    useState<ResultadoBusca[]>([]);

  const [meta, setMeta] = useState<MetaBusca | null>(null);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState("");
  const [pesquisado, setPesquisado] = useState(false);

  function limparResultados() {
    setResultados([]);
    setMeta(null);
    setPesquisado(false);
  }

  async function buscarAlertas() {
    setCarregando(true);
    setErro("");
    limparResultados();

    try {
      const resposta = await alertaService.buscar({
        lat: centro.latitude,
        lng: centro.longitude,
        raio,
        limite: 50,
        tipo: tipo || undefined,
        especie: especie || undefined,
      });

      setResultados(resposta.dados);
      setMeta(resposta.meta ?? null);
      setPesquisado(true);
    } catch (error) {
      setErro(
        error instanceof Error
          ? error.message
          : "Não foi possível realizar a busca."
      );
    } finally {
      setCarregando(false);
    }
  }

  function usarLocalizacao() {
    setErro("");

    if (!navigator.geolocation) {
      setErro("Geolocalização indisponível.");
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (posicao) => {
        setCentro({
          latitude: posicao.coords.latitude,
          longitude: posicao.coords.longitude,
        });

        limparResultados();
      },
      () => {
        setErro(
          "Não foi possível obter sua localização. " +
          "Selecione um ponto no mapa."
        );
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
      }
    );
  }

  return (
    <>
      <Navbar />

      <main className="container py-5">

        <Link
          href="/painel"
          className="text-secondary text-decoration-none"
        >
          <i className="bi bi-arrow-left me-2" />
          Voltar ao painel
        </Link>

        <div className="mt-4 mb-4">
          <h1 className="fw-bold">
            Mapa e busca
          </h1>

          <p className="text-secondary">
            Encontre animais perdidos ou encontrados
            próximos de uma localização.
          </p>
        </div>

        {erro && (
          <div className="alert alert-danger" role="alert">
            {erro}
          </div>
        )}

        <section className="pet-card mb-4">

          <h2 className="h5 fw-bold mb-4">
            <i className="bi bi-funnel me-2" />
            Filtros de busca
          </h2>

          <fieldset disabled={carregando}>
            <div className="row g-3">

              <div className="col-12 col-md-4">
                <label
                  htmlFor="tipo"
                  className="form-label fw-semibold"
                >
                  Tipo de alerta
                </label>

                <select
                  id="tipo"
                  className="form-select"
                  value={tipo}
                  onChange={(e) => {
                    setTipo(e.target.value as TipoAlerta | "");
                    limparResultados();
                  }}
                >
                  <option value="">Todos os alertas</option>
                  <option value="perdido">Perdidos</option>
                  <option value="encontrado">Encontrados</option>
                </select>
              </div>

              <div className="col-12 col-md-4">
                <label
                  htmlFor="especie"
                  className="form-label fw-semibold"
                >
                  Espécie
                </label>

                <select
                  id="especie"
                  className="form-select"
                  value={especie}
                  onChange={(e) => {
                    setEspecie(e.target.value);
                    limparResultados();
                  }}
                >
                  <option value="">Todas as espécies</option>
                  <option value="cachorro">Cachorro</option>
                  <option value="gato">Gato</option>
                  <option value="outro">Outro</option>
                </select>
              </div>

              <div className="col-12 col-md-4">
                <label
                  htmlFor="raio"
                  className="form-label fw-semibold"
                >
                  Raio de busca
                </label>

                <select
                  id="raio"
                  className="form-select"
                  value={raio}
                  onChange={(e) => {
                    setRaio(Number(e.target.value));
                    limparResultados();
                  }}
                >
                  <option value={1000}>1 km</option>
                  <option value={3000}>3 km</option>
                  <option value={5000}>5 km</option>
                  <option value={10000}>10 km</option>
                  <option value={20000}>20 km</option>
                </select>
              </div>

            </div>

            <div className="d-flex flex-wrap gap-2 mt-4">

              <button
                type="button"
                className="btn btn-success px-4"
                onClick={buscarAlertas}
              >
                <i className="bi bi-search me-2" />

                {carregando
                  ? "Buscando..."
                  : "Buscar alertas"}
              </button>

              <button
                type="button"
                className="btn btn-outline-success"
                onClick={usarLocalizacao}
              >
                <i className="bi bi-crosshair me-2" />
                Minha localização
              </button>

              <button
                type="button"
                className="btn btn-outline-secondary"
                onClick={() => {
                  setCentro(CENTRO_MANAUS);
                  limparResultados();
                }}
              >
                <i className="bi bi-geo-alt me-2" />
                Centralizar em Manaus
              </button>

            </div>
          </fieldset>

        </section>

        <section className="pet-card mb-4">

          <h2 className="h5 fw-bold">
            Mapa de ocorrências
          </h2>

          <p className="text-secondary small">
            Clique no mapa para alterar o centro da pesquisa.
            Depois, clique em Buscar alertas.
            As localizações e distâncias dos alertas são
            aproximadas para proteger a privacidade dos tutores.
          </p>

          <MapaBusca
            centro={centro}
            raio={raio}
            resultados={resultados}
            onChange={(localizacao) => {
              if (carregando) return;
              setCentro(localizacao);
              limparResultados();
            }}
          />

          <div className="d-flex flex-wrap gap-3 mt-3 small">

            <span>
              <i
                className="bi bi-circle-fill me-2"
                style={{ color: "#EA580C" }}
              />
              Perdidos
            </span>

            <span>
              <i
                className="bi bi-circle-fill me-2"
                style={{ color: "#0F766E" }}
              />
              Encontrados
            </span>

            <span>
              <i
                className="bi bi-circle-fill me-2"
                style={{ color: "#2563EB" }}
              />
              Centro da busca
            </span>

          </div>

          <p className="small text-secondary mt-3 mb-0">
            Latitude: {centro.latitude.toFixed(6)}
            {" | "}
            Longitude: {centro.longitude.toFixed(6)}
          </p>

        </section>

        {meta && (
          <div className="row g-3 mb-4">

            <div className="col-12 col-md-4">
              <div className="pet-card h-100">
                <p className="text-secondary mb-2">
                  Alertas retornados
                </p>
                <h2 className="fw-bold mb-0">
                  {meta.total}
                </h2>
              </div>
            </div>

            <div className="col-12 col-md-4">
              <div className="pet-card h-100">
                <p className="text-secondary mb-2">
                  Raio pesquisado
                </p>
                <h2 className="fw-bold mb-0">
                  {meta.raioMetros / 1000} km
                </h2>
              </div>
            </div>

            <div className="col-12 col-md-4">
              <div className="pet-card h-100">
                <p className="text-secondary mb-2">
                  Tempo da consulta
                </p>
                <h2 className="fw-bold mb-0">
                  {meta.tempoMs} ms
                </h2>
              </div>
            </div>

          </div>
        )}

        <section className="mb-4">

          <h2 className="h4 fw-bold mb-3">
            Resultados da busca
          </h2>

          {carregando && (
            <div className="pet-card text-center py-5">
              <div
                className="spinner-border text-success"
                role="status"
              />
              <p className="mt-3 mb-0">
                Consultando alertas...
              </p>
            </div>
          )}

          {!carregando && !pesquisado && (
            <div className="pet-card text-center py-5">
              <i className="bi bi-search fs-1 text-success" />

              <h3 className="h5 mt-3">
                Encontre alertas próximos
              </h3>

              <p className="text-secondary mb-0">
                Configure os filtros e realize uma busca.
              </p>
            </div>
          )}

          {pesquisado && resultados.length === 0 && (
            <div className="pet-card text-center py-5">
              <i className="bi bi-geo-alt fs-1 text-success" />

              <h3 className="h5 mt-3">
                Nenhum alerta encontrado
              </h3>

              <p className="text-secondary mb-0">
                Experimente aumentar o raio ou alterar os filtros.
              </p>
            </div>
          )}

          <div className="row g-3">

            {resultados.map((alerta) => (
              <div
                className="col-12 col-md-6"
                key={alerta._id}
              >
                <article className="pet-card h-100">

                  <div className="d-flex flex-wrap justify-content-between gap-2 mb-3">

                    <span
                      className={
                        alerta.tipo === "perdido"
                          ? "badge text-bg-warning"
                          : "badge text-bg-success"
                      }
                    >
                      {alerta.tipo === "perdido"
                        ? "Animal perdido"
                        : "Animal encontrado"}
                    </span>

                    <span className="fw-semibold text-success">
                      <i className="bi bi-geo-alt me-1" />
                      ≈ {formatarDistancia(alerta.distanciaMetros)}
                    </span>

                  </div>

                  <h3 className="h5 fw-bold text-capitalize">
                    {alerta.especie || "Espécie não informada"}
                  </h3>

                  <p>
                    {alerta.descricao || "Sem descrição"}
                  </p>

                  <p className="small text-secondary mb-2">
                    <i className="bi bi-calendar3 me-2" />

                    {new Date(alerta.criadoEm)
                      .toLocaleDateString("pt-BR")}
                  </p>

                  <p className="small text-secondary mb-0">
                    Status:{" "}
                    {alerta.status === "em_atendimento"
                      ? "Em atendimento"
                      : "Ativo"}
                  </p>

                </article>
              </div>
            ))}

          </div>

        </section>

      </main>

      <Footer />
    </>
  );
}
