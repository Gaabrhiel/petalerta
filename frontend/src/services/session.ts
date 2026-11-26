import type { SessaoTutor } from "@/types/tutor";

const SESSION_KEY = "petalerta_sessao";

export const SESSION_EXPIRED_EVENT = "petalerta:sessao-expirada";

export function limparSessao() {
  if (typeof window === "undefined") return;

  sessionStorage.removeItem(SESSION_KEY);
  sessionStorage.removeItem("petalerta_tutor");
}

export function recuperarSessao(): SessaoTutor | null {
  if (typeof window === "undefined") return null;

  try {
    const registro = sessionStorage.getItem(SESSION_KEY);

    if (!registro) return null;

    const sessao = JSON.parse(registro) as SessaoTutor;

    if (
      typeof sessao.token !== "string" ||
      typeof sessao.tutor?._id !== "string" ||
      typeof sessao.tutor?.nome !== "string" ||
      typeof sessao.tutor?.email !== "string" ||
      !Number.isFinite(sessao.expiraEm) ||
      sessao.expiraEm <= Date.now()
    ) {
      return null;
    }

    return sessao;
  } catch {
    return null;
  }
}

export function salvarSessao(sessao: SessaoTutor) {
  limparSessao();

  sessionStorage.setItem(
    SESSION_KEY,
    JSON.stringify(sessao)
  );
}

export function recuperarToken(): string | null {
  return recuperarSessao()?.token || null;
}

export function expirarSessao() {
  limparSessao();

  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new Event(SESSION_EXPIRED_EVENT)
    );
  }
}
