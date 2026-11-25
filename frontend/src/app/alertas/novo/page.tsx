"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";

import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { useAuth } from "@/contexts/AuthContext";
import { animalService } from "@/services/animalService";
import { alertaService } from "@/services/alertaService";

import type { Animal } from "@/types/animal";
import type {
  TipoAlerta,
  CadastroAlerta,
} from "@/types/alerta";

const SeletorLocalizacao = dynamic(
  () => import("@/components/mapa/SeletorLocalizacao"),
  {
    ssr: false,
    loading: () => (
      <div className="text-center py-5">
        Carregando mapa...
      </div>
    ),
  }
);

interface Localizacao {
  latitude: number;
  longitude: number;
}

export default function NovoAlertaPage() {
  const router = useRouter();
  const { tutor } = useAuth();

  const [tipo, setTipo] =
    useState<TipoAlerta>("perdido");

  const [animais, setAnimais] = useState<Animal[]>([]);
  const [animalId, setAnimalId] = useState("");
  const [especie, setEspecie] = useState("");
  const [descricao, setDescricao] = useState("");
  const [fotoUrl, setFotoUrl] = useState("");

  const [localizacao, setLocalizacao] =
    useState<Localizacao | null>(null);

  const [carregando, setCarregando] = useState(true);
  const [enviando, setEnviando] = useState(false);
  const [localizando, setLocalizando] = useState(false);

  const [erro, setErro] = useState("");
  const [erroAnimais, setErroAnimais] = useState("");
  const [sucesso, setSucesso] = useState(false);

  const [notificacoes, setNotificacoes] =
    useState<number | null>(null);

  useEffect(() => {
    if (!tutor) {
      router.replace("/login");
      return;
    }

    let ativo = true;

    animalService
      .listar(tutor._id)
      .then((resposta) => {
        if (ativo) {
          setAnimais(resposta.dados);
        }
      })
      .catch((error: unknown) => {
        if (ativo) {
          setErroAnimais(
            error instanceof Error
              ? error.message
              : "Erro ao carregar animais."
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

  function reiniciarFormulario() {
    setTipo("perdido");
    setAnimalId("");
    setEspecie("");
    setDescricao("");
    setFotoUrl("");
    setLocalizacao(null);
    setErro("");
    setNotificacoes(null);
    setSucesso(false);
    setEnviando(false);

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  }

  function obterLocalizacao() {
    setErro("");

    if (!navigator.geolocation) {
      setErro(
        "Seu navegador não suporta geolocalização."
      );
      return;
    }

    setLocalizando(true);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocalizacao({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        });

        setLocalizando(false);
      },
      () => {
        setErro(
          "Não foi possível obter sua localização. " +
          "Selecione um ponto diretamente no mapa."
        );

        setLocalizando(false);
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
      }
    );
  }

  async function registrarAlerta(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (!tutor || enviando) return;

    setErro("");

    if (tipo === "perdido" && !animalId) {
      setErro("Selecione o animal desaparecido.");
      return;
    }

    if (tipo === "encontrado" && !especie) {
      setErro("Informe a espécie do animal.");
      return;
    }

    if (!localizacao) {
      setErro("Selecione a localização da ocorrência.");
      return;
    }

    setEnviando(true);

    const dados: CadastroAlerta = {
      tipo,
      tutorId: tutor._id,
      descricao: descricao.trim(),

      localizacao: {
        type: "Point",
        coordinates: [
          localizacao.longitude,
          localizacao.latitude,
        ],
      },

      fotos: fotoUrl.trim()
        ? [fotoUrl.trim()]
        : [],
    };

    if (tipo === "perdido") {
      dados.animalId = animalId;
    } else {
      dados.especie = especie;
    }

    try {
      const resposta =
        await alertaService.cadastrar(dados);

      setNotificacoes(
        resposta.meta?.notificacoes
          ?.notificacoesCriadas ?? null
      );

      setSucesso(true);

      window.scrollTo({
        top: 0,
        behavior: "smooth",
      });
    } catch (error: unknown) {
      setErro(
        error instanceof Error
          ? error.message
          : "Não foi possível registrar o alerta."
      );
    } finally {
      setEnviando(false);
    }
  }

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
            Registrar novo alerta
          </h1>

          <p className="text-secondary">
            Ajude um animal a reencontrar sua família.
          </p>
        </div>

        {sucesso ? (
          <div className="pet-card text-center py-5">

            <div className="alert-success-icon mx-auto mb-4">
              <i className="bi bi-check-circle" />
            </div>

            <h2 className="h3 fw-bold">
              Alerta registrado com sucesso!
            </h2>

            <p className="text-secondary">
              Sua ocorrência foi registrada no PetAlerta.
            </p>

            {notificacoes !== null && (
              <div className="alert alert-success">
                <i className="bi bi-bell me-2" />
                {notificacoes} notificação(ões) gerada(s)
                por proximidade.
              </div>
            )}

            <div className="d-flex flex-wrap justify-content-center gap-3">
              <button
                type="button"
                className="btn btn-pet-primary"
                onClick={reiniciarFormulario}
              >
                <i className="bi bi-plus-circle me-2" />
                Registrar outro alerta
              </button>

              <Link
                href="/painel"
                className="btn btn-outline-secondary"
                onClick={reiniciarFormulario}
              >
                Voltar ao meu painel
              </Link>
            </div>

          </div>
        ) : (
          <form
            className="pet-card alert-form"
            onSubmit={registrarAlerta}
          >

            <fieldset
              disabled={enviando}
              className="border-0 p-0 m-0"
            >

              <h2 className="h5 fw-bold mb-3">
                Tipo de ocorrência
              </h2>

              <div className="row g-3 mb-4">

                <div className="col-12 col-sm-6">
                  <button
                    type="button"
                    aria-pressed={tipo === "perdido"}
                    className={
                      "alert-type-button lost " +
                      (tipo === "perdido"
                        ? "selected"
                        : "")
                    }
                    onClick={() => {
                      setTipo("perdido");
                      setErro("");
                    }}
                  >
                    <i className="bi bi-megaphone" />

                    <strong>Perdi meu pet</strong>

                    <small>
                      Registrar desaparecimento
                    </small>
                  </button>
                </div>

                <div className="col-12 col-sm-6">
                  <button
                    type="button"
                    aria-pressed={tipo === "encontrado"}
                    className={
                      "alert-type-button found " +
                      (tipo === "encontrado"
                        ? "selected"
                        : "")
                    }
                    onClick={() => {
                      setTipo("encontrado");
                      setErro("");
                    }}
                  >
                    <i className="bi bi-heart" />

                    <strong>Encontrei um pet</strong>

                    <small>
                      Ajudar um animal perdido
                    </small>
                  </button>
                </div>

              </div>

              {tipo === "perdido" ? (
                <div className="mb-4">

                  <label
                    htmlFor="animal"
                    className="form-label fw-semibold"
                  >
                    Selecione seu animal *
                  </label>

                  <select
                    id="animal"
                    className="form-select"
                    value={animalId}
                    onChange={(event) =>
                      setAnimalId(event.target.value)
                    }
                    required
                    disabled={carregando}
                  >
                    <option value="">
                      {carregando
                        ? "Carregando animais..."
                        : "Selecione um animal"}
                    </option>

                    {animais.map((animal) => (
                      <option
                        key={animal._id}
                        value={animal._id}
                      >
                        {animal.nome} - {animal.especie}
                      </option>
                    ))}
                  </select>

                  {erroAnimais && (
                    <div className="alert alert-danger mt-3">
                      {erroAnimais}
                    </div>
                  )}

                  {!carregando &&
                    !erroAnimais &&
                    animais.length === 0 && (
                    <div className="alert alert-warning mt-3">
                      Você ainda não possui animais
                      cadastrados.{" "}

                      <Link href="/animais">
                        Cadastre seu pet.
                      </Link>
                    </div>
                  )}

                </div>
              ) : (
                <div className="mb-4">

                  <label
                    htmlFor="especie"
                    className="form-label fw-semibold"
                  >
                    Espécie do animal *
                  </label>

                  <select
                    id="especie"
                    className="form-select"
                    value={especie}
                    onChange={(event) =>
                      setEspecie(event.target.value)
                    }
                    required
                  >
                    <option value="">
                      Selecione a espécie
                    </option>
                    <option value="cachorro">
                      Cachorro
                    </option>
                    <option value="gato">
                      Gato
                    </option>
                    <option value="ave">
                      Ave
                    </option>
                    <option value="outro">
                      Outro
                    </option>
                  </select>

                </div>
              )}

              <div className="mb-4">

                <label
                  htmlFor="descricao"
                  className="form-label fw-semibold"
                >
                  Descrição da ocorrência
                </label>

                <textarea
                  id="descricao"
                  className="form-control"
                  rows={4}
                  value={descricao}
                  onChange={(event) =>
                    setDescricao(event.target.value)
                  }
                  placeholder="Informe características do animal, local e circunstâncias da ocorrência..."
                />

              </div>

              <div className="mb-4">

                <label className="form-label fw-semibold">
                  Localização da ocorrência *
                </label>

                <p className="text-secondary small">
                  Clique no mapa para marcar o local
                  onde o animal foi perdido ou encontrado.
                </p>

                <SeletorLocalizacao
                  localizacao={localizacao}
                  onChange={(ponto) => {
                    setLocalizacao(ponto);
                    setErro("");
                  }}
                />

                <button
                  type="button"
                  className="btn btn-outline-success mt-3"
                  onClick={obterLocalizacao}
                  disabled={localizando}
                >
                  <i className="bi bi-crosshair me-2" />

                  {localizando
                    ? "Obtendo localização..."
                    : "Usar minha localização atual"}
                </button>

                {localizacao && (
                  <div className="location-feedback mt-3">

                    <i className="bi bi-geo-alt-fill me-2" />

                    Localização selecionada

                    <div className="small mt-1">
                      Latitude:{" "}
                      {localizacao.latitude.toFixed(6)}
                      {" | "}
                      Longitude:{" "}
                      {localizacao.longitude.toFixed(6)}
                    </div>

                  </div>
                )}

              </div>

              <div className="mb-4">

                <label
                  htmlFor="foto"
                  className="form-label fw-semibold"
                >
                  Link da foto (opcional)
                </label>

                <input
                  id="foto"
                  type="url"
                  className="form-control"
                  placeholder="https://..."
                  value={fotoUrl}
                  onChange={(event) =>
                    setFotoUrl(event.target.value)
                  }
                />

              </div>

              {erro && (
                <div
                  className="alert alert-danger"
                  role="alert"
                >
                  <i className="bi bi-exclamation-circle me-2" />
                  {erro}
                </div>
              )}

              <p className="small text-secondary">
                * Campos obrigatórios
              </p>

              <div className="d-flex flex-wrap gap-2">

                <button
                  type="submit"
                  className="btn btn-pet-primary"
                  disabled={enviando}
                >
                  <i className="bi bi-megaphone me-2" />

                  {enviando
                    ? "Registrando..."
                    : "Registrar alerta"}
                </button>

                <Link
                  href="/painel"
                  className="btn btn-outline-secondary"
                >
                  Cancelar
                </Link>

              </div>

            </fieldset>

          </form>
        )}

      </main>

      <Footer />
    </>
  );
}
