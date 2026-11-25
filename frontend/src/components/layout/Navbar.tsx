"use client";

import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";

export default function Navbar() {
  const router = useRouter();
  const { tutor, logout } = useAuth();

  function sair() {
    logout();
    router.replace("/");
  }

  return (
    <header className="pet-navbar bg-white border-bottom">
      <nav
        className="container py-3"
        aria-label="Navegação principal"
      >
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-3">

          <Link
            href="/"
            className="pet-brand d-flex align-items-center gap-2"
          >
            <Image
              src="/images/logo.svg"
              alt=""
              width={42}
              height={42}
              unoptimized
            />

            <span>PetAlerta</span>
          </Link>

          <div className="d-flex flex-wrap align-items-center gap-3">

            <Link href="/" className="pet-nav-link">
              Início
            </Link>

            {tutor ? (
              <>
                <Link
                  href="/painel"
                  className="pet-nav-link"
                >
                  Meu painel
                </Link>

                <button
                  onClick={sair}
                  className="btn btn-pet-outline"
                >
                  <i className="bi bi-box-arrow-right me-2"></i>
                  Sair
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/#como-funciona"
                  className="pet-nav-link"
                >
                  Como funciona
                </Link>

                <Link
                  href="/login"
                  className="pet-nav-link"
                >
                  Entrar
                </Link>

                <Link
                  href="/cadastro"
                  className="btn btn-pet"
                >
                  Criar conta
                </Link>
              </>
            )}

          </div>
        </div>
      </nav>
    </header>
  );
}
