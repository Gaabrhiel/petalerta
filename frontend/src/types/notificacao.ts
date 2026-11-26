export interface Notificacao {
  _id: string;
  tutorDestinatarioId: string;
  alertaEncontradoId: string;
  alertaPerdidoId: string;
  especie: string;
  faixaDistancia: string;
  status: "nao_lida" | "lida";
  criadaEm: string;
  lidaEm?: string;
}

export interface MetaNotificacoes {
  naoLidas: number;
}
