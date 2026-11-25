
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { useAuth } from "@/contexts/AuthContext";
import { notificacaoService } from "@/services/notificacaoService";

import type { Notificacao } from "@/types/notificacao";

type Filtro = "todas" | "nao_lida" | "lida";

function formatarDistancia(metros: number) {
  if (metros < 1000) {
    return `${Math.round(metros)} m`;
  }

  return `${(metros / 1000).toLocaleString("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} km`;
}

function formatarData(data: string) {
  return new Date(data).toLocaleString("pt-BR");
}

export default function NotificacoesPage() {
  const router = useRouter();
  const { tutor } = useAuth();

  const [notificacoes, setNotificacoes] =
    useState<Notificacao[]>([]);

  const [filtro, setFiltro] = useState<Filtro>("todas");
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState<string | null>(null);
  const [erro, setErro] = useState("");
  const [sucesso, setSucesso] = useState("");

  useEffect(() => {
    if (!tutor) {
      router.replace("/login");
    }
  }, [tutor, router]);

  useEffect(() => {
    if (!tutor) return;

    let ativo = true;

    notificacaoService.listar(tutor._id)
      .then((resposta) => {
        if (ativo) {
          setNotificacoes(resposta.dados);
          setErro("");
        }
      })
      .catch((error) => {
        if (ativo) {
          setErro(
            error instanceof Error
              ? error.message
              : "Erro ao carregar notificações."
          );
        }
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });

    return () => {
      ativo = false;
    };
  }, [tutor]);

  async function marcarComoLida(id: string) {
    if (!tutor || salvando) return;

    setSalvando(id);
    setErro("");
    setSucesso("");

    try {
      await notificacaoService.marcarComoLida(id);

      setNotificacoes((anteriores) =>
        anteriores.map((notificacao) =>
          notificacao._id === id
            ? {
                ...notificacao,
                status: "lida",
              }
            : notificacao
        )
      );

      setSucesso("Notificação marcada como lida.");
    } catch (error) {
      setErro(
        error instanceof Error
          ? error.message
          : "Erro ao atualizar notificação."
      );
    } finally {
      setSalvando(null);
    }
  }

  const total = notificacoes.length;

  const naoLidas = notificacoes.filter(
    (item) => item.status === "nao_lida"
  ).length;

  const lidas = total - naoLidas;

  const filtradas = notificacoes.filter(
    (item) => filtro === "todas" || item.status === filtro
  );

  const indicadores = [
    {
      titulo: "Total de notificações",
      valor: total,
      icone: "bi-bell",
    },
    {
      titulo: "Não lidas",
      valor: naoLidas,
      icone: "bi-bell-fill",
    },
    {
      titulo: "Lidas",
      valor: lidas,
      icone: "bi-check2-circle",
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

        <div className="mt-4 mb-4">
          <h1 className="fw-bold">
            Notificações
          </h1>

          <p className="text-secondary">
            Acompanhe possíveis correspondências entre
            animais perdidos e encontrados.
          </p>
        </div>

        {erro && (
          <div className="alert alert-danger" role="alert">
            <i className="bi bi-exclamation-circle me-2" />
            {erro}
          </div>
        )}

        {sucesso && (
          <div className="alert alert-success" role="status">
            <i className="bi bi-check-circle me-2" />
            {sucesso}
          </div>
        )}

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
              Carregando notificações...
            </p>
          </div>
        ) : (
          <>
            <div className="row g-3 mb-4">
              {indicadores.map((item) => (
                <div
                  className="col-12 col-sm-4"
                  key={item.titulo}
                >
                  <article className="pet-card h-100">
                    <div className="pet-icon mb-3">
                      <i className={`bi ${item.icone}`} />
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
              <h2 className="h5 fw-bold mb-3">
                <i className="bi bi-funnel me-2" />
                Filtrar notificações
              </h2>

              <div className="d-flex flex-wrap gap-2">
                <button
                  type="button"
                  className={`btn ${
                    filtro === "todas"
                      ? "btn-success"
                      : "btn-outline-success"
                  }`}
                  aria-pressed={filtro === "todas"}
                  onClick={() => setFiltro("todas")}
                >
                  Todas ({total})
                </button>

                <button
                  type="button"
                  className={`btn ${
                    filtro === "nao_lida"
                      ? "btn-success"
                      : "btn-outline-success"
                  }`}
                  aria-pressed={filtro === "nao_lida"}
                  onClick={() => setFiltro("nao_lida")}
                >
                  Não lidas ({naoLidas})
                </button>

                <button
                  type="button"
                  className={`btn ${
                    filtro === "lida"
                      ? "btn-success"
                      : "btn-outline-success"
                  }`}
                  aria-pressed={filtro === "lida"}
                  onClick={() => setFiltro("lida")}
                >
                  Lidas ({lidas})
                </button>
              </div>
            </section>

            <div className="alert alert-light border mb-4">
              <i className="bi bi-info-circle me-2" />
              As notificações são geradas automaticamente
              quando o sistema identifica alertas de animais
              da mesma espécie dentro do raio de proximidade
              definido pelo backend. Uma correspondência não
              confirma que se trata do mesmo animal.
            </div>

            <h2 className="h4 fw-bold mb-4">
              Minhas notificações ({filtradas.length})
            </h2>

            {filtradas.length === 0 ? (
              <div className="pet-card text-center py-5">
                <div className="pet-icon mx-auto mb-3">
                  <i className="bi bi-bell-slash" />
                </div>

                <h3 className="h5 fw-bold">
                  Nenhuma notificação
                </h3>

                <p className="text-secondary mb-0">
                  Não há notificações para o filtro selecionado.
                </p>
              </div>
            ) : (
              <div className="d-flex flex-column gap-3">

                {filtradas.map((notificacao) => (
                  <article
                    key={notificacao._id}
                    className="pet-card"
                    style={{
                      borderLeft:
                        notificacao.status === "nao_lida"
                          ? "4px solid #0F766E"
                          : undefined,
                    }}
                  >
                    <div className="d-flex align-items-start gap-3">

                      <div className="pet-icon flex-shrink-0">
                        <i
                          className={`bi ${
                            notificacao.status === "nao_lida"
                              ? "bi-bell-fill"
                              : "bi-bell"
                          }`}
                        />
                      </div>

                      <div className="flex-grow-1">
                        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">

                          <h3 className="h5 fw-bold mb-0">
                            Possível correspondência
                          </h3>

                          <span
                            className={`badge ${
                              notificacao.status === "nao_lida"
                                ? "bg-success"
                                : "bg-secondary"
                            }`}
                          >
                            {notificacao.status === "nao_lida"
                              ? "Nova"
                              : "Lida"}
                          </span>

                        </div>

                        <small className="text-secondary">
                          {formatarData(notificacao.criadaEm)}
                        </small>

                        <p className="mt-3 mb-2">
                          Um animal da espécie{" "}
                          <strong>
                            {notificacao.especie}
                          </strong>{" "}
                          foi encontrado próximo à região
                          de um alerta de desaparecimento.
                        </p>

                        <p className="text-success fw-semibold mb-3">
                          <i className="bi bi-geo-alt me-2" />
                          Distância entre ocorrências:{" "}
                          {formatarDistancia(
                            notificacao.distanciaMetros
                          )}
                        </p>
                      </div>
                    </div>

                    <hr />

                    <div className="d-flex flex-wrap gap-2">

                      <Link
                        href={`/alertas/${notificacao.alertaEncontradoId}`}
                        className="btn btn-success"
                      >
                        <i className="bi bi-search me-2" />
                        Ver animal encontrado
                      </Link>

                      <Link
                        href={`/alertas/${notificacao.alertaPerdidoId}`}
                        className="btn btn-outline-secondary"
                      >
                        Ver alerta perdido
                      </Link>

                      {notificacao.status === "nao_lida" && (
                        <button
                          type="button"
                          className="btn btn-outline-success"
                          disabled={salvando !== null}
                          onClick={() =>
                            marcarComoLida(notificacao._id)
                          }
                        >
                          <i className="bi bi-check2 me-2" />

                          {salvando === notificacao._id
                            ? "Salvando..."
                            : "Marcar como lida"}
                        </button>
                      )}

                    </div>
                  </article>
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
