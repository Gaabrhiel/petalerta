const funcionalidades = [
  {
    icon: "bi-megaphone",
    title: "Perdi meu pet",
    description:
      "Registre um alerta de desaparecimento e mobilize pessoas próximas.",
    color: "feature-orange",
  },
  {
    icon: "bi-heart",
    title: "Encontrei um pet",
    description:
      "Ajude um animal perdido a reencontrar sua família.",
    color: "feature-green",
  },
  {
    icon: "bi-geo-alt",
    title: "Buscar no mapa",
    description:
      "Localize alertas de animais perdidos e encontrados na sua região.",
    color: "feature-blue",
  },
];

export default function Features() {
  return (
    <section
      id="como-funciona"
      className="container features-section"
    >
      <div className="text-center mb-5">
        <span className="section-eyebrow">
          SIMPLES E COLABORATIVO
        </span>

        <h2 className="section-title mt-3">
          Como podemos ajudar?
        </h2>

        <p className="text-secondary">
          Pequenas atitudes podem transformar histórias.
        </p>
      </div>

      <div className="row g-4">
        {funcionalidades.map((item) => (
          <div
            className="col-12 col-md-6 col-lg-4"
            key={item.title}
          >
            <article className="pet-card">
              <div className={`pet-icon mb-4 ${item.color}`}>
                <i
                  className={`bi ${item.icon}`}
                  aria-hidden="true"
                ></i>
              </div>

              <h3 className="h4 fw-bold">
                {item.title}
              </h3>

              <p className="text-secondary mb-0">
                {item.description}
              </p>
            </article>
          </div>
        ))}
      </div>
    </section>
  );
}
