import { Injectable, inject } from '@angular/core';
import { TenantService } from '../../../core/services/tenant.service';
import { PesvRepository } from '../infrastructure/pesv.repository';
import { actaEditable, esPlacaValida, normalizarPlaca } from '../domain/pesv.reglas';
import {
  Acta, ActaAsistente, ActaInput, AsistenteInput, Conductor, ConductorInput,
  SedeLite, TrabajadorLite, Vehiculo, VehiculoInput,
} from '../domain/pesv.model';

/** Casos de uso PESV: resuelve la empresa activa (TenantService), valida con el dominio y delega al repositorio. */
@Injectable({ providedIn: 'root' })
export class PesvFacade {
  private repo = inject(PesvRepository);
  private tenant = inject(TenantService);

  private async empresa(): Promise<string> {
    const id = await this.tenant.getEmpresaTenantId();
    if (!id) throw new Error('No hay una empresa activa para el usuario');
    return id;
  }

  async vehiculos(): Promise<Vehiculo[]> { return this.repo.listarVehiculos(await this.empresa()); }

  async guardarVehiculo(v: VehiculoInput, id?: string): Promise<void> {
    const placa = normalizarPlaca(v.placa);
    if (!esPlacaValida(placa)) throw new Error('Placa inválida (ej. ABC123, ABC12D)');
    await this.repo.guardarVehiculo(await this.empresa(), { ...v, placa }, id);
  }

  async conductores(): Promise<Conductor[]> { return this.repo.listarConductores(await this.empresa()); }

  async guardarConductor(c: ConductorInput, id?: string): Promise<void> {
    await this.repo.guardarConductor(await this.empresa(), c, id);
  }

  async actas(): Promise<Acta[]> { return this.repo.listarActas(await this.empresa()); }

  async guardarActa(a: ActaInput, existente?: Acta): Promise<void> {
    if (existente && !actaEditable(existente)) throw new Error('El acta está cerrada y no se puede editar');
    await this.repo.guardarActa(await this.empresa(), a, existente?.id);
  }

  async cerrarActa(acta: Acta): Promise<void> {
    if (!actaEditable(acta)) throw new Error('El acta ya está cerrada');
    await this.repo.cerrarActa(await this.empresa(), acta.id);
  }

  async asistentes(actaId: string): Promise<ActaAsistente[]> {
    return this.repo.listarAsistentes(await this.empresa(), actaId);
  }

  async agregarAsistente(acta: Acta, a: AsistenteInput): Promise<void> {
    if (!actaEditable(acta)) throw new Error('El acta está cerrada y no se puede editar');
    await this.repo.agregarAsistente(acta, a);
  }

  async quitarAsistente(acta: Acta, id: string): Promise<void> {
    if (!actaEditable(acta)) throw new Error('El acta está cerrada y no se puede editar');
    await this.repo.quitarAsistente(await this.empresa(), id);
  }

  async sedes(): Promise<SedeLite[]> { return this.repo.listarSedes(await this.empresa()); }
  async trabajadores(): Promise<TrabajadorLite[]> { return this.repo.listarTrabajadores(await this.empresa()); }
}
