export default function Footer() {
  return (
    <footer className="pet-footer py-5">
      <div className="container">
        <div className="row align-items-center g-4">
          <div className="col-md-6">
            <h4 className="fw-bold">
              <i className="bi bi-heart-fill me-2" aria-hidden="true"></i>
              PetAlerta
            </h4>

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
