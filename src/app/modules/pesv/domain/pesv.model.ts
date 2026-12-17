export type EstadoVencimiento = 'vigente' | 'por_vencer' | 'vencido' | 'sin_fecha';
export type EstadoActa = 'borrador' | 'cerrada';

export interface Vehiculo {
  id: string;
  empresa_id: string;
  sede_id: string;
  placa: string;
  tipo: string;
  propiedad: string;
  soat_vence: string | null;
  tecnomecanica_vence: string | null;
  activo: boolean;
}

export interface Conductor {
  id: string;
  empresa_id: string;
  sede_id: string;
  trabajador_id: string;
  licencia_categoria: string;
  licencia_vence: string | null;
  activo: boolean;
}

export interface Acta {
  id: string;
  empresa_id: string;
  sede_id: string;
  tipo: string;
  fecha: string;
  contenido: Record<string, unknown>;
  schema_version: number;
  estado: EstadoActa;
}

export interface ActaAsistente {
  id: string;
  acta_id: string;
  empresa_id: string;
  sede_id: string;
  trabajador_id: string | null;
  nombre: string;
  cargo: string | null;
}

export interface SedeLite { id: string; nombre: string }
export interface TrabajadorLite { id: string; nombre: string; documento: string; sede_id: string }

/** Campos editables (empresa_id lo pone el facade, nunca el formulario). */
export type VehiculoInput = Omit<Vehiculo, 'id' | 'empresa_id'>;
export type ConductorInput = Omit<Conductor, 'id' | 'empresa_id'>;
export type ActaInput = Pick<Acta, 'sede_id' | 'tipo' | 'fecha'> & { contenido: Record<string, unknown> };
export type AsistenteInput = Pick<ActaAsistente, 'nombre' | 'cargo' | 'trabajador_id'>;
