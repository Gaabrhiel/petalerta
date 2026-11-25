import { apiRequest } from "./api";

import type {
  Tutor,
  CadastroTutor,
  LoginResponse,
} from "@/types/tutor";

export const tutorService = {
  listar() {
    return apiRequest<Tutor[]>("/tutores");
  },

  cadastrar(dados: CadastroTutor) {
    return apiRequest<Tutor>("/tutores", {
      method: "POST",
      body: JSON.stringify(dados),
    });
  },

  login(email: string) {
    return apiRequest<LoginResponse>("/login", {
      method: "POST",
      body: JSON.stringify({ email }),
    });
  },
};
