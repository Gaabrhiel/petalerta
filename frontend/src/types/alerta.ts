export type TipoAlerta = "perdido" | "encontrado";

export type StatusAlerta =
  | "ativo"
  | "em_atendimento"
  | "resolvido"
  | "cancelado";

export interface GeoPoint {
  type: "Point";
  coordinates: [number, number];
}

export interface EventoTimeline {
  tipo: string;
  autorId: string | null;
  texto: string;
  criadoEm: string;
  fotoUrl?: string;
  de?: StatusAlerta;
  para?: StatusAlerta;
}

export interface Alerta {
  _id: string;
  tipo: TipoAlerta;
  tutorId: string;
  animalId: string | null;
  especie: string | null;
  descricao: string;
  localizacao: GeoPoint;
  localizacaoAproximada: GeoPoint;
  status: StatusAlerta;
  fotos: string[];
  timeline: EventoTimeline[];
  criadoEm: string;
  atualizadoEm: string;
  resolvidoEm?: string;
  resolvidoPor?: string | null;
  regiao?: string;
}

export interface CadastroAlerta {
  tipo: TipoAlerta;
  tutorId: string;
  animalId?: string;
  especie?: string;
  descricao?: string;
  localizacao: GeoPoint;
  localizacaoAproximada?: GeoPoint;
  fotos?: string[];
}

export interface ResultadoBusca {
  _id: string;
  tipo: TipoAlerta;
  especie: string | null;
  descricao: string;
  status: StatusAlerta;
  distanciaMetros: number;
  localizacaoAproximada: GeoPoint;
  criadoEm: string;
}

export interface FiltrosBusca {
  lat: number;
  lng: number;
  raio?: number;
  limite?: number;
  tipo?: TipoAlerta;
  especie?: string;
}

export interface MetaBusca {
  raioMetros: number;
  total: number;
  tempoMs: number;
}


export type DetalhesAlerta = Omit<
  Alerta,
  "tutorId" | "animalId" | "localizacao" | "timeline"
> & Partial<
  Pick<
    Alerta,
    "tutorId" | "animalId" | "localizacao" | "timeline"
  >
>;
