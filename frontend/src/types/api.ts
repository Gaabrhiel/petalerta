export interface ApiResponse<T, M = unknown> {
  dados: T;
  meta?: M;
}

export interface ApiErrorResponse {
  erro: string;
  codigo: string;
}

export interface HealthResponse {
  status: string;
  banco: string;
  colecoes: {
    tutores: number;
    animais: number;
    alertas: number;
    notificacoes: number;
  };
}

export interface EstatisticasResponse {
  tutores: number;
  animais: number;
  alertas: number;
  resolvidos: number;
}
