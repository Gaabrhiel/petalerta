"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { useRouter } from "next/navigation";
import Link from "next/link";

import AuthLayout from "@/components/auth/AuthLayout";
import { useAuth } from "@/contexts/AuthContext";

interface LoginForm {
  email: string;
  senha: string;
}

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuth();

  const [erro, setErro] = useState("");
  const [mostrarSenha, setMostrarSenha] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginForm>();

  async function onSubmit(dados: LoginForm) {
    setErro("");

    try {
      await login(dados.email, dados.senha);
      router.replace("/painel");
    } catch (error) {
      setErro(
        error instanceof Error
          ? error.message
          : "Não foi possível entrar."
      );
    }
  }

  return (
    <AuthLayout
      titulo="Bem-vindo de volta!"
      descricao="Acesse sua conta e ajude animais a voltarem para casa."
    >
      {erro && (
        <div className="alert alert-danger" role="alert">
          {erro}
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} noValidate>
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
            htmlFor="senha"
            className="form-label fw-semibold"
          >
            Senha
          </label>

          <div className="input-group">
            <input
              id="senha"
              type={mostrarSenha ? "text" : "password"}
              autoComplete="current-password"
              placeholder="Digite sua senha"
              className={`form-control pet-input ${
                errors.senha ? "is-invalid" : ""
              }`}
              {...register("senha", {
                required: "Informe sua senha.",
              })}
            />

            <button
              type="button"
              className="btn btn-outline-secondary"
              aria-label={
                mostrarSenha
                  ? "Ocultar senha"
                  : "Mostrar senha"
              }
              aria-pressed={mostrarSenha}
              onClick={() => setMostrarSenha(!mostrarSenha)}
            >
              <i
                className={`bi ${
                  mostrarSenha ? "bi-eye-slash" : "bi-eye"
                }`}
              ></i>
            </button>
          </div>

          {errors.senha && (
            <div className="text-danger small mt-1">
              {errors.senha.message}
            </div>
          )}
        </div>

        <button
          type="submit"
          className="btn btn-pet w-100"
          disabled={isSubmitting}
        >
          <i className="bi bi-box-arrow-in-right me-2"></i>
          {isSubmitting ? "Entrando..." : "Entrar"}
        </button>
      </form>

      <p className="text-center mt-4">
        Ainda não tem conta?{" "}
        <Link href="/cadastro" className="auth-link">
          Cadastre-se
        </Link>
      </p>

      <div className="auth-demo-note">
        <i className="bi bi-shield-check me-2"></i>
        Acesso protegido por senha.
      </div>
    </AuthLayout>
  );
}
