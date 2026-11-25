import { apiRequest } from "./api";

import type {
  Animal,
  CadastroAnimal,
  AtualizacaoAnimal,
} from "@/types/animal";

export const animalService = {
  listar(tutorId: string) {
    const query = new URLSearchParams({ tutorId });

    return apiRequest<Animal[]>(`/animais?${query}`);
  },

  buscarPorId(id: string) {
    return apiRequest<Animal>(`/animais/${id}`);
  },

  cadastrar(dados: CadastroAnimal) {
    return apiRequest<Animal>("/animais", {
      method: "POST",
      body: JSON.stringify(dados),
    });
  },

  atualizar(id: string, dados: AtualizacaoAnimal) {
    return apiRequest<Animal>(`/animais/${id}`, {
      method: "PUT",
      body: JSON.stringify(dados),
    });
  },

  excluir(id: string) {
    return apiRequest<void>(`/animais/${id}`, {
      method: "DELETE",
    });
  },
};
