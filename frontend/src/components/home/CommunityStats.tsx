"use client";

import { useEffect, useState } from "react";
import { verificarConexao } from "@/services/api";
import type { HealthResponse } from "@/types/api";

export default function CommunityStats() {
  const [dados, setDados] =
    useState<HealthResponse["colecoes"] | null>(null);

  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState(false);

  useEffect(() => {
    let ativo = true;

    verificarConexao()
      .then((resposta) => {
        if (ativo) {
          setDados(resposta.dados.colecoes);
        }
      })
      .catch(() => {
        if (ativo) setErro(true);
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });

    return () => {
      ativo = false;
    };
  }, []);

  const indicadores = [
    {
      titulo: "Tutores cadastrados",
      valor: dados?.tutores,
      icone: "bi-people",
    },
    {
      titulo: "Animais registrados",
      valor: dados?.animais,
      icone: "bi-heart",
    },
    {
      titulo: "Alertas registrados",
      valor: dados?.alertas,
      icone: "bi-megaphone",
    },
    {
      titulo: "Notificações geradas",
      valor: dados?.notificacoes,
      icone: "bi-bell",
    },
  ];

  return (
    <section
      className="community-section"
      aria-labelledby="community-title"
    >
      <div className="container">

        <div className="text-center mb-5">
          <span className="section-eyebrow">
            JUNTOS FAZEMOS A DIFERENÇA
          </span>

          <h2
            id="community-title"
            className="section-title mt-3"
          >
            Nossa comunidade em números
          </h2>

          <p className="text-secondary">
            Cada registro representa uma oportunidade
            de ajudar um animal.
          </p>
        </div>

        <div className="row g-3">
          {indicadores.map((item) => (
            <div
              className="col-6 col-lg-3"
              key={item.titulo}
            >
              <article className="community-stat h-100">

                <div className="pet-icon mb-3">
                  <i
                    className={`bi ${item.icone}`}
                    aria-hidden="true"
                  />
                </div>

                <div className="community-number">
                  {item.valor?.toLocaleString("pt-BR") ?? "—"}
                </div>

                <p className="text-secondary mb-0">
                  {item.titulo}
                </p>

              </article>
            </div>
          ))}
        </div>

        <div
          className="text-center mt-4"
          role="status"
        >
          {carregando ? (
            <small className="text-secondary">
              Carregando indicadores...
            </small>
          ) : erro ? (
            <small className="text-secondary">
              Indicadores temporariamente indisponíveis.
            </small>
          ) : (
            <small className="community-live">
              <i className="bi bi-database-check me-2" />
              Dados consultados no banco de dados
            </small>
          )}
        </div>

      </div>
    </section>
  );
}
