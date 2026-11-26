"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import Link from "next/link";

import AuthLayout from "@/components/auth/AuthLayout";
import { tutorService } from "@/services/tutorService";
import type { CadastroTutor } from "@/types/tutor";

interface CadastroForm extends CadastroTutor {
  confirmarSenha: string;
}

export default function CadastroPage() {
  const [erro, setErro] = useState("");
  const [sucesso, setSucesso] = useState(false);

  const {
    register,
    handleSubmit,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<CadastroForm>();

  async function onSubmit(dados: CadastroForm) {
    setErro("");

    try {
      await tutorService.cadastrar({
        nome: dados.nome.trim(),
        email: dados.email.trim().toLowerCase(),
        telefone: dados.telefone?.trim(),
        senha: dados.senha,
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

            <div className="mb-3">
              <label
                htmlFor="senha"
                className="form-label fw-semibold"
              >
                Senha
              </label>

              <input
                id="senha"
                type="password"
                autoComplete="new-password"
                placeholder="Mínimo de 8 caracteres"
                className={`form-control pet-input ${
                  errors.senha ? "is-invalid" : ""
                }`}
                {...register("senha", {
                  required: "Informe uma senha.",
                  minLength: {
                    value: 8,
                    message: "Use pelo menos 8 caracteres.",
                  },
                  validate: (valor) =>
                    new TextEncoder().encode(valor).length <= 72 ||
                    "A senha deve ter no máximo 72 bytes.",
                })}
              />

              {errors.senha && (
                <div className="invalid-feedback">
                  {errors.senha.message}
                </div>
              )}
            </div>

            <div className="mb-4">
              <label
                htmlFor="confirmarSenha"
                className="form-label fw-semibold"
              >
                Confirmar senha
              </label>

              <input
                id="confirmarSenha"
                type="password"
                autoComplete="new-password"
                placeholder="Digite a senha novamente"
                className={`form-control pet-input ${
                  errors.confirmarSenha ? "is-invalid" : ""
                }`}
                {...register("confirmarSenha", {
                  required: "Confirme sua senha.",
                  validate: (valor) =>
                    valor === getValues("senha") ||
                    "As senhas não coincidem.",
                })}
              />

              {errors.confirmarSenha && (
                <div className="invalid-feedback">
                  {errors.confirmarSenha.message}
                </div>
              )}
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
