import { actaEditable, diasParaVencer, esPlacaValida, estadoVencimiento, normalizarPlaca } from './pesv.reglas';

describe('pesv.reglas', () => {
  const hoy = '2026-12-17';

  it('estadoVencimiento: null, ayer, hoy, +30, +31', () => {
    expect(estadoVencimiento(null, hoy)).toBe('sin_fecha');
    expect(estadoVencimiento('2026-12-16', hoy)).toBe('vencido');
    expect(estadoVencimiento('2026-12-17', hoy)).toBe('por_vencer');
    expect(estadoVencimiento('2027-01-16', hoy)).toBe('por_vencer');
    expect(estadoVencimiento('2027-01-17', hoy)).toBe('vigente');
  });

  it('diasParaVencer devuelve diferencia en días y null sin fecha', () => {
    expect(diasParaVencer('2026-12-17', hoy)).toBe(0);
    expect(diasParaVencer('2026-12-16', hoy)).toBe(-1);
    expect(diasParaVencer(null, hoy)).toBeNull();
  });

  it('placa: normaliza y valida carro, moto y remolque', () => {
    expect(normalizarPlaca(' abc-123 ')).toBe('ABC123');
    expect(esPlacaValida('abc123')).toBeTrue();
    expect(esPlacaValida('ABC12D')).toBeTrue();
    expect(esPlacaValida('R12345')).toBeTrue();
    expect(esPlacaValida('AB1234')).toBeFalse();
    expect(esPlacaValida('')).toBeFalse();
  });

  it('acta cerrada no es editable', () => {
    expect(actaEditable({ estado: 'borrador' })).toBeTrue();
    expect(actaEditable({ estado: 'cerrada' })).toBeFalse();
    expect(actaEditable(null)).toBeTrue();
  });
});
