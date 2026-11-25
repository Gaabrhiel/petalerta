"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import Link from "next/link";

import AuthLayout from "@/components/auth/AuthLayout";
import { tutorService } from "@/services/tutorService";
import type { CadastroTutor } from "@/types/tutor";

export default function CadastroPage() {
  const [erro, setErro] = useState("");
  const [sucesso, setSucesso] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<CadastroTutor>();

  async function onSubmit(dados: CadastroTutor) {
    setErro("");

    try {
      await tutorService.cadastrar({
        nome: dados.nome.trim(),
        email: dados.email.trim().toLowerCase(),
        telefone: dados.telefone?.trim(),
      });

      setSucesso(true);
    } catch (error) {
      setErro(
        error instanceof Error
          ? error.message
          : "Não foi possível realizar o cadastro."
      );
    }
  }

  return (
    <AuthLayout
      titulo="Faça parte dessa comunidade!"
      descricao="Crie sua conta e ajude a transformar histórias."
    >
      {sucesso ? (
        <>
          <div className="alert alert-success" role="status">
            <i className="bi bi-check-circle me-2"></i>
            Cadastro realizado com sucesso!
          </div>

          <Link
            href="/login"
            className="btn btn-pet w-100"
          >
            Acessar minha conta
          </Link>
        </>
      ) : (
        <>
          {erro && (
            <div className="alert alert-danger" role="alert">
              {erro}
            </div>
          )}

          <form
            onSubmit={handleSubmit(onSubmit)}
            noValidate
          >

            <div className="mb-3">
              <label
                htmlFor="nome"
                className="form-label fw-semibold"
              >
                Nome completo
              </label>

              <input
                id="nome"
                type="text"
                autoComplete="name"
                placeholder="Seu nome"
                className={`form-control pet-input ${
                  errors.nome ? "is-invalid" : ""
                }`}
                {...register("nome", {
                  required: "Informe seu nome.",
                  validate: (valor) =>
                    valor.trim().length >= 3 ||
                    "Informe pelo menos 3 caracteres.",
                })}
              />

              {errors.nome && (
                <div className="invalid-feedback">
                  {errors.nome.message}
                </div>
              )}
            </div>

            <div className="mb-3">
              <label
                htmlFor="email"
                className="form-label fw-semibold"
              >
                E-mail
              </label>

              <input
                id="email"
                type="email"
                autoComplete="email"
                placeholder="seuemail@exemplo.com"
                className={`form-control pet-input ${
                  errors.email ? "is-invalid" : ""
                }`}
                {...register("email", {
                  required: "Informe seu e-mail.",
                  pattern: {
                    value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                    message: "Informe um e-mail válido.",
                  },
                })}
              />

              {errors.email && (
                <div className="invalid-feedback">
                  {errors.email.message}
                </div>
              )}
            </div>

            <div className="mb-4">
              <label
                htmlFor="telefone"
                className="form-label fw-semibold"
              >
                Telefone (opcional)
              </label>

              <input
                id="telefone"
                type="tel"
                autoComplete="tel"
                placeholder="(92) 99999-9999"
                className="form-control pet-input"
                {...register("telefone")}
              />
            </div>

            <button
              type="submit"
              className="btn btn-pet w-100"
              disabled={isSubmitting}
            >
              <i className="bi bi-person-plus me-2"></i>

              {isSubmitting
                ? "Cadastrando..."
                : "Criar minha conta"}
            </button>

          </form>

          <p className="text-center mt-4">
            Já tem uma conta?{" "}
            <Link
              href="/login"
              className="auth-link"
            >
              Entrar
            </Link>
          </p>
        </>
      )}
    </AuthLayout>
  );
}
