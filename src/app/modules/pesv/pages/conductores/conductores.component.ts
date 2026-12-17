import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { PesvFacade } from '../../application/pesv.facade';
import { Conductor, EstadoVencimiento, SedeLite, TrabajadorLite } from '../../domain/pesv.model';
import { estadoVencimiento, hoyIso } from '../../domain/pesv.reglas';

@Component({
  selector: 'app-pesv-conductores',
  standalone: false,
  templateUrl: './conductores.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConductoresComponent implements OnInit {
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
  conductores = signal<Conductor[]>([]);
  sedes = signal<SedeLite[]>([]);
  trabajadores = signal<TrabajadorLite[]>([]);
  nombres = signal<Record<string, string>>({});
  editando = signal<string | null>(null);

  form = new FormGroup({
    trabajador_id: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    sede_id: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    licencia_categoria: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.maxLength(5)] }),
    licencia_vence: new FormControl('', { nonNullable: true }),
    activo: new FormControl(true, { nonNullable: true }),
  });

  async ngOnInit(): Promise<void> {
    try {
      const [c, s, t] = await Promise.all([this.facade.conductores(), this.facade.sedes(), this.facade.trabajadores()]);
      this.conductores.set(c);
      this.sedes.set(s);
      this.trabajadores.set(t);
      this.nombres.set(t.reduce<Record<string, string>>((m, x) => ({ ...m, [x.id]: x.nombre }), {}));
    } catch (e) {
      this.error.set(e instanceof Error ? e.message : 'Error inesperado');
    } finally {
      this.cargando.set(false);
    }
  }

  estado(f: string | null): EstadoVencimiento { return estadoVencimiento(f, this.hoy); }

  nuevo(): void { this.form.reset(); this.editando.set('nuevo'); }

  editar(c: Conductor): void {
    this.form.reset({ ...c, licencia_vence: c.licencia_vence ?? '' });
    this.editando.set(c.id);
  }

  async guardar(): Promise<void> {
    if (this.form.invalid || this.enVuelo()) return;
    this.enVuelo.set(true);
    this.error.set(null);
    try {
      const f = this.form.getRawValue();
      const id = this.editando();
      await this.facade.guardarConductor({ ...f, licencia_vence: f.licencia_vence || null }, id && id !== 'nuevo' ? id : undefined);
      this.editando.set(null);
      this.conductores.set(await this.facade.conductores());
    } catch (e) {
      this.error.set(e instanceof Error ? e.message : 'Error inesperado');
    } finally {
      this.enVuelo.set(false);
    }
  }
}
