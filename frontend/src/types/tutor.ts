export interface Tutor {
  _id: string;
  nome: string;
  email: string;
  telefone?: string;
  criadoEm?: string;
}

export interface CadastroTutor {
  nome: string;
  email: string;
  telefone?: string;
}

export interface LoginResponse {
  tutor: Tutor;
}
