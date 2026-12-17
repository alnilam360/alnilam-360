import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { RouterModule, Routes } from '@angular/router';
import { SharedModule } from '../../shared/shared.module';
import { InicioComponent } from './pages/inicio/inicio.component';
import { VehiculosComponent } from './pages/vehiculos/vehiculos.component';
import { ConductoresComponent } from './pages/conductores/conductores.component';
import { ActasComponent } from './pages/actas/actas.component';

const routes: Routes = [
  { path: '', component: InicioComponent },
  { path: 'vehiculos', component: VehiculosComponent },
  { path: 'conductores', component: ConductoresComponent },
  { path: 'actas', component: ActasComponent },
];

@NgModule({
  declarations: [InicioComponent, VehiculosComponent, ConductoresComponent, ActasComponent],
  imports: [CommonModule, FormsModule, ReactiveFormsModule, SharedModule, RouterModule.forChild(routes)]
})
export class PesvModule {}
