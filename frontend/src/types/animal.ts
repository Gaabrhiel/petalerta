export interface Animal {
  _id: string;
  tutorId: string;
  nome: string;
  especie: string;
  atributos: Record<string, unknown>;
  fotoUrl: string;
  criadoEm: string;
  atualizadoEm?: string;
  excluidoEm?: string;
}

export interface CadastroAnimal {
  tutorId: string;
  nome: string;
  especie: string;
  atributos?: Record<string, unknown>;
  fotoUrl?: string;
}

export type AtualizacaoAnimal = Partial<
  Omit<CadastroAnimal, "tutorId">
>;
