"use client";

import type { Animal } from "@/types/animal";

interface AnimalCardProps {
  animal: Animal;
  onEditar: (animal: Animal) => void;
  onExcluir: (animal: Animal) => void;
}

const nomesAtributos: Record<string, string> = {
  raca: "Raça",
  sexo: "Sexo",
  idade: "Idade",
  cor: "Cor",
  porte: "Porte",
  pelagem: "Pelagem",
  coleira: "Coleira",
  observacoes: "Observações",
};

export default function AnimalCard({
  animal,
  onEditar,
  onExcluir,
}: AnimalCardProps) {
  return (
    <article className="animal-card">

      <div
        className="animal-card-photo"
        style={
          animal.fotoUrl
            ? {
                backgroundImage: `url(${JSON.stringify(animal.fotoUrl)})`,
              }
            : undefined
        }
      >
        {!animal.fotoUrl && (
          <i
            className="bi bi-heart"
            aria-hidden="true"
          />
        )}
      </div>

      <div className="p-4">
        <span className="animal-species">
          {animal.especie}
        </span>

        <h3 className="h4 fw-bold mt-3">
          {animal.nome}
        </h3>

        <div className="animal-attributes my-3">
          {Object.entries(animal.atributos || {}).map(
            ([chave, valor]) => (
              <div key={chave}>
                <small className="text-secondary">
                  {nomesAtributos[chave] || chave}
                </small>

                <p className="mb-2">
                  {typeof valor === "object"
                    ? JSON.stringify(valor)
                    : String(valor)}
                </p>
              </div>
            )
          )}
        </div>

        <div className="d-flex gap-2 flex-wrap">
          <button
            type="button"
            className="btn btn-outline-success flex-fill"
            onClick={() => onEditar(animal)}
          >
            <i className="bi bi-pencil me-2" />
            Editar
          </button>

          <button
            type="button"
            className="btn btn-outline-danger"
            onClick={() => onExcluir(animal)}
            aria-label={`Excluir ${animal.nome}`}
          >
            <i className="bi bi-trash" />
          </button>
        </div>
      </div>
    </article>
  );
}
