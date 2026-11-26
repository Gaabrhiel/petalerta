import { apiRequest } from "./api";

import type {
  Alerta,
  DetalhesAlerta,
  CadastroAlerta,
  FiltrosBusca,
  ResultadoBusca,
  MetaBusca,
  StatusAlerta,
  EventoTimeline,
} from "@/types/alerta";

interface MetaCadastroAlerta {
  notificacoes?: {
    perdidosEncontrados: number;
    notificacoesCriadas: number;
  };
}

export const alertaService = {
  cadastrar(dados: CadastroAlerta) {
    return apiRequest<Alerta, MetaCadastroAlerta>(
      "/alertas",
      {
        method: "POST",
        body: JSON.stringify(dados),
      }
    );
  },

  buscar(filtros: FiltrosBusca) {
    const query = new URLSearchParams({
      lat: String(filtros.lat),
      lng: String(filtros.lng),
      raio: String(filtros.raio ?? 5000),
      limite: String(filtros.limite ?? 50),
    });

    if (filtros.tipo) {
      query.set("tipo", filtros.tipo);
    }

    if (filtros.especie) {
      query.set("especie", filtros.especie);
    }

    return apiRequest<ResultadoBusca[], MetaBusca>(
      `/alertas/busca?${query}`
    );
  },

  historico(tutorId: string) {
    const query = new URLSearchParams({ tutorId });

    return apiRequest<Alerta[]>(
      `/alertas/historico?${query}`
    );
  },

  buscarPorId(id: string) {
    return apiRequest<DetalhesAlerta>(`/alertas/${id}`);
  },

  atualizarStatus(
    id: string,
    status: StatusAlerta,
    tutorId: string,
    observacao?: string
  ) {
    return apiRequest<Alerta>(
      `/alertas/${id}/status`,
      {
        method: "PATCH",
        body: JSON.stringify({
          status,
          tutorId,
          observacao,
        }),
      }
    );
  },

  adicionarEvento(
    id: string,
    dados: {
      tipo: "comentario" | "foto";
      tutorId: string;
      texto?: string;
      fotoUrl?: string;
    }
  ) {
    return apiRequest<EventoTimeline>(
      `/alertas/${id}/eventos`,
      {
        method: "POST",
        body: JSON.stringify(dados),
      }
    );
  },
};
