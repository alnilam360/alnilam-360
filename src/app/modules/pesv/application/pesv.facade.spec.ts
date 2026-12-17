import { TestBed } from '@angular/core/testing';
import { TenantService } from '../../../core/services/tenant.service';
import { PesvRepository } from '../infrastructure/pesv.repository';
import { Acta } from '../domain/pesv.model';
import { PesvFacade } from './pesv.facade';

describe('PesvFacade', () => {
  let repo: jasmine.SpyObj<PesvRepository>;
  let facade: PesvFacade;
  const vehiculo = { sede_id: 's', tipo: 'carro', propiedad: 'propio', soat_vence: null, tecnomecanica_vence: null, activo: true };

  function montar(empresa: string | null) {
    repo = jasmine.createSpyObj('PesvRepository', ['guardarVehiculo', 'cerrarActa', 'agregarAsistente']);
    TestBed.configureTestingModule({
      providers: [
        { provide: PesvRepository, useValue: repo },
        { provide: TenantService, useValue: { getEmpresaTenantId: async () => empresa } },
      ],
    });
    facade = TestBed.inject(PesvFacade);
  }

  it('normaliza la placa y usa la empresa del tenant', async () => {
    montar('emp1');
    await facade.guardarVehiculo({ ...vehiculo, placa: 'abc-123' });
    expect(repo.guardarVehiculo).toHaveBeenCalledWith('emp1', { ...vehiculo, placa: 'ABC123' }, undefined);
  });

  it('rechaza placa inválida sin llamar al repositorio', async () => {
    montar('emp1');
    await expectAsync(facade.guardarVehiculo({ ...vehiculo, placa: 'XX' })).toBeRejected();
    expect(repo.guardarVehiculo).not.toHaveBeenCalled();
  });

  it('falla sin empresa activa', async () => {
    montar(null);
    await expectAsync(facade.guardarVehiculo({ ...vehiculo, placa: 'ABC123' })).toBeRejectedWithError(/empresa/);
  });

  it('acta cerrada: no cierra ni agrega asistentes', async () => {
    montar('emp1');
    const acta = { id: 'a', estado: 'cerrada' } as Acta;
    await expectAsync(facade.cerrarActa(acta)).toBeRejected();
    await expectAsync(facade.agregarAsistente(acta, { nombre: 'x', cargo: null, trabajador_id: null })).toBeRejected();
    expect(repo.cerrarActa).not.toHaveBeenCalled();
    expect(repo.agregarAsistente).not.toHaveBeenCalled();
  });
});
