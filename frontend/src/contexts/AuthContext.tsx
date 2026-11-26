"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";

import type {
  Tutor,
  SessaoTutor,
} from "@/types/tutor";

import { tutorService } from "@/services/tutorService";

import {
  recuperarSessao,
  salvarSessao,
  limparSessao,
  expirarSessao,
  SESSION_EXPIRED_EVENT,
} from "@/services/session";

interface AuthContextData {
  tutor: Tutor | null;
  autenticado: boolean;
  login: (
    email: string,
    senha: string
  ) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextData | undefined>(
  undefined
);

const subscribe = () => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

function AuthSession({
  children,
}: {
  children: ReactNode;
}) {
  const [sessao, setSessao] =
    useState<SessaoTutor | null>(recuperarSessao);

  useEffect(() => {
    function encerrarSessao() {
      setSessao(null);
    }

    window.addEventListener(
      SESSION_EXPIRED_EVENT,
      encerrarSessao
    );

    return () => {
      window.removeEventListener(
        SESSION_EXPIRED_EVENT,
        encerrarSessao
      );
    };
  }, []);

  useEffect(() => {
    if (!sessao) return;

    const tempoRestante = Math.max(
      0,
      sessao.expiraEm - Date.now()
    );

    const timer = window.setTimeout(
      expirarSessao,
      tempoRestante
    );

    return () => window.clearTimeout(timer);
  }, [sessao]);

  async function login(email: string, senha: string) {
    const resposta = await tutorService.login(
      email.trim().toLowerCase(),
      senha
    );

    const novaSessao: SessaoTutor = {
      tutor: resposta.dados.tutor,
      token: resposta.dados.token,
      expiraEm:
        Date.now() + resposta.dados.expiraEm * 1000,
    };

    salvarSessao(novaSessao);
    setSessao(novaSessao);
  }

  function logout() {
    limparSessao();
    setSessao(null);
  }

  return (
    <AuthContext.Provider
      value={{
        tutor: sessao?.tutor || null,
        autenticado: !!sessao,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function AuthProvider({
  children,
}: {
  children: ReactNode;
}) {
  const carregado = useSyncExternalStore(
    subscribe,
    getClientSnapshot,
    getServerSnapshot
  );

  if (!carregado) {
    return (
      <main className="container py-5 text-center">
        <div
          className="spinner-border text-success"
          role="status"
        >
          <span className="visually-hidden">
            Carregando...
          </span>
        </div>

        <p className="text-secondary mt-3">
          Carregando PetAlerta...
        </p>
      </main>
    );
  }

  return <AuthSession>{children}</AuthSession>;
}

export function useAuth() {
  const contexto = useContext(AuthContext);

  if (!contexto) {
    throw new Error(
      "useAuth deve ser utilizado dentro de AuthProvider."
    );
  }

  return contexto;
}
