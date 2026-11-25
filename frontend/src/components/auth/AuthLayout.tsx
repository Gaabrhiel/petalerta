import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

interface AuthLayoutProps {
  titulo: string;
  descricao: string;
  children: ReactNode;
}

export default function AuthLayout({
  titulo,
  descricao,
  children,
}: AuthLayoutProps) {
  return (
    <main className="auth-page">
      <div className="container">
        <div className="auth-container">
          <div className="row g-0">

            <div className="col-lg-6">
              <div className="auth-content">

                <Link
                  href="/"
                  className="pet-brand d-flex align-items-center gap-2 mb-5"
                >
                  <Image
                    src="/images/logo.svg"
                    width={42}
                    height={42}
                    alt=""
                    unoptimized
                  />
                  PetAlerta
                </Link>

                <h1 className="fw-bold">
                  {titulo}
                </h1>

                <p className="text-secondary mb-4">
                  {descricao}
                </p>

                {children}

                <Link
                  href="/"
                  className="auth-back mt-4"
                >
                  <i className="bi bi-arrow-left me-2"></i>
                  Voltar para o início
                </Link>

              </div>
            </div>

            <div className="col-lg-6 d-none d-lg-block">
              <div className="auth-visual">
                <Image
                  src="/images/hero-dog.jpg"
                  alt="Cachorro golden retriever"
                  fill
                  sizes="50vw"
                  className="auth-photo"
                />

                <div className="auth-overlay">
                  <h2 className="fw-bold">
                    Juntos, podemos transformar histórias.
                  </h2>

                  <p className="mb-0">
                    Cada reencontro começa com uma atitude.
                  </p>
                </div>
              </div>
            </div>

          </div>
        </div>
      </div>
    </main>
  );
}
