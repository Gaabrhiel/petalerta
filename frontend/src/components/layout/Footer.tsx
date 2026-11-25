import Image from "next/image";

export default function Footer() {
  return (
    <footer className="pet-footer py-5">
      <div className="container">
        <div className="row align-items-center g-4">
          <div className="col-md-6">
            <div className="d-flex align-items-center gap-2 mb-3">
              <Image
                src="/images/logo.svg"
                alt=""
                width={40}
                height={40}
                unoptimized
              />

              <h4 className="fw-bold mb-0">
                PetAlerta
              </h4>
            </div>

            <p className="mb-0">
              Conectando pessoas, reencontrando famílias.
            </p>
          </div>

          <div className="col-md-6 text-md-end">
            <p className="mb-1">
              Projeto acadêmico — Sistemas de Banco de Dados II
            </p>

            <small>
              © 2026 PetAlerta. Todos os direitos reservados.
            </small>
          </div>
        </div>
      </div>
    </footer>
  );
}
