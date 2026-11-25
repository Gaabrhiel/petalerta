import Link from "next/link";
import Image from "next/image";

export default function Hero() {
  return (
    <section className="hero-section">
      <div className="container">
        <div className="row align-items-center g-5">

          <div className="col-lg-6">
            <div className="hero-tag">
              <i className="bi bi-heart-fill" aria-hidden="true"></i>
              Uma comunidade que cuida
            </div>

            <h1 className="hero-title mt-4">
              Todo pet merece
              <span className="hero-highlight">
                {" "}voltar para casa.
              </span>
            </h1>

            <p className="hero-description mt-4">
              Conectamos pessoas, compartilhamos alertas
              e ajudamos famílias a reencontrarem seus
              melhores amigos.
            </p>

            <div className="d-flex flex-column flex-sm-row gap-3 mt-4">
              <Link
                href="/alertas/novo"
                className="btn btn-pet"
              >
                <i className="bi bi-megaphone me-2" />
                Registrar um alerta
              </Link>

              <Link
                href="/mapa"
                className="btn btn-pet-outline"
              >
                <i className="bi bi-geo-alt me-2" />
                Buscar um animal
              </Link>
            </div>

            <div className="hero-features mt-4">
              <span>
                <i className="bi bi-geo-alt-fill"></i>
                Busca geolocalizada
              </span>

              <span>
                <i className="bi bi-people-fill"></i>
                Rede colaborativa
              </span>
            </div>
          </div>

          <div className="col-lg-6">
            <div className="hero-visual">

              <div className="hero-dog">
                <Image
                  src="/images/hero-dog.jpg"
                  alt="Cachorro golden retriever"
                  fill
                  sizes="(max-width: 991px) 80vw, 40vw"
                  priority
                  className="hero-photo"
                />
              </div>

              <div className="hero-cat">
                <Image
                  src="/images/hero-cat.jpg"
                  alt="Gato doméstico"
                  fill
                  sizes="(max-width: 991px) 35vw, 18vw"
                  className="hero-photo"
                />
              </div>

              <div className="hero-message">
                <div className="hero-message-icon">
                  <i className="bi bi-heart-fill"></i>
                </div>

                <div>
                  <strong>Cada reencontro importa.</strong>
                  <small>Juntos, fazemos a diferença.</small>
                </div>
              </div>

            </div>
          </div>

        </div>
      </div>
    </section>
  );
}
