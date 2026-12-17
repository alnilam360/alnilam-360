import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { PesvFacade } from '../../application/pesv.facade';
import { Acta, ActaAsistente, SedeLite } from '../../domain/pesv.model';
import { actaEditable } from '../../domain/pesv.reglas';

@Component({
  selector: 'app-pesv-actas',
  standalone: false,
  templateUrl: './actas.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ActasComponent implements OnInit {
  private facade = inject(PesvFacade);
  readonly trackById = (_: number, x: { id: string }) => x.id;

  cargando = signal(true);
  enVuelo = signal(false);
  error = signal<string | null>(null);
  actas = signal<Acta[]>([]);
  sedes = signal<SedeLite[]>([]);
  seleccionada = signal<Acta | null>(null);
  asistentes = signal<ActaAsistente[]>([]);
  editando = signal(false);
  editable = computed(() => actaEditable(this.seleccionada()));

  form = new FormGroup({
    sede_id: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    tipo: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    fecha: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    notas: new FormControl('', { nonNullable: true }),
  });
  formAsistente = new FormGroup({
    nombre: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    cargo: new FormControl('', { nonNullable: true }),
  });

  async ngOnInit(): Promise<void> {
    await this.ejecutar(async () => {
      const [a, s] = await Promise.all([this.facade.actas(), this.facade.sedes()]);
      this.actas.set(a);
      this.sedes.set(s);
    });
    this.cargando.set(false);
  }

  nueva(): void { this.seleccionada.set(null); this.form.reset(); this.editando.set(true); }

  async abrir(a: Acta): Promise<void> {
    this.seleccionada.set(a);
    this.editando.set(false);
    await this.ejecutar(async () => this.asistentes.set(await this.facade.asistentes(a.id)));
  }

  editar(): void {
    const a = this.seleccionada();
    if (!a || !actaEditable(a)) return;
    this.form.reset({ sede_id: a.sede_id, tipo: a.tipo, fecha: a.fecha, notas: String(a.contenido['notas'] ?? '') });
    this.editando.set(true);
  }

  guardar(): Promise<void> {
    return this.ejecutar(async () => {
      if (this.form.invalid) return;
      const { notas, ...resto } = this.form.getRawValue();
      await this.facade.guardarActa({ ...resto, contenido: { notas } }, this.seleccionada() ?? undefined);
      this.editando.set(false);
      await this.recargar();
    });
  }

  cerrar(): Promise<void> {
    return this.ejecutar(async () => {
      const a = this.seleccionada();
      if (a) await this.facade.cerrarActa(a);
      await this.recargar();
    });
  }

  agregarAsistente(): Promise<void> {
    return this.ejecutar(async () => {
      const a = this.seleccionada();
      if (!a || this.formAsistente.invalid) return;
      const f = this.formAsistente.getRawValue();
      await this.facade.agregarAsistente(a, { nombre: f.nombre, cargo: f.cargo || null, trabajador_id: null });
      this.formAsistente.reset();
      this.asistentes.set(await this.facade.asistentes(a.id));
    });
  }

  quitarAsistente(id: string): Promise<void> {
    return this.ejecutar(async () => {
      const a = this.seleccionada();
      if (!a) return;
      await this.facade.quitarAsistente(a, id);
      this.asistentes.set(await this.facade.asistentes(a.id));
    });
  }

  private async recargar(): Promise<void> {
    const actual = this.seleccionada()?.id;
    this.actas.set(await this.facade.actas());
    this.seleccionada.set(this.actas().find(x => x.id === actual) ?? null);
  }

  private async ejecutar(fn: () => Promise<void>): Promise<void> {
    if (this.enVuelo()) return;
    this.enVuelo.set(true);
    this.error.set(null);
    try {
      await fn();
    } catch (e) {
      this.error.set(e instanceof Error ? e.message : 'Error inesperado');
    } finally {
      this.enVuelo.set(false);
    }
  }
}
