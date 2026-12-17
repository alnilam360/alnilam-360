import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { PesvFacade } from '../../application/pesv.facade';
import { SedeLite, Vehiculo } from '../../domain/pesv.model';
import { EstadoVencimiento } from '../../domain/pesv.model';
import { estadoVencimiento, hoyIso } from '../../domain/pesv.reglas';

@Component({
  selector: 'app-pesv-vehiculos',
  standalone: false,
  templateUrl: './vehiculos.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VehiculosComponent implements OnInit {
  private facade = inject(PesvFacade);
  readonly hoy = hoyIso();
  readonly trackById = (_: number, x: { id: string }) => x.id;
  readonly claseEstado: Record<EstadoVencimiento, string> = {
    vigente: 'bg-emerald-500/20 text-emerald-400', por_vencer: 'bg-amber-500/20 text-amber-400',
    vencido: 'bg-red-500/20 text-red-400', sin_fecha: 'bg-gray-500/20 text-gray-400',
  };

  cargando = signal(true);
  enVuelo = signal(false);
  error = signal<string | null>(null);
  vehiculos = signal<Vehiculo[]>([]);
  sedes = signal<SedeLite[]>([]);
  editando = signal<string | null>(null); // id | 'nuevo' | null

  form = new FormGroup({
    placa: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.maxLength(10)] }),
    sede_id: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    tipo: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    propiedad: new FormControl('propio', { nonNullable: true, validators: [Validators.required] }),
    soat_vence: new FormControl('', { nonNullable: true }),
    tecnomecanica_vence: new FormControl('', { nonNullable: true }),
    activo: new FormControl(true, { nonNullable: true }),
  });

  async ngOnInit(): Promise<void> {
    try {
      const [v, s] = await Promise.all([this.facade.vehiculos(), this.facade.sedes()]);
      this.vehiculos.set(v);
      this.sedes.set(s);
    } catch (e) {
      this.error.set(this.msg(e));
    } finally {
      this.cargando.set(false);
    }
  }

  estado(f: string | null): EstadoVencimiento { return estadoVencimiento(f, this.hoy); }

  nuevo(): void { this.form.reset(); this.editando.set('nuevo'); }

  editar(v: Vehiculo): void {
    this.form.reset({ ...v, soat_vence: v.soat_vence ?? '', tecnomecanica_vence: v.tecnomecanica_vence ?? '' });
    this.editando.set(v.id);
  }

  async guardar(): Promise<void> {
    if (this.form.invalid || this.enVuelo()) return;
    this.enVuelo.set(true);
    this.error.set(null);
    try {
      const f = this.form.getRawValue();
      const id = this.editando();
      await this.facade.guardarVehiculo(
        { ...f, soat_vence: f.soat_vence || null, tecnomecanica_vence: f.tecnomecanica_vence || null },
        id && id !== 'nuevo' ? id : undefined);
      this.editando.set(null);
      this.vehiculos.set(await this.facade.vehiculos());
    } catch (e) {
      this.error.set(this.msg(e));
    } finally {
      this.enVuelo.set(false);
    }
  }

  private msg(e: unknown): string { return e instanceof Error ? e.message : 'Error inesperado'; }
}
