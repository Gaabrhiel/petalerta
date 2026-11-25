"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";

import { useAuth } from "@/contexts/AuthContext";
import { animalService } from "@/services/animalService";
import { alertaService } from "@/services/alertaService";
import { notificacaoService } from "@/services/notificacaoService";

interface Estatisticas {
  animais: number;
  alertas: number;
  abertos: number;
  resolvidos: number;
  notificacoes: number;
}

function obterIniciais(nome: string) {
  return nome
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((parte) => parte.charAt(0).toUpperCase())
    .join("");
}

export default function PerfilPage() {
  const router = useRouter();
  const { tutor, logout } = useAuth();

  const [estatisticas, setEstatisticas] =
    useState<Estatisticas | null>(null);

  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");

  useEffect(() => {
    if (!tutor) {
      router.replace("/login");
    }
  }, [tutor, router]);

  useEffect(() => {
    if (!tutor) return;

    let ativo = true;

    Promise.all([
      animalService.listar(tutor._id),
      alertaService.historico(tutor._id),
      notificacaoService.listar(tutor._id),
    ])
      .then(([animais, alertas, notificacoes]) => {
        if (!ativo) return;

        setEstatisticas({
          animais: animais.dados.filter(
            (animal) => !animal.excluidoEm
          ).length,

          alertas: alertas.dados.length,

          abertos: alertas.dados.filter(
            (alerta) =>
              alerta.status === "ativo" ||
              alerta.status === "em_atendimento"
          ).length,

          resolvidos: alertas.dados.filter(
            (alerta) => alerta.status === "resolvido"
          ).length,

          notificacoes: notificacoes.dados.filter(
            (item) => item.status === "nao_lida"
          ).length,
        });

        setErro("");
      })
      .catch((error) => {
        if (ativo) {
          setErro(
            error instanceof Error
              ? error.message
              : "Não foi possível carregar suas atividades."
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

  function sair() {
    logout();
    router.replace("/login");
  }

  if (!tutor) {
    return (
      <main className="container py-5">
        Redirecionando...
      </main>
    );
  }

  const indicadores = [
    {
      titulo: "Meus animais",
      valor: estatisticas?.animais,
      icone: "bi-heart",
      href: "/animais",
    },
    {
      titulo: "Alertas registrados",
      valor: estatisticas?.alertas,
      icone: "bi-megaphone",
      href: "/historico",
    },
    {
      titulo: "Ocorrências em aberto",
      valor: estatisticas?.abertos,
      icone: "bi-clock-history",
      href: "/historico",
    },
    {
      titulo: "Ocorrências resolvidas",
      valor: estatisticas?.resolvidos,
      icone: "bi-check-circle",
      href: "/historico",
    },
    {
      titulo: "Notificações não lidas",
      valor: estatisticas?.notificacoes,
      icone: "bi-bell",
      href: "/notificacoes",
    },
  ];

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
          <h1 className="fw-bold">Meu perfil</h1>

          <p className="text-secondary">
            Consulte seus dados e acompanhe suas
            atividades na comunidade PetAlerta.
          </p>
        </div>

        <section className="profile-banner mb-4">

          <div className="profile-avatar">
            {obterIniciais(tutor.nome)}
          </div>

          <div className="profile-identity">
            <span className="profile-label">
              COMUNIDADE PETALERTA
            </span>

            <h2 className="fw-bold mt-2 mb-1">
              {tutor.nome}
            </h2>

            <p className="mb-2">
              {tutor.email}
            </p>

            <span className="profile-member">
              <i className="bi bi-person-check me-2" />
              Tutor cadastrado
            </span>
          </div>

        </section>

        <div className="row g-4 mb-5">

          <div className="col-12 col-lg-7">

            <section className="pet-card h-100">

              <h2 className="h5 fw-bold mb-4">
                <i className="bi bi-person-vcard me-2" />
                Informações pessoais
              </h2>

              <div className="profile-field">
                <div className="pet-icon">
                  <i className="bi bi-person" />
                </div>

                <div>
                  <small className="text-secondary">
                    Nome completo
                  </small>

                  <p className="fw-semibold mb-0">
                    {tutor.nome}
                  </p>
                </div>
              </div>

              <div className="profile-field">
                <div className="pet-icon">
                  <i className="bi bi-envelope" />
                </div>

                <div>
                  <small className="text-secondary">
                    E-mail
                  </small>

                  <p className="fw-semibold mb-0">
                    {tutor.email}
                  </p>
                </div>
              </div>

              <div className="profile-field">
                <div className="pet-icon">
                  <i className="bi bi-telephone" />
                </div>

                <div>
                  <small className="text-secondary">
                    Telefone
                  </small>

                  <p className="fw-semibold mb-0">
                    {tutor.telefone || "Não informado"}
                  </p>
                </div>
              </div>

              {tutor.criadoEm && (
                <div className="profile-field">
                  <div className="pet-icon">
                    <i className="bi bi-calendar3" />
                  </div>

                  <div>
                    <small className="text-secondary">
                      Membro desde
                    </small>

                    <p className="fw-semibold mb-0">
                      {new Date(
                        tutor.criadoEm
                      ).toLocaleDateString("pt-BR")}
                    </p>
                  </div>
                </div>
              )}

            </section>
          </div>

          <div className="col-12 col-lg-5">

            <section className="pet-card h-100">

              <h2 className="h5 fw-bold mb-4">
                <i className="bi bi-person-gear me-2" />
                Minha conta
              </h2>

              <p className="text-secondary">
                Gerencie sua sessão e acesse rapidamente
                as principais funcionalidades.
              </p>

              <div className="d-grid gap-3">

                <Link
                  href="/animais"
                  className="btn btn-outline-success"
                >
                  <i className="bi bi-heart me-2" />
                  Gerenciar meus animais
                </Link>

                <Link
                  href="/alertas/novo"
                  className="btn btn-outline-success"
                >
                  <i className="bi bi-megaphone me-2" />
                  Registrar novo alerta
                </Link>

                <Link
                  href="/notificacoes"
                  className="btn btn-outline-success"
                >
                  <i className="bi bi-bell me-2" />
                  Minhas notificações
                </Link>

                <hr className="my-1" />

                <button
                  type="button"
                  className="btn btn-outline-danger"
                  onClick={sair}
                >
                  <i className="bi bi-box-arrow-right me-2" />
                  Sair da minha conta
                </button>

              </div>

            </section>
          </div>

        </div>

        <h2 className="h4 fw-bold mb-4">
          Minhas atividades
        </h2>

        {erro && (
          <div className="alert alert-danger" role="alert">
            {erro}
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
              Carregando atividades...
            </p>

          </div>
        ) : estatisticas && (
          <div className="row g-3">

            {indicadores.map((item) => (
              <div
                className="col-12 col-sm-6 col-lg"
                key={item.titulo}
              >
                <Link
                  href={item.href}
                  className="text-decoration-none text-reset"
                >
                  <article className="pet-card profile-stat h-100">

                    <div className="pet-icon mb-3">
                      <i className={`bi ${item.icone}`} />
                    </div>

                    <h3 className="display-6 fw-bold mb-1">
                      {item.valor}
                    </h3>

                    <p className="text-secondary small mb-0">
                      {item.titulo}
                    </p>

                  </article>
                </Link>
              </div>
            ))}

          </div>
        )}

      </main>

      <Footer />
    </>
  );
}
