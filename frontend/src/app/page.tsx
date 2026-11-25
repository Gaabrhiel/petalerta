import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";

const funcionalidades = [
  {
    icon: "bi-megaphone",
    title: "Perdi meu pet",
    description:
      "Registre um alerta de desaparecimento e mobilize pessoas próximas.",
  },
  {
    icon: "bi-heart",
    title: "Encontrei um pet",
    description:
      "Ajude um animal perdido a reencontrar sua família.",
  },
  {
    icon: "bi-geo-alt",
    title: "Busca por proximidade",
    description:
      "Localize alertas de animais perdidos e encontrados na sua região.",
  },
];

export default function Home() {
  return (
    <>
      <Navbar />

      <main>
        <section className="hero-section">
          <div className="container">
            <div className="row align-items-center g-5">
              <div className="col-lg-6">
                <span className="text-uppercase fw-bold small">
                  Juntos pelos animais
                </span>

                <h1 className="hero-title mt-3">
                  Todo pet merece encontrar o caminho de casa.
                </h1>

                <p className="hero-description mt-4">
                  O PetAlerta conecta pessoas para ajudar
                  animais perdidos a reencontrarem suas
                  famílias por meio de uma rede colaborativa
                  de alertas e localização.
                </p>

                <div className="d-flex flex-column flex-sm-row gap-3 mt-4">
                  <a
                    href="#como-funciona"
                    className="btn btn-pet"
                  >
                    Conheça o PetAlerta
                  </a>
                </div>
              </div>

              <div className="col-lg-6 text-center">
                <div className="pet-card py-5">
                  <i
                    className="bi bi-heart-pulse"
                    style={{
                      fontSize: "110px",
                      color: "var(--pet-primary)",
                    }}
                    aria-hidden="true"
                  ></i>

                  <h3 className="fw-bold mt-3">
                    Cada reencontro importa.
                  </h3>

                  <p className="text-secondary mb-0">
                    Tecnologia a serviço do cuidado animal.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section
          id="como-funciona"
          className="container py-5"
        >
          <div className="text-center mb-5">
            <h2 className="section-title">
              Como podemos ajudar?
            </h2>

            <p className="text-secondary">
              Uma comunidade conectada pelo cuidado com os animais.
            </p>
          </div>

          <div className="row g-4">
            {funcionalidades.map((item) => (
              <div
                className="col-12 col-md-6 col-lg-4"
                key={item.title}
              >
                <article className="pet-card">
                  <div className="pet-icon mb-4">
                    <i
                      className={`bi ${item.icon}`}
                      aria-hidden="true"
                    ></i>
                  </div>

                  <h4 className="fw-bold">
                    {item.title}
                  </h4>

                  <p className="text-secondary mb-0">
                    {item.description}
                  </p>
                </article>
              </div>
            ))}
          </div>
        </section>
      </main>

      <Footer />
    </>
  );
}
