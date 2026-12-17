import { Injectable, inject } from '@angular/core';
import { SupabaseClientService } from '../../../core/services/supabase-client.service';
import {
  Acta, ActaAsistente, ActaInput, AsistenteInput, Conductor, ConductorInput,
  SedeLite, TrabajadorLite, Vehiculo, VehiculoInput,
} from '../domain/pesv.model';

const LIMITE = 200;
const COLS_VEHICULO = 'id, empresa_id, sede_id, placa, tipo, propiedad, soat_vence, tecnomecanica_vence, activo';
const COLS_CONDUCTOR = 'id, empresa_id, sede_id, trabajador_id, licencia_categoria, licencia_vence, activo';
const COLS_ACTA = 'id, empresa_id, sede_id, tipo, fecha, contenido, schema_version, estado';
const COLS_ASISTENTE = 'id, acta_id, empresa_id, sede_id, trabajador_id, nombre, cargo';

/** Acceso a datos del esquema `pesv` (RLS por empresa en BD). Solo I/O, sin reglas. */
@Injectable({ providedIn: 'root' })
export class PesvRepository {
  private sb = inject(SupabaseClientService);

  private get pesv() { return this.sb.client.schema('pesv'); }

  private ok<T>(r: { data: T | null; error: { message: string } | null }): T {
    if (r.error) throw new Error(r.error.message);
    return r.data as T;
  }

  async listarVehiculos(empresaId: string, desde = 0): Promise<Vehiculo[]> {
    return this.ok(await this.pesv.from('vehiculo').select(COLS_VEHICULO)
      .eq('empresa_id', empresaId).order('placa').range(desde, desde + LIMITE - 1)) ?? [];
  }

  async guardarVehiculo(empresaId: string, v: VehiculoInput, id?: string): Promise<void> {
    const q = id
      ? this.pesv.from('vehiculo').update(v).eq('id', id).eq('empresa_id', empresaId)
      : this.pesv.from('vehiculo').insert({ ...v, empresa_id: empresaId });
    this.ok(await q);
  }

  async listarConductores(empresaId: string, desde = 0): Promise<Conductor[]> {
    return this.ok(await this.pesv.from('conductor').select(COLS_CONDUCTOR)
      .eq('empresa_id', empresaId).order('created_at', { ascending: false })
      .range(desde, desde + LIMITE - 1)) ?? [];
  }

  async guardarConductor(empresaId: string, c: ConductorInput, id?: string): Promise<void> {
    const q = id
      ? this.pesv.from('conductor').update(c).eq('id', id).eq('empresa_id', empresaId)
      : this.pesv.from('conductor').insert({ ...c, empresa_id: empresaId });
    this.ok(await q);
  }

  async listarActas(empresaId: string, desde = 0): Promise<Acta[]> {
    return this.ok(await this.pesv.from('acta').select(COLS_ACTA)
      .eq('empresa_id', empresaId).order('fecha', { ascending: false })
      .range(desde, desde + LIMITE - 1)) ?? [];
  }

  async guardarActa(empresaId: string, a: ActaInput, id?: string): Promise<void> {
    const q = id
      ? this.pesv.from('acta').update(a).eq('id', id).eq('empresa_id', empresaId)
      : this.pesv.from('acta').insert({ ...a, empresa_id: empresaId });
    this.ok(await q);
  }

  /** La BD rechaza (trigger) cualquier cambio posterior: cerrada es definitiva. */
  async cerrarActa(empresaId: string, id: string): Promise<void> {
    const filas = this.ok(await this.pesv.from('acta').update({ estado: 'cerrada' })
      .eq('id', id).eq('empresa_id', empresaId).eq('estado', 'borrador').select('id'));
    if (!filas?.length) throw new Error('No se pudo cerrar el acta: ya está cerrada o no tiene acceso');
  }

  async listarAsistentes(empresaId: string, actaId: string): Promise<ActaAsistente[]> {
    return this.ok(await this.pesv.from('acta_asistente').select(COLS_ASISTENTE)
      .eq('acta_id', actaId).eq('empresa_id', empresaId).order('created_at').limit(LIMITE)) ?? [];
  }

  async agregarAsistente(acta: Acta, a: AsistenteInput): Promise<void> {
    this.ok(await this.pesv.from('acta_asistente')
      .insert({ ...a, acta_id: acta.id, empresa_id: acta.empresa_id, sede_id: acta.sede_id }));
  }

  async quitarAsistente(empresaId: string, id: string): Promise<void> {
    this.ok(await this.pesv.from('acta_asistente').delete().eq('id', id).eq('empresa_id', empresaId));
  }

  async listarSedes(empresaId: string): Promise<SedeLite[]> {
    return this.ok(await this.sb.client.from('sedes').select('id, nombre')
      .eq('empresa_id', empresaId).order('nombre').limit(LIMITE)) ?? [];
  }

  async listarTrabajadores(empresaId: string): Promise<TrabajadorLite[]> {
    return this.ok(await this.sb.client.from('trabajadores').select('id, nombre, documento, sede_id')
      .eq('empresa_id', empresaId).eq('activo', true).order('nombre').limit(500)) ?? [];
  }
}
