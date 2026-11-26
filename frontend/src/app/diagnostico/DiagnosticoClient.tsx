"use client";

import { useState } from "react";
import { verificarConexao } from "@/services/api";
import type { HealthResponse } from "@/types/api";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";

export default function DiagnosticoPage() {
  const [dados, setDados] =
    useState<HealthResponse | null>(null);

  const [erro, setErro] = useState("");
  const [carregando, setCarregando] = useState(false);

  async function testar() {
    setCarregando(true);
    setErro("");
    setDados(null);

    try {
      const resposta = await verificarConexao();
      setDados(resposta.dados);
    } catch (error) {
      setErro(
        error instanceof Error
          ? error.message
          : "Erro desconhecido."
      );
    } finally {
      setCarregando(false);
    }
  }

  return (
    <>
      <Navbar />

      <main className="container py-5">
        <h1 className="fw-bold">
          Diagnóstico do sistema
        </h1>

        <p className="text-secondary">
          Teste de integração entre Next.js,
          Express e MongoDB.
        </p>

        <button
          className="btn btn-pet my-4"
          onClick={testar}
          disabled={carregando}
        >
          <i className="bi bi-database me-2"></i>

          {carregando
            ? "Verificando..."
            : "Testar conexão"}
        </button>

        {erro && (
          <div className="alert alert-danger">
            {erro}
          </div>
        )}

        {dados && (
          <>
            <div className="alert alert-success">
              <i className="bi bi-check-circle me-2"></i>
              Conexão estabelecida com sucesso!
              Banco: {dados.banco}
            </div>

            <div className="row g-4">
              {Object.entries(dados.colecoes).map(
                ([nome, quantidade]) => (
                  <div
                    key={nome}
                    className="col-6 col-lg-3"
                  >
                    <div className="pet-card">
                      <h2 className="h5 text-capitalize">
                        {nome}
                      </h2>

                      <span className="display-5 fw-bold">
                        {quantidade}
                      </span>
                    </div>
                  </div>
                )
              )}
            </div>
          </>
        )}
      </main>

      <Footer />
    </>
  );
}
