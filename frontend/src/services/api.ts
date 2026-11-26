import type {
  ApiResponse,
  ApiErrorResponse,
  HealthResponse,
  EstatisticasResponse,
} from "@/types/api";

import {
  recuperarToken,
  expirarSessao,
} from "./session";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:3000/api";

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public codigo?: string
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export async function apiRequest<T, M = unknown>(
  endpoint: string,
  options: RequestInit = {}
): Promise<ApiResponse<T, M>> {
  const headers = new Headers(options.headers);

  if (options.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const rotaPublica =
    endpoint === "/login" ||
    endpoint === "/health" ||
    endpoint === "/estatisticas" ||
    endpoint === "/diagnostico" ||
    (
      endpoint === "/tutores" &&
      options.method === "POST"
    );

  const token = rotaPublica ? null : recuperarToken();

  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  let response: Response;

  try {
    response = await fetch(`${API_URL}${endpoint}`, {
      ...options,
      headers,
      cache: "no-store",
    });
  } catch {
    throw new ApiError(
      "Não foi possível conectar ao servidor.",
      0,
      "ERRO_CONEXAO"
    );
  }

  if (response.status === 204) {
    return { dados: undefined as T };
  }

  if (!response.ok) {
    const error: Partial<ApiErrorResponse> =
      await response.json().catch(() => ({}));

    if (response.status === 401 && !rotaPublica) {
      expirarSessao();
    }

    throw new ApiError(
      error.erro || "Erro ao realizar a operação.",
      response.status,
      error.codigo
    );
  }

  return response.json();
}

export async function verificarConexao() {
  return apiRequest<HealthResponse>("/diagnostico");
}

export async function buscarEstatisticas() {
  return apiRequest<EstatisticasResponse>(
    "/estatisticas"
  );
}
