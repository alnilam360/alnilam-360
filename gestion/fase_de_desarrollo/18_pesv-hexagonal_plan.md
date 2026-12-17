# Plan 18 — PESV Res. 40595 hexagonal + esquema pesv

> Fecha: 2026-12-17 · Tracker: [gestion/tracker/18_pesv-hexagonal.md](../tracker/18_pesv-hexagonal.md)

## Objetivo
Módulo PESV (Res. 40595/2022) nuevo, aislado por empresa/sede, sin tocar el legado. Fase 1: vehículos, conductores, actas del comité de seguridad vial. Resto de la consolidación (BFF, cifrado AES-256-GCM, mover legado a esquemas) = planes posteriores.

**Decisiones del usuario (2026-12-16):** por fases empezando PESV · se mantiene Supabase Auth (no JWT propio; exp. 900 s es ajuste de config Auth, plan aparte) · esquemas solo para módulos nuevos, `public` intacto.

## Enfoque arquitectónico
- Frontend `src/app/modules/pesv/` con capas: `domain/` (modelos + reglas puras, sin Angular), `application/` (casos de uso/facade), `infrastructure/` (repositorio Supabase), `pages/` + `components/` (UI). Archivos ≤ 200 líneas.
- Patrón de módulo igual a `investigacion-atel` / `auditorias` (NgModule + lazy route + PermissionGuard `data.modulo='pesv'`).
- Tablas en esquema `pesv`. PostgREST solo expone `public`: acceso vía **RPCs en `public`** (`pesv_*`, SECURITY INVOKER) o exponer el esquema `pesv` en la config API. **Pendiente decidir** (recomendado: exponer `pesv` + RLS; menos código).
- Reglas: `supabase/*`, `frontend/*`, `multi-empresa-alcance`.

## Archivos a crear/modificar
- `database/migrations/2026_12_17_01_pesv_esquema.sql` — esquema, tablas, RLS, índices.
- `src/app/modules/pesv/**` — dominio, aplicación, infraestructura, páginas.
- `src/app/app-routing.module.ts` — ruta lazy `pesv`.
- Menú/permisos: registrar módulo `pesv` (reusar mecanismo de `accesos-y-permisos`).
- `src/app/core/models/` — solo si algún tipo es compartido.

## Cambios de BD / SQL / RLS
Esquema `pesv` (idempotente, `IF NOT EXISTS`):
- `vehiculo` (empresa_id, sede_id, placa única por empresa, tipo, propiedad, soat/tecno vencimientos).
- `conductor` (empresa_id, sede_id, trabajador_id FK, licencia categoría, vencimiento).
- `acta` (empresa_id, sede_id, tipo, fecha, `contenido jsonb` con schema versionado, estado, creado_por) + `acta_asistente`.
- RLS en todas: `empresa_id` = empresa del usuario (helper existente de multi-empresa) y, si el rol está limitado a sedes, `sede_id` en sus sedes. Sin `anon`. `GRANT` mínimo a `authenticated`.
- **Requiere OK explícito** antes de `apply_migration` en prod.

## Reglas de negocio
- Alertas de vencimiento (SOAT, tecnomecánica, licencia): reusar `AlertaVencimientoService`; cálculo de días en DB/pure fn, no en bucle de UI.
- Acta cerrada = inmutable (solo lectura); edición solo en borrador.
- Aislamiento: usuario de empresa A nunca ve datos de B; NIT = `empresa_id` vía tabla de empresas existente.

## Casos de prueba
- RLS: usuario empresa A lee 0 filas de B; sin sesión = 0 filas; insertar con `empresa_id` ajeno = rechazo.
- Placa duplicada misma empresa = error; misma placa otra empresa = OK.
- Vencimiento hoy / ayer / en 30 días → estados vigente/vencido/por vencer.
- Acta cerrada: update rechazado.
- Unit specs de domain (puro) + facade con repo mock.

## Deuda conocida
- `OR is_admin()` en RLS: cualquier rol ADMIN/ADMINISTRADOR ve y escribe PESV de todas las empresas (mismo patrón que `cargos`; hoy 1 empresa). Decisión 2026-12-17: se mantiene.
- Cambiar `sede_id` de un acta con asistentes no revalida/propaga a los asistentes.
- Sin restricción por sede en RLS.
