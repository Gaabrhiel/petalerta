import { apiRequest } from "./api";

import type {
  Notificacao,
  MetaNotificacoes,
} from "@/types/notificacao";

export const notificacaoService = {
  listar(tutorId: string) {
    const query = new URLSearchParams({ tutorId });

    return apiRequest<
      Notificacao[],
      MetaNotificacoes
    >(`/notificacoes?${query}`);
  },

  marcarComoLida(id: string) {
    return apiRequest<{
      _id: string;
      status: "lida";
    }>(`/notificacoes/${id}/lida`, {
      method: "PATCH",
    });
  },
};
