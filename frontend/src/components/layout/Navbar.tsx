import Link from "next/link";

export default function Navbar() {
  return (
    <header className="bg-white border-bottom">
      <nav
        className="container py-3"
        aria-label="Navegação principal"
      >
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-3">
          <Link
            href="/"
            className="pet-brand d-flex align-items-center gap-2"
          >
            <i className="bi bi-heart-fill" aria-hidden="true"></i>
            PetAlerta
          </Link>

          <div className="d-flex flex-wrap align-items-center gap-3">
            <Link href="/">Início</Link>

            <Link href="/#como-funciona">
              Como funciona
            </Link>
          </div>
        </div>
      </nav>
    </header>
  );
}
