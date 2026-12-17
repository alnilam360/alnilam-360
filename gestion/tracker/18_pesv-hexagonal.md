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
- [ ] Migración 03 endurece M1 (mover asistente a acta cerrada) y M2 (sede/trabajador/acta de otra empresa) — OK explícito antes de aplicar
- [ ] Decisión M3: `OR is_admin()` da alcance global a cualquier ADMIN (patrón de `cargos`); documentado, pendiente decidir
- [ ] B2: cerrarActa silencioso y asistentes sin filtro empresa_id en repositorio
- [ ] Futuro (planes aparte): BFF/cookies HttpOnly, AES-256-GCM adjuntos, exp. JWT 900 s, refactor ≤200 líneas del legado
- [ ] Validación (build + lint + tests headless)
- [ ] Commit  <!-- marcar [x] con fecha, va en el mismo commit -->
