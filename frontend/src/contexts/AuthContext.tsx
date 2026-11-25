"use client";

import {
  createContext,
  useContext,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";

import type { Tutor } from "@/types/tutor";
import { tutorService } from "@/services/tutorService";

interface AuthContextData {
  tutor: Tutor | null;
  autenticado: boolean;
  login: (email: string) => Promise<void>;
  logout: () => void;
}

const SESSION_KEY = "petalerta_tutor";

const AuthContext = createContext<AuthContextData | undefined>(
  undefined
);

const subscribe = () => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

function recuperarSessao(): Tutor | null {
  try {
    const sessao = sessionStorage.getItem(SESSION_KEY);

    if (!sessao) return null;

    const tutor = JSON.parse(sessao);

    if (
      typeof tutor?._id !== "string" ||
      typeof tutor?.nome !== "string" ||
      typeof tutor?.email !== "string"
    ) {
      return null;
    }

    return tutor;
  } catch {
    return null;
  }
}

function AuthSession({
  children,
}: {
  children: ReactNode;
}) {
  const [tutor, setTutor] = useState<Tutor | null>(
    recuperarSessao
  );

  async function login(email: string) {
    const resposta = await tutorService.login(
      email.trim().toLowerCase()
    );

    const tutorAutenticado = resposta.dados.tutor;

    sessionStorage.setItem(
      SESSION_KEY,
      JSON.stringify(tutorAutenticado)
    );

    setTutor(tutorAutenticado);
  }

  function logout() {
    sessionStorage.removeItem(SESSION_KEY);
    setTutor(null);
  }

  return (
    <AuthContext.Provider
      value={{
        tutor,
        autenticado: !!tutor,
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
