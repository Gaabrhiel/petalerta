"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { useRouter } from "next/navigation";
import Link from "next/link";

import AuthLayout from "@/components/auth/AuthLayout";
import { useAuth } from "@/contexts/AuthContext";

interface LoginForm {
  email: string;
}

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuth();
  const [erro, setErro] = useState("");

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginForm>();

  async function onSubmit(dados: LoginForm) {
    setErro("");

    try {
      await login(dados.email);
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
        <div className="mb-4">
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
        <i className="bi bi-info-circle me-2"></i>
        Versão acadêmica de demonstração.
        Acesso simplificado por e-mail.
      </div>
    </AuthLayout>
  );
}
