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
  senha: string;
}

export interface LoginResponse {
  tutor: Tutor;
  token: string;
  tipoToken: string;
  expiraEm: number;
}

export interface SessaoTutor {
  tutor: Tutor;
  token: string;
  expiraEm: number;
}
