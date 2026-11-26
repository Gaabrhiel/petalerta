"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";

import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { useAuth } from "@/contexts/AuthContext";
import { alertaService } from "@/services/alertaService";

import type {
  DetalhesAlerta,
  StatusAlerta,
} from "@/types/alerta";

const statusLabels: Record<StatusAlerta, string> = {
  ativo: "Ativo",
  em_atendimento: "Em atendimento",
  resolvido: "Resolvido",
  cancelado: "Cancelado",
};

const statusClasses: Record<StatusAlerta, string> = {
  ativo: "bg-primary",
  em_atendimento: "bg-warning text-dark",
  resolvido: "bg-success",
  cancelado: "bg-danger",
};

const transicoes: Record<StatusAlerta, StatusAlerta[]> = {
  ativo: ["em_atendimento", "resolvido", "cancelado"],
  em_atendimento: ["resolvido", "cancelado"],
  resolvido: [],
  cancelado: [],
};

const eventoLabels: Record<string, string> = {
  criacao: "Alerta criado",
  status: "Status atualizado",
  comentario: "Nova atualização",
  foto: "Foto adicionada",
};

const eventoIcones: Record<string, string> = {
  criacao: "bi-megaphone",
  status: "bi-arrow-repeat",
  comentario: "bi-chat-left-text",
  foto: "bi-camera",
};

function formatarData(data: string) {
  return new Date(data).toLocaleString("pt-BR");
}

function urlValida(valor: string) {
  try {
    const url = new URL(valor);
    return ["http:", "https:"].includes(url.protocol);
  } catch {
    return false;
  }
}

export default function DetalhesAlertaPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { tutor } = useAuth();

  const id = params.id;

  const [alerta, setAlerta] = useState<DetalhesAlerta | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);

  const [erro, setErro] = useState("");
  const [sucesso, setSucesso] = useState("");

  const [novoStatus, setNovoStatus] =
    useState<StatusAlerta | "">("");

  const [observacao, setObservacao] = useState("");

  const [tipoEvento, setTipoEvento] =
    useState<"comentario" | "foto">("comentario");

  const [textoEvento, setTextoEvento] = useState("");
  const [fotoUrl, setFotoUrl] = useState("");

  useEffect(() => {
    if (!tutor) {
      router.replace("/login");
    }
  }, [tutor, router]);

  useEffect(() => {
    if (!tutor || !id) return;

    let ativo = true;

    alertaService.buscarPorId(id)
      .then((resposta) => {
        if (ativo) {
          setAlerta(resposta.dados);
          setErro("");
        }
      })
      .catch((error) => {
        if (ativo) {
          setErro(
            error instanceof Error
              ? error.message
              : "Erro ao carregar alerta."
          );
        }
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });

    return () => {
      ativo = false;
    };
  }, [id, tutor]);

  async function recarregarAlerta() {
    const resposta = await alertaService.buscarPorId(id);
    setAlerta(resposta.dados);
  }

  async function atualizarStatus(event: FormEvent) {
    event.preventDefault();

    if (!tutor || !alerta || !novoStatus) return;
    if (alerta.tutorId !== tutor._id) return;
    if (!transicoes[alerta.status].includes(novoStatus)) return;

    if (
      ["resolvido", "cancelado"].includes(novoStatus) &&
      !window.confirm(
        "Confirma esta alteração? O alerta não poderá ser reativado."
      )
    ) {
      return;
    }

    setSalvando(true);
    setErro("");
    setSucesso("");

    try {
      await alertaService.atualizarStatus(
        id,
        novoStatus,
        tutor._id,
        observacao.trim() || undefined
      );

      setNovoStatus("");
      setObservacao("");
      setSucesso("Status atualizado com sucesso!");

      await recarregarAlerta();
    } catch (error) {
      setErro(
        error instanceof Error
          ? error.message
          : "Erro ao atualizar status."
      );
    } finally {
      setSalvando(false);
    }
  }

  async function adicionarEvento(event: FormEvent) {
    event.preventDefault();

    if (!tutor || !alerta) return;
    if (alerta.tutorId !== tutor._id) return;

    setErro("");
    setSucesso("");

    if (tipoEvento === "comentario" && !textoEvento.trim()) {
      setErro("Informe o texto da atualização.");
      return;
    }

    if (tipoEvento === "foto" && !urlValida(fotoUrl.trim())) {
      setErro("Informe um link de foto válido.");
      return;
    }

    setSalvando(true);

    try {
      await alertaService.adicionarEvento(id, {
        tipo: tipoEvento,
        tutorId: tutor._id,
        texto: textoEvento.trim() || undefined,
        fotoUrl:
          tipoEvento === "foto"
            ? fotoUrl.trim()
            : undefined,
      });

      setTextoEvento("");
      setFotoUrl("");
      setSucesso("Atualização registrada com sucesso!");

      await recarregarAlerta();
    } catch (error) {
      setErro(
        error instanceof Error
          ? error.message
          : "Erro ao registrar atualização."
      );
    } finally {
      setSalvando(false);
    }
  }

  if (!tutor) {
    return (
      <main className="container py-5">
        Redirecionando...
      </main>
    );
  }

  const proprietario = alerta?.tutorId === tutor._id;

  return (
    <>
      <Navbar />

      <main className="container py-5">

        <Link
          href="/historico"
          className="text-secondary text-decoration-none"
        >
          <i className="bi bi-arrow-left me-2" />
          Voltar ao histórico
        </Link>

        <div className="mt-4 mb-4">
          <h1 className="fw-bold">
            Detalhes da ocorrência
          </h1>

          <p className="text-secondary">
            Acompanhe as informações e atualizações do alerta.
          </p>
        </div>

        {erro && (
          <div className="alert alert-danger" role="alert">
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
          <div className="text-center py-5">
            <div
              className="spinner-border text-success"
              role="status"
            >
              <span className="visually-hidden">
                Carregando...
              </span>
            </div>
          </div>
        ) : alerta ? (
          <>
            <article className="pet-card mb-4">

              <div className="d-flex flex-wrap gap-2 mb-3">
                <span
                  className={`badge ${
                    alerta.tipo === "perdido"
                      ? "bg-warning text-dark"
                      : "bg-success"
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

              <h2 className="h3 fw-bold text-capitalize">
                {alerta.especie || "Espécie não informada"}
              </h2>

              <p style={{ whiteSpace: "pre-wrap" }}>
                {alerta.descricao || "Sem descrição."}
              </p>

              <hr />

              <div className="row g-3">

                <div className="col-12 col-md-6">
                  <small className="text-secondary">
                    Data de registro
                  </small>
                  <p className="mb-0">
                    <i className="bi bi-calendar me-2" />
                    {formatarData(alerta.criadoEm)}
                  </p>
                </div>

                <div className="col-12 col-md-6">
                  <small className="text-secondary">
                    Última atualização
                  </small>
                  <p className="mb-0">
                    {formatarData(alerta.atualizadoEm)}
                  </p>
                </div>

                <div className="col-12 col-md-6">
                  <small className="text-secondary">
                    Latitude aproximada
                  </small>
                  <p className="mb-0">
                    {alerta.localizacaoAproximada
                      .coordinates[1].toFixed(2)}
                  </p>
                </div>

                <div className="col-12 col-md-6">
                  <small className="text-secondary">
                    Longitude aproximada
                  </small>
                  <p className="mb-0">
                    {alerta.localizacaoAproximada
                      .coordinates[0].toFixed(2)}
                  </p>
                </div>

                {alerta.resolvidoEm && (
                  <div className="col-12">
                    <small className="text-secondary">
                      Resolvido em
                    </small>
                    <p className="mb-0 text-success">
                      {formatarData(alerta.resolvidoEm)}
                    </p>
                  </div>
                )}

              </div>

              {alerta.fotos?.length > 0 && (
                <div className="mt-4">
                  <h3 className="h6 fw-bold">Fotos</h3>

                  {alerta.fotos.filter(urlValida).map((foto, i) => (
                    <a
                      key={i}
                      href={foto}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-outline-success me-2 mb-2"
                    >
                      <i className="bi bi-image me-2" />
                      Visualizar foto {i + 1}
                    </a>
                  ))}
                </div>
              )}

            </article>

            {proprietario && (
              <section className="pet-card mb-4">

                <h2 className="h5 fw-bold mb-3">
                  <i className="bi bi-arrow-repeat me-2" />
                  Atualizar status
                </h2>

                {transicoes[alerta.status].length > 0 ? (
                  <form onSubmit={atualizarStatus}>

                    <label
                      htmlFor="novoStatus"
                      className="form-label fw-semibold"
                    >
                      Novo status
                    </label>

                    <select
                      id="novoStatus"
                      className="form-select mb-3"
                      value={novoStatus}
                      onChange={(event) =>
                        setNovoStatus(
                          event.target.value as StatusAlerta | ""
                        )
                      }
                      required
                    >
                      <option value="">
                        Selecione o novo status
                      </option>

                      {transicoes[alerta.status].map((status) => (
                        <option key={status} value={status}>
                          {statusLabels[status]}
                        </option>
                      ))}
                    </select>

                    <label
                      htmlFor="observacao"
                      className="form-label fw-semibold"
                    >
                      Observação
                    </label>

                    <textarea
                      id="observacao"
                      className="form-control mb-3"
                      rows={3}
                      value={observacao}
                      onChange={(event) =>
                        setObservacao(event.target.value)
                      }
                      placeholder="Descreva o motivo da alteração..."
                    />

                    <button
                      type="submit"
                      className="btn btn-success"
                      disabled={salvando || !novoStatus}
                    >
                      <i className="bi bi-check-lg me-2" />
                      {salvando ? "Salvando..." : "Atualizar status"}
                    </button>

                  </form>
                ) : (
                  <div className="alert alert-secondary mb-0">
                    Esta ocorrência foi encerrada e não pode
                    ter seu status alterado.
                  </div>
                )}

              </section>
            )}

            {proprietario && (
            <section className="pet-card mb-4">

              <h2 className="h5 fw-bold mb-2">
                <i className="bi bi-clock-history me-2" />
                Timeline da ocorrência
              </h2>

              <p className="text-secondary mb-4">
                Acompanhe o histórico de atualizações.
                São exibidos até os 50 eventos mais recentes.
              </p>

              {(alerta.timeline ?? []).length === 0 ? (
                <p className="text-secondary">
                  Nenhuma atualização registrada.
                </p>
              ) : (
                <div className="alerta-timeline">

                  {(alerta.timeline ?? []).map((evento, index) => (
                    <div
                      className="alerta-timeline-item"
                      key={`${evento.criadoEm}-${index}`}
                    >
                      <div className="alerta-timeline-icon">
                        <i
                          className={`bi ${
                            eventoIcones[evento.tipo] ||
                            "bi-info-circle"
                          }`}
                        />
                      </div>

                      <div className="flex-grow-1">

                        <h3 className="h6 fw-bold mb-1">
                          {eventoLabels[evento.tipo] ||
                            evento.tipo}
                        </h3>

                        <small className="text-secondary">
                          {formatarData(evento.criadoEm)}
                        </small>

                        {evento.de && evento.para && (
                          <div className="d-flex flex-wrap gap-2 align-items-center mt-2">
                            <span
                              className={`badge ${
                                statusClasses[evento.de]
                              }`}
                            >
                              {statusLabels[evento.de]}
                            </span>

                            <i className="bi bi-arrow-right" />

                            <span
                              className={`badge ${
                                statusClasses[evento.para]
                              }`}
                            >
                              {statusLabels[evento.para]}
                            </span>
                          </div>
                        )}

                        {evento.texto && (
                          <p className="mt-2 mb-0">
                            {evento.texto}
                          </p>
                        )}

                        {evento.fotoUrl &&
                          urlValida(evento.fotoUrl) && (
                            <a
                              href={evento.fotoUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="btn btn-sm btn-outline-success mt-2"
                            >
                              <i className="bi bi-image me-2" />
                              Visualizar foto
                            </a>
                          )}

                      </div>
                    </div>
                  ))}

                </div>
              )}

            </section>
            )}

            {!proprietario && (
              <div className="alert alert-info">
                <i className="bi bi-shield-lock me-2" />
                O histórico detalhado desta ocorrência é
                restrito ao proprietário do alerta.
              </div>
            )}

            {proprietario && (
              <section className="pet-card">

                <h2 className="h5 fw-bold mb-3">
                  <i className="bi bi-plus-circle me-2" />
                  Adicionar atualização
                </h2>

                <form onSubmit={adicionarEvento}>

                  <label
                    htmlFor="tipoEvento"
                    className="form-label fw-semibold"
                  >
                    Tipo de atualização
                  </label>

                  <select
                    id="tipoEvento"
                    className="form-select mb-3"
                    value={tipoEvento}
                    onChange={(event) =>
                      setTipoEvento(
                        event.target.value as "comentario" | "foto"
                      )
                    }
                  >
                    <option value="comentario">
                      Comentário
                    </option>

                    <option value="foto">
                      Foto
                    </option>
                  </select>

                  <label
                    htmlFor="textoEvento"
                    className="form-label fw-semibold"
                  >
                    Descrição
                  </label>

                  <textarea
                    id="textoEvento"
                    className="form-control mb-3"
                    rows={4}
                    value={textoEvento}
                    required={tipoEvento === "comentario"}
                    onChange={(event) =>
                      setTextoEvento(event.target.value)
                    }
                    placeholder="Informe novidades sobre a ocorrência..."
                  />

                  {tipoEvento === "foto" && (
                    <>
                      <label
                        htmlFor="fotoUrl"
                        className="form-label fw-semibold"
                      >
                        Link da foto
                      </label>

                      <input
                        id="fotoUrl"
                        type="url"
                        className="form-control mb-3"
                        placeholder="https://..."
                        value={fotoUrl}
                        required
                        onChange={(event) =>
                          setFotoUrl(event.target.value)
                        }
                      />
                    </>
                  )}

                  <button
                    type="submit"
                    className="btn btn-success"
                    disabled={salvando}
                  >
                    <i className="bi bi-send me-2" />
                    {salvando
                      ? "Salvando..."
                      : "Registrar atualização"}
                  </button>

                </form>

              </section>
            )}
          </>
        ) : (
          <div className="pet-card text-center">
            Alerta não encontrado.
          </div>
        )}

      </main>

      <Footer />
    </>
  );
}
