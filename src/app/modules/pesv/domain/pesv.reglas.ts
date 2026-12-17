import { Acta, EstadoVencimiento } from './pesv.model';

// Mismo umbral (30) que AlertaVencimientoService; no se reusa el servicio porque el dominio es puro, sin DI.
export const DIAS_POR_VENCER = 30;
const MS_DIA = 86_400_000;

/** Placas colombianas: carro ABC123, moto ABC12D, remolque R12345. Se normaliza a mayúsculas sin espacios. */
export const PLACA_REGEX = /^([A-Z]{3}\d{3}|[A-Z]{3}\d{2}[A-Z]|[RS]\d{5})$/;

export function normalizarPlaca(placa: string): string {
  return (placa ?? '').replace(/[\s-]/g, '').toUpperCase();
}

export function esPlacaValida(placa: string): boolean {
  return PLACA_REGEX.test(normalizarPlaca(placa));
}

function aDiaUtc(iso: string): number {
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  return Date.UTC(y, m - 1, d);
}

/** Días hasta el vencimiento (negativo = ya vencido). `hoy` se inyecta (YYYY-MM-DD) para ser determinista. */
export function diasParaVencer(fecha: string | null, hoy: string): number | null {
  if (!fecha) return null;
  return Math.round((aDiaUtc(fecha) - aDiaUtc(hoy)) / MS_DIA);
}

/** Vence hoy = por_vencer (aún vale hoy); vencido solo desde mañana. */
export function estadoVencimiento(fecha: string | null, hoy: string): EstadoVencimiento {
  const dias = diasParaVencer(fecha, hoy);
  if (dias === null) return 'sin_fecha';
  if (dias < 0) return 'vencido';
  return dias <= DIAS_POR_VENCER ? 'por_vencer' : 'vigente';
}

export function hoyIso(ahora: Date = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${ahora.getFullYear()}-${p(ahora.getMonth() + 1)}-${p(ahora.getDate())}`;
}

export function actaEditable(acta: Pick<Acta, 'estado'> | null): boolean {
  return !acta || acta.estado === 'borrador';
}
