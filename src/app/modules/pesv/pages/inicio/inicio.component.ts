import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'app-pesv-inicio',
  standalone: false,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="space-y-4">
      <h1 class="text-xl font-bold text-[rgb(var(--color-heading))] m-0">PESV · Res. 40595/2022</h1>
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
        @for (e of entradas; track e.ruta) {
          <a [routerLink]="e.ruta" class="block bg-dark-secondary border border-dark-border rounded-xl p-4 min-h-[40px]">
            <i class="pi {{ e.icono }} text-brand-primary mr-2"></i><span class="font-semibold text-sm">{{ e.titulo }}</span>
          </a>
        }
      </div>
    </div>`,
})
export class InicioComponent {
  readonly entradas = [
    { ruta: 'vehiculos', titulo: 'Vehículos', icono: 'pi-car' },
    { ruta: 'conductores', titulo: 'Conductores', icono: 'pi-id-card' },
    { ruta: 'actas', titulo: 'Actas del comité', icono: 'pi-file-edit' },
  ];
}
