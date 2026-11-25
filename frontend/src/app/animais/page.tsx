"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import AnimalCard from "@/components/animais/AnimalCard";
import AnimalForm from "@/components/animais/AnimalForm";

import { useAuth } from "@/contexts/AuthContext";
import { animalService } from "@/services/animalService";

import type {
  Animal,
  CadastroAnimal,
} from "@/types/animal";

export default function AnimaisPage() {
  const router = useRouter();
  const { tutor } = useAuth();

  const [animais, setAnimais] = useState<Animal[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [sucesso, setSucesso] = useState("");
  const [mostrarForm, setMostrarForm] = useState(false);
  const [editando, setEditando] = useState<Animal>();
  const [excluindo, setExcluindo] = useState(false);

  useEffect(() => {
    if (!tutor) {
      router.replace("/login");
      return;
    }

    let ativo = true;

    animalService.listar(tutor._id)
      .then((resposta) => {
        if (ativo) setAnimais(resposta.dados);
      })
      .catch((erro) => {
        if (ativo) setErro(erro.message);
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });

    return () => {
      ativo = false;
    };
  }, [tutor, router]);

  function abrirCadastro() {
    setEditando(undefined);
    setMostrarForm(true);
    setSucesso("");
    setErro("");
  }

  function abrirEdicao(animal: Animal) {
    setEditando(animal);
    setMostrarForm(true);
    setSucesso("");
    setErro("");

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  }

  function fecharFormulario() {
    setMostrarForm(false);
    setEditando(undefined);
  }

  async function salvarAnimal(dados: CadastroAnimal) {
    if (editando) {
      const resposta = await animalService.atualizar(
        editando._id,
        {
          nome: dados.nome,
          especie: dados.especie,
          atributos: dados.atributos,
          fotoUrl: dados.fotoUrl,
        }
      );

      setAnimais((lista) =>
        lista.map((animal) =>
          animal._id === editando._id
            ? resposta.dados
            : animal
        )
      );

      setSucesso("Animal atualizado com sucesso!");
    } else {
      const resposta =
        await animalService.cadastrar(dados);

      setAnimais((lista) => [
        resposta.dados,
        ...lista,
      ]);

      setSucesso("Animal cadastrado com sucesso!");
    }

    fecharFormulario();
  }

  async function excluirAnimal(animal: Animal) {
    if (excluindo) return;

    const confirmado = window.confirm(
      `Deseja realmente excluir ${animal.nome}?`
    );

    if (!confirmado) return;

    setErro("");
    setSucesso("");
    setExcluindo(true);

    try {
      await animalService.excluir(animal._id);

      setAnimais((lista) =>
        lista.filter((item) => item._id !== animal._id)
      );

      if (editando?._id === animal._id) {
        fecharFormulario();
      }

      setSucesso("Animal excluído com sucesso!");
    } catch (erro) {
      setErro(
        erro instanceof Error
          ? erro.message
          : "Não foi possível excluir o animal."
      );
    } finally {
      setExcluindo(false);
    }
  }

  if (!tutor) {
    return (
      <main className="container py-5">
        Redirecionando...
      </main>
    );
  }

  return (
    <>
      <Navbar />

      <main className="container py-5 animal-page">

        <Link
          href="/painel"
          className="text-decoration-none text-secondary"
        >
          <i className="bi bi-arrow-left me-2" />
          Voltar ao painel
        </Link>

        <div className="d-flex justify-content-between
          align-items-md-center flex-column
          flex-md-row gap-3 my-4">

          <div>
            <h1 className="fw-bold">Meus animais</h1>
            <p className="text-secondary mb-0">
              Gerencie seus melhores amigos em um só lugar.
            </p>
          </div>

          {!mostrarForm && (
            <button
              className="btn btn-pet-primary"
              onClick={abrirCadastro}
            >
              <i className="bi bi-plus-circle me-2" />
              Cadastrar animal
            </button>
          )}
        </div>

        {erro && (
          <div className="alert alert-danger" role="alert">
            {erro}
          </div>
        )}

        {sucesso && (
          <div className="alert alert-success" role="status">
            <i className="bi bi-check-circle me-2" />
            {sucesso}
          </div>
        )}

        {mostrarForm && (
          <div className="mb-4">
            <AnimalForm
              key={editando?._id || "novo"}
              tutorId={tutor._id}
              animal={editando}
              onSalvar={salvarAnimal}
              onCancelar={fecharFormulario}
            />
          </div>
        )}

        <div className="animal-summary mb-4">
          <div className="pet-icon">
            <i className="bi bi-heart" />
          </div>

          <div>
            <strong className="fs-3">
              {carregando ? "..." : animais.length}
            </strong>

            <p className="text-secondary mb-0">
              Animais cadastrados
            </p>
          </div>
        </div>

        {carregando ? (
          <div className="text-center py-5">
            <div
              className="spinner-border text-success"
              role="status"
            >
              <span className="visually-hidden">
                Carregando...
              </span>
            </div>
            <p className="mt-3">Buscando seus animais...</p>
          </div>
        ) : animais.length === 0 && !erro ? (
          <section className="animal-empty">
            <div className="animal-empty-icon">
              <i className="bi bi-heart" />
            </div>

            <h2 className="h4 fw-bold mt-4">
              Você ainda não cadastrou nenhum pet
            </h2>

            <p className="text-secondary">
              Cadastre seu primeiro animal e mantenha
              suas informações sempre atualizadas.
            </p>

            {!mostrarForm && (
              <button
                className="btn btn-pet-primary mt-2"
                onClick={abrirCadastro}
              >
                <i className="bi bi-plus-circle me-2" />
                Cadastrar meu primeiro pet
              </button>
            )}
          </section>
        ) : (
          <div className="row g-4">
            {animais.map((animal) => (
              <div
                className="col-12 col-md-6 col-lg-4"
                key={animal._id}
              >
                <AnimalCard
                  animal={animal}
                  onEditar={abrirEdicao}
                  onExcluir={excluirAnimal}
                />
              </div>
            ))}
          </div>
        )}
      </main>

      <Footer />
    </>
  );
}
