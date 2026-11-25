
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { useAuth } from "@/contexts/AuthContext";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { notificacaoService } from "@/services/notificacaoService";

interface Modulo {
  icon: string;
  titulo: string;
  descricao: string;
  href?: string;
}

const modulos: Modulo[] = [
  {
    icon: "bi-heart",
    titulo: "Meus animais",
    descricao: "Cadastre e gerencie seus pets.",
    href: "/animais",
  },
  {
    icon: "bi-megaphone",
    titulo: "Novo alerta",
    descricao: "Registre um animal perdido ou encontrado.",
    href: "/alertas/novo",
  },
  {
    icon: "bi-geo-alt",
    titulo: "Mapa e busca",
    descricao: "Encontre alertas próximos de você.",
    href: "/mapa",
  },
  {
    icon: "bi-clock-history",
    titulo: "Histórico",
    descricao: "Acompanhe suas ocorrências.",
    href: "/historico",
  },
  {
    icon: "bi-bell",
    titulo: "Notificações",
    descricao: "Acompanhe possíveis correspondências.",
    href: "/notificacoes",
  },
  {
    icon: "bi-person-circle",
    titulo: "Meu perfil",
    descricao: "Consulte seus dados pessoais.",
    href: "/perfil",
  },
];

export default function PainelPage() {
  const router = useRouter();
  const { tutor } = useAuth();

  const [naoLidas, setNaoLidas] =
    useState<number | null>(null);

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
          setNaoLidas(
            resposta.meta?.naoLidas ??
              resposta.dados.filter(
                (item) => item.status === "nao_lida"
              ).length
          );
        }
      })
      .catch(() => {
        if (ativo) setNaoLidas(null);
      });

    return () => {
      ativo = false;
    };
  }, [tutor]);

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

        <div className="dashboard-welcome mb-5">
          <span className="section-eyebrow">
            MEU PAINEL
          </span>

          <h1 className="fw-bold mt-3">
            Olá, {tutor.nome.split(" ")[0]}!
          </h1>

          <p className="mb-0">
            Bem-vindo à comunidade PetAlerta.
            Como podemos ajudar hoje?
          </p>
        </div>

        <h2 className="h4 fw-bold mb-4">
          Acesso às funcionalidades
        </h2>

        <div className="row g-4">
          {modulos.map((modulo) => (
            <div
              className="col-12 col-md-6 col-lg-4"
              key={modulo.titulo}
            >
              <article className="pet-card h-100">

                <div className="d-flex justify-content-between align-items-start">

                  <div className="pet-icon mb-3">
                    <i
                      className={`bi ${modulo.icon}`}
                      aria-hidden="true"
                    />
                  </div>

                  {modulo.href === "/notificacoes" &&
                    naoLidas !== null &&
                    naoLidas > 0 && (
                      <span className="badge rounded-pill bg-danger">
                        {naoLidas}{" "}
                        {naoLidas === 1 ? "nova" : "novas"}
                      </span>
                    )}

                </div>

                <h3 className="h5 fw-bold">
                  {modulo.titulo}
                </h3>

                <p className="text-secondary">
                  {modulo.descricao}
                </p>

                {modulo.href ? (
                  <Link
                    href={modulo.href}
                    className="btn btn-outline-success mt-2"
                  >
                    Acessar
                    <i className="bi bi-arrow-right ms-2" />
                  </Link>
                ) : (
                  <small className="text-secondary">
                    Em desenvolvimento
                  </small>
                )}

              </article>
            </div>
          ))}
        </div>

      </main>

      <Footer />
    </>
  );
}
