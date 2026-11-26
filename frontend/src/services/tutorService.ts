import { apiRequest } from "./api";

import type {
  Tutor,
  CadastroTutor,
  LoginResponse,
} from "@/types/tutor";

export const tutorService = {
  cadastrar(dados: CadastroTutor) {
    return apiRequest<Tutor>("/tutores", {
      method: "POST",
      body: JSON.stringify(dados),
    });
  },

  login(email: string, senha: string) {
    return apiRequest<LoginResponse>("/login", {
      method: "POST",
      body: JSON.stringify({ email, senha }),
    });
  },

  perfil() {
    return apiRequest<Tutor>("/tutores/me");
  },
};
