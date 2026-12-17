# Tracker 18 — PESV Res. 40595 hexagonal + esquema pesv

> Plan: [gestion/fase_de_desarrollo/18_pesv-hexagonal_plan.md](../fase_de_desarrollo/18_pesv-hexagonal_plan.md) · Iniciado: 2026-12-17
> Estados: `- [ ]` pendiente · `- [~]` en curso · `- [x]` hecho. Única fuente de verdad.

## Checklist
- [x] Plan escrito (2026-12-16)
- [ ] Decidir: exponer esquema `pesv` en API vs RPCs en `public`
- [x] Migración 01 `pesv` revisada + OK explícito + aplicada en prod (2026-12-17); 4 tablas, RLS on, 4 policies c/u, advisors sin hallazgos en `pesv`
- [ ] Migración 02 (exponer `pesv` en API): completar `<ACTUALES>` y OK aparte
- [ ] domain/ + specs (cliente-web)
- [ ] infrastructure/ + application/ (cliente-web)
- [ ] pages/ UI + ruta + permiso/menú (cliente-web)
- [ ] Verificación RLS cruzada entre empresas (verificador)
- [ ] Futuro (planes aparte): BFF/cookies HttpOnly, AES-256-GCM adjuntos, exp. JWT 900 s, refactor ≤200 líneas del legado
- [ ] Validación (build + lint + tests headless)
- [ ] Commit  <!-- marcar [x] con fecha, va en el mismo commit -->
