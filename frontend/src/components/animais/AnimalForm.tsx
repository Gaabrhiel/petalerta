"use client";

import { useForm } from "react-hook-form";
import type {
  Animal,
  CadastroAnimal,
} from "@/types/animal";

interface CamposAnimal {
  nome: string;
  especie: string;
  raca: string;
  sexo: string;
  idade: string;
  cor: string;
  porte: string;
  observacoes: string;
  fotoUrl: string;
}

interface AnimalFormProps {
  tutorId: string;
  animal?: Animal;
  onSalvar: (dados: CadastroAnimal) => Promise<void>;
  onCancelar: () => void;
}

export default function AnimalForm({
  tutorId,
  animal,
  onSalvar,
  onCancelar,
}: AnimalFormProps) {
  const atributos = animal?.atributos || {};

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<CamposAnimal>({
    defaultValues: {
      nome: animal?.nome || "",
      especie: animal?.especie || "",
      raca: String(atributos.raca ?? ""),
      sexo: String(atributos.sexo ?? ""),
      idade: String(atributos.idade ?? ""),
      cor: String(atributos.cor ?? ""),
      porte: String(atributos.porte ?? ""),
      observacoes: String(atributos.observacoes ?? ""),
      fotoUrl: animal?.fotoUrl || "",
    },
  });

  async function enviar(campos: CamposAnimal) {
    const novosAtributos = { ...atributos };

    const camposExtras = {
      raca: campos.raca,
      sexo: campos.sexo,
      idade: campos.idade,
      cor: campos.cor,
      porte: campos.porte,
      observacoes: campos.observacoes,
    };

    Object.entries(camposExtras).forEach(
      ([chave, valor]) => {
        if (valor.trim()) {
          novosAtributos[chave] = valor.trim();
        } else {
          delete novosAtributos[chave];
        }
      }
    );

    try {
      await onSalvar({
        tutorId,
        nome: campos.nome.trim(),
        especie: campos.especie.trim(),
        atributos: novosAtributos,
        fotoUrl: campos.fotoUrl.trim(),
      });
    } catch (erro) {
      setError("root", {
        message:
          erro instanceof Error
            ? erro.message
            : "Não foi possível salvar o animal.",
      });
    }
  }

  return (
    <section className="animal-form-panel">
      <h2 className="h4 fw-bold mb-2">
        {animal ? "Editar animal" : "Cadastrar novo pet"}
      </h2>

      <p className="text-secondary mb-4">
        Preencha as informações do seu melhor amigo.
      </p>

      {errors.root && (
        <div className="alert alert-danger" role="alert">
          {errors.root.message}
        </div>
      )}

      <form onSubmit={handleSubmit(enviar)}>
        <div className="row g-3">

          <div className="col-md-6">
            <label htmlFor="nome" className="form-label">
              Nome do animal *
            </label>

            <input
              id="nome"
              className="form-control"
              placeholder="Ex.: Luna"
              {...register("nome", {
                required: "Informe o nome.",
                validate: (v) =>
                  !!v.trim() || "Informe o nome.",
              })}
            />

            {errors.nome && (
              <small className="text-danger">
                {errors.nome.message}
              </small>
            )}
          </div>

          <div className="col-md-6">
            <label htmlFor="especie" className="form-label">
              Espécie *
            </label>

            <select
              id="especie"
              className="form-select"
              {...register("especie", {
                required: "Selecione a espécie.",
              })}
            >
              <option value="">Selecione</option>
              <option value="cachorro">Cachorro</option>
              <option value="gato">Gato</option>
              <option value="ave">Ave</option>
              <option value="coelho">Coelho</option>
              <option value="outro">Outro</option>

              {animal &&
                ![
                  "cachorro",
                  "gato",
                  "ave",
                  "coelho",
                  "outro",
                ].includes(animal.especie) && (
                  <option value={animal.especie}>
                    {animal.especie}
                  </option>
                )}
            </select>

            {errors.especie && (
              <small className="text-danger">
                {errors.especie.message}
              </small>
            )}
          </div>

          <div className="col-md-6">
            <label htmlFor="raca" className="form-label">
              Raça
            </label>
            <input
              id="raca"
              className="form-control"
              placeholder="Ex.: Sem raça definida"
              {...register("raca")}
            />
          </div>

          <div className="col-md-6">
            <label htmlFor="sexo" className="form-label">
              Sexo
            </label>
            <select
              id="sexo"
              className="form-select"
              {...register("sexo")}
            >
              <option value="">Não informado</option>
              <option value="macho">Macho</option>
              <option value="femea">Fêmea</option>
            </select>
          </div>

          <div className="col-md-6">
            <label htmlFor="idade" className="form-label">
              Idade
            </label>
            <input
              id="idade"
              className="form-control"
              placeholder="Ex.: 2 anos"
              {...register("idade")}
            />
          </div>

          <div className="col-md-6">
            <label htmlFor="cor" className="form-label">
              Cor
            </label>
            <input
              id="cor"
              className="form-control"
              placeholder="Ex.: Caramelo"
              {...register("cor")}
            />
          </div>

          <div className="col-md-6">
            <label htmlFor="porte" className="form-label">
              Porte
            </label>
            <select
              id="porte"
              className="form-select"
              {...register("porte")}
            >
              <option value="">Não informado</option>
              <option value="pequeno">Pequeno</option>
              <option value="medio">Médio</option>
              <option value="grande">Grande</option>
            </select>
          </div>

          <div className="col-md-6">
            <label htmlFor="fotoUrl" className="form-label">
              Link da foto
            </label>
            <input
              id="fotoUrl"
              type="url"
              className="form-control"
              placeholder="https://..."
              {...register("fotoUrl", {
                validate: (v) =>
                  !v ||
                  /^https?:\/\//i.test(v) ||
                  "Informe um endereço HTTP ou HTTPS.",
              })}
            />
            {errors.fotoUrl && (
              <small className="text-danger">
                {errors.fotoUrl.message}
              </small>
            )}
          </div>

          <div className="col-12">
            <label
              htmlFor="observacoes"
              className="form-label"
            >
              Características adicionais
            </label>

            <textarea
              id="observacoes"
              rows={3}
              className="form-control"
              placeholder="Manchas, coleira, comportamento..."
              {...register("observacoes")}
            />
          </div>

          <div className="col-12">
            <small className="text-secondary">
              * Campos obrigatórios
            </small>
          </div>

          <div className="col-12 d-flex gap-2 flex-wrap">
            <button
              type="submit"
              className="btn btn-pet-primary"
              disabled={isSubmitting}
            >
              <i className="bi bi-check-lg me-2" />
              {isSubmitting
                ? "Salvando..."
                : "Salvar animal"}
            </button>

            <button
              type="button"
              className="btn btn-outline-secondary"
              disabled={isSubmitting}
              onClick={onCancelar}
            >
              Cancelar
            </button>
          </div>
        </div>
      </form>
    </section>
  );
}
