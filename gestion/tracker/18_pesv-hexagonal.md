# Tracker 18 — PESV Res. 40595 hexagonal + esquema pesv

> Plan: [gestion/fase_de_desarrollo/18_pesv-hexagonal_plan.md](../fase_de_desarrollo/18_pesv-hexagonal_plan.md) · Iniciado: 2026-12-17
> Estados: `- [ ]` pendiente · `- [~]` en curso · `- [x]` hecho. Única fuente de verdad.

## Checklist
- [x] Plan escrito (2026-12-16)
- [x] Esquema `pesv` expuesto en Data API por el usuario y verificado por REST (2026-12-17)
- [x] Migración 01 `pesv` revisada + OK explícito + aplicada en prod (2026-12-17); 4 tablas, RLS on, 4 policies c/u, advisors sin hallazgos en `pesv`
- [x] Migración 02 obsoleta: exposición se hizo desde Dashboard (no hay SQL)
- [x] domain/ + specs (cliente-web)
- [x] infrastructure/ + application/ (cliente-web)
- [x] pages/ UI + ruta + menú (cliente-web); build/lint pesv/8 specs OK
- [x] Verificador: aprobado con observaciones
- [x] Migración 03 (M1, M2) aplicada 2026-12-17 + 04 corrige bug de 03 (NEW.trabajador_id en vehiculo/acta); 6 vectores verificados con rollback
- [x] M3: se deja `OR is_admin()` como en el resto de la app (decisión del usuario 2026-12-17); deuda conocida
- [x] B2 (cerrarActa con error, asistentes filtrados por empresa) y B3 (umbral 30 d coincide con AlertaVencimientoService) resueltos; 10 specs OK
- [ ] Futuro (planes aparte): BFF/cookies HttpOnly, AES-256-GCM adjuntos, exp. JWT 900 s, refactor ≤200 líneas del legado
- [x] Validación (build + lint pesv + 8 specs headless)
- [x] Commit (2026-12-17)
