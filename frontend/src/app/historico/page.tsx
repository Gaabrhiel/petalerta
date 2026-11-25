"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";

import { useAuth } from "@/contexts/AuthContext";
import { alertaService } from "@/services/alertaService";

import type {
  Alerta,
  TipoAlerta,
  StatusAlerta,
} from "@/types/alerta";

const statusLabels: Record<StatusAlerta, string> = {
  ativo: "Ativo",
  em_atendimento: "Em atendimento",
  resolvido: "Resolvido",
  cancelado: "Cancelado",
};

const statusClasses: Record<StatusAlerta, string> = {
  ativo: "text-bg-primary",
  em_atendimento: "text-bg-warning",
  resolvido: "text-bg-success",
  cancelado: "text-bg-secondary",
};

export default function HistoricoPage() {
  const router = useRouter();
  const { tutor } = useAuth();

  const [alertas, setAlertas] = useState<Alerta[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");

  const [tipo, setTipo] = useState<TipoAlerta | "todos">(
    "todos"
  );

  const [status, setStatus] = useState<
    StatusAlerta | "todos"
  >("todos");

  useEffect(() => {
    if (!tutor) {
      router.replace("/login");
      return;
    }

    let ativo = true;

    alertaService
      .historico(tutor._id)
      .then((resposta) => {
        if (ativo) {
          setAlertas(resposta.dados);
        }
      })
      .catch((error: unknown) => {
        if (ativo) {
          setErro(
            error instanceof Error
              ? error.message
              : "Erro ao carregar o histórico."
          );
        }
      })
      .finally(() => {
        if (ativo) {
          setCarregando(false);
        }
      });

    return () => {
      ativo = false;
    };
  }, [tutor, router]);

  const filtrados = alertas.filter((alerta) => {
    const correspondeTipo =
      tipo === "todos" || alerta.tipo === tipo;

    const correspondeStatus =
      status === "todos" || alerta.status === status;

    return correspondeTipo && correspondeStatus;
  });

  const indicadores = [
    {
      titulo: "Total de alertas",
      valor: alertas.length,
      icon: "bi-megaphone",
    },
    {
      titulo: "Ativos",
      valor: alertas.filter(
        (a) => a.status === "ativo"
      ).length,
      icon: "bi-broadcast",
    },
    {
      titulo: "Em atendimento",
      valor: alertas.filter(
        (a) => a.status === "em_atendimento"
      ).length,
      icon: "bi-hourglass-split",
    },
    {
      titulo: "Resolvidos",
      valor: alertas.filter(
        (a) => a.status === "resolvido"
      ).length,
      icon: "bi-check-circle",
    },
  ];

  if (!tutor) {
    return (
      <main className="container py-5">
        Redirecionando...
      </main>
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

        <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mt-4 mb-4">

          <div>
            <h1 className="fw-bold">
              Histórico de alertas
            </h1>

            <p className="text-secondary mb-0">
              Acompanhe todas as suas ocorrências.
            </p>
          </div>

          <Link
            href="/alertas/novo"
            className="btn btn-success"
          >
            <i className="bi bi-plus-circle me-2" />
            Novo alerta
          </Link>

        </div>

        {carregando ? (
          <div className="pet-card text-center py-5">
            <div
              className="spinner-border text-success"
              role="status"
            >
              <span className="visually-hidden">
                Carregando...
              </span>
            </div>

            <p className="text-secondary mt-3 mb-0">
              Carregando suas ocorrências...
            </p>
          </div>
        ) : erro ? (
          <div className="alert alert-danger" role="alert">
            {erro}
          </div>
        ) : (
          <>
            <div className="row g-3 mb-4">
              {indicadores.map((item) => (
                <div
                  className="col-6 col-lg-3"
                  key={item.titulo}
                >
                  <article className="pet-card h-100">
                    <div className="pet-icon mb-3">
                      <i className={`bi ${item.icon}`} />
                    </div>

                    <h2 className="h3 fw-bold">
                      {item.valor}
                    </h2>

                    <small className="text-secondary">
                      {item.titulo}
                    </small>
                  </article>
                </div>
              ))}
            </div>

            <section className="pet-card mb-4">
              <h2 className="h5 fw-bold mb-4">
                <i className="bi bi-funnel me-2" />
                Filtros de ocorrências
              </h2>

              <div className="row g-3">

                <div className="col-12 col-md-6">
                  <label
                    htmlFor="filtro-tipo"
                    className="form-label fw-semibold"
                  >
                    Tipo de alerta
                  </label>

                  <select
                    id="filtro-tipo"
                    className="form-select"
                    value={tipo}
                    onChange={(e) =>
                      setTipo(
                        e.target.value as TipoAlerta | "todos"
                      )
                    }
                  >
                    <option value="todos">
                      Todos os tipos
                    </option>
                    <option value="perdido">
                      Animais perdidos
                    </option>
                    <option value="encontrado">
                      Animais encontrados
                    </option>
                  </select>
                </div>

                <div className="col-12 col-md-6">
                  <label
                    htmlFor="filtro-status"
                    className="form-label fw-semibold"
                  >
                    Status
                  </label>

                  <select
                    id="filtro-status"
                    className="form-select"
                    value={status}
                    onChange={(e) =>
                      setStatus(
                        e.target.value as StatusAlerta | "todos"
                      )
                    }
                  >
                    <option value="todos">
                      Todos os status
                    </option>
                    <option value="ativo">
                      Ativo
                    </option>
                    <option value="em_atendimento">
                      Em atendimento
                    </option>
                    <option value="resolvido">
                      Resolvido
                    </option>
                    <option value="cancelado">
                      Cancelado
                    </option>
                  </select>
                </div>

              </div>
            </section>

            <h2 className="h4 fw-bold mb-4">
              Minhas ocorrências ({filtrados.length})
            </h2>

            {filtrados.length === 0 ? (
              <div className="pet-card text-center py-5">

                <div className="pet-icon mx-auto mb-4">
                  <i className="bi bi-clock-history" />
                </div>

                <h3 className="h5 fw-bold">
                  Nenhuma ocorrência encontrada
                </h3>

                <p className="text-secondary">
                  {alertas.length === 0
                    ? "Você ainda não registrou nenhum alerta."
                    : "Nenhum alerta corresponde aos filtros selecionados."}
                </p>

                {alertas.length === 0 ? (
                  <Link
                    href="/alertas/novo"
                    className="btn btn-success"
                  >
                    Registrar meu primeiro alerta
                  </Link>
                ) : (
                  <button
                    className="btn btn-outline-success"
                    onClick={() => {
                      setTipo("todos");
                      setStatus("todos");
                    }}
                  >
                    Limpar filtros
                  </button>
                )}

              </div>
            ) : (
              <div className="row g-4">

                {filtrados.map((alerta) => (
                  <div
                    className="col-12 col-md-6"
                    key={alerta._id}
                  >
                    <article className="pet-card h-100 d-flex flex-column">

                      <div className="d-flex flex-wrap justify-content-between gap-2 mb-3">

                        <span
                          className={`badge ${
                            alerta.tipo === "perdido"
                              ? "text-bg-warning"
                              : "text-bg-success"
                          }`}
                        >
                          {alerta.tipo === "perdido"
                            ? "Animal perdido"
                            : "Animal encontrado"}
                        </span>

                        <span
                          className={`badge ${
                            statusClasses[alerta.status]
                          }`}
                        >
                          {statusLabels[alerta.status]}
                        </span>

                      </div>

                      <h3 className="h5 fw-bold text-capitalize">
                        {alerta.especie || "Espécie não informada"}
                      </h3>

                      <p>
                        {alerta.descricao ||
                          "Nenhuma descrição informada."}
                      </p>

                      <p className="small text-secondary">
                        <i className="bi bi-calendar3 me-2" />

                        {new Date(
                          alerta.criadoEm
                        ).toLocaleDateString("pt-BR")}
                      </p>

                      <div className="mt-auto pt-3">
                        <Link
                          href={`/alertas/${alerta._id}`}
                          className="btn btn-outline-success w-100"
                        >
                          Ver detalhes
                          <i className="bi bi-arrow-right ms-2" />
                        </Link>
                      </div>

                    </article>
                  </div>
                ))}

              </div>
            )}
          </>
        )}

      </main>

      <Footer />
    </>
  );
}
