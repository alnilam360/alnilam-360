-- Plan 18: esquema pesv (Res. 40595/2022). Aditivo, idempotente; no toca public.
-- Aislamiento: empresa_id = get_my_empresa_id() OR is_admin() (mismo patron que public.cargos).
-- Sin restriccion por sede en RLS (los modulos existentes no la usan; usuarios_sedes no participa). Ver pendientes del plan.
-- Acta cerrada: inmutable (trigger) tambien para sus asistentes. Reabrir no esta permitido.
-- VECTOR (documentacion; NO ejecutar tal cual en prod):
--  usuario de empresa A: SELECT en pesv.vehiculo => 0 filas de B; INSERT con empresa_id de B => rechazo RLS;
--  misma placa en misma empresa => unique_violation; misma placa en otra empresa => OK;
--  UPDATE de pesv.acta con estado='cerrada' => excepcion.

CREATE SCHEMA IF NOT EXISTS pesv;
REVOKE ALL ON SCHEMA pesv FROM anon, public;
GRANT USAGE ON SCHEMA pesv TO authenticated;

CREATE TABLE IF NOT EXISTS pesv.vehiculo (
    id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    empresa_id     uuid NOT NULL REFERENCES public.empresas(id),
    sede_id        uuid NOT NULL REFERENCES public.sedes(id),
    placa          text NOT NULL,
    tipo           text NOT NULL,
    propiedad      text NOT NULL DEFAULT 'propio',
    soat_vence     date,
    tecnomecanica_vence date,
    activo         boolean NOT NULL DEFAULT true,
    creado_por     uuid DEFAULT auth.uid(),
    created_at     timestamptz NOT NULL DEFAULT now(),
    updated_at     timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS ux_pesv_vehiculo_empresa_placa ON pesv.vehiculo (empresa_id, upper(placa));
CREATE INDEX IF NOT EXISTS ix_pesv_vehiculo_empresa ON pesv.vehiculo (empresa_id);
CREATE INDEX IF NOT EXISTS ix_pesv_vehiculo_sede ON pesv.vehiculo (sede_id);

CREATE TABLE IF NOT EXISTS pesv.conductor (
    id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    empresa_id        uuid NOT NULL REFERENCES public.empresas(id),
    sede_id           uuid NOT NULL REFERENCES public.sedes(id),
    trabajador_id     uuid NOT NULL REFERENCES public.trabajadores(id) ON DELETE RESTRICT,
    licencia_categoria text NOT NULL,
    licencia_vence    date,
    activo            boolean NOT NULL DEFAULT true,
    creado_por        uuid DEFAULT auth.uid(),
    created_at        timestamptz NOT NULL DEFAULT now(),
    updated_at        timestamptz NOT NULL DEFAULT now(),
    UNIQUE (empresa_id, trabajador_id)
);
CREATE INDEX IF NOT EXISTS ix_pesv_conductor_empresa ON pesv.conductor (empresa_id);
CREATE INDEX IF NOT EXISTS ix_pesv_conductor_sede ON pesv.conductor (sede_id);
CREATE INDEX IF NOT EXISTS ix_pesv_conductor_trabajador ON pesv.conductor (trabajador_id);

CREATE TABLE IF NOT EXISTS pesv.acta (
    id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    empresa_id     uuid NOT NULL REFERENCES public.empresas(id),
    sede_id        uuid NOT NULL REFERENCES public.sedes(id),
    tipo           text NOT NULL,
    fecha          date NOT NULL,
    contenido      jsonb NOT NULL DEFAULT '{}'::jsonb,
    schema_version int NOT NULL DEFAULT 1,
    estado         text NOT NULL DEFAULT 'borrador' CHECK (estado IN ('borrador', 'cerrada')),
    creado_por     uuid DEFAULT auth.uid(),
    created_at     timestamptz NOT NULL DEFAULT now(),
    updated_at     timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS ix_pesv_acta_empresa ON pesv.acta (empresa_id);
CREATE INDEX IF NOT EXISTS ix_pesv_acta_sede ON pesv.acta (sede_id);

CREATE TABLE IF NOT EXISTS pesv.acta_asistente (
    id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    acta_id        uuid NOT NULL REFERENCES pesv.acta(id) ON DELETE CASCADE,
    empresa_id     uuid NOT NULL REFERENCES public.empresas(id),
    sede_id        uuid NOT NULL REFERENCES public.sedes(id),
    trabajador_id  uuid REFERENCES public.trabajadores(id) ON DELETE SET NULL,
    nombre         text NOT NULL,
    cargo          text,
    creado_por     uuid DEFAULT auth.uid(),
    created_at     timestamptz NOT NULL DEFAULT now(),
    updated_at     timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS ix_pesv_acta_asistente_acta ON pesv.acta_asistente (acta_id);
CREATE INDEX IF NOT EXISTS ix_pesv_acta_asistente_empresa ON pesv.acta_asistente (empresa_id);
CREATE INDEX IF NOT EXISTS ix_pesv_acta_asistente_sede ON pesv.acta_asistente (sede_id);
CREATE INDEX IF NOT EXISTS ix_pesv_acta_asistente_trabajador ON pesv.acta_asistente (trabajador_id);

-- updated_at
DO $$
DECLARE t text;
BEGIN
    FOREACH t IN ARRAY ARRAY['vehiculo', 'conductor', 'acta', 'acta_asistente'] LOOP
        EXECUTE format('DROP TRIGGER IF EXISTS trg_%s_updated_at ON pesv.%I', t, t);
        EXECUTE format('CREATE TRIGGER trg_%s_updated_at BEFORE UPDATE ON pesv.%I FOR EACH ROW EXECUTE FUNCTION public.trigger_set_updated_at()', t, t);
    END LOOP;
END $$;

-- Inmutabilidad: acta cerrada no admite UPDATE/DELETE; sus asistentes tampoco (INSERT/UPDATE/DELETE).
CREATE OR REPLACE FUNCTION pesv.bloquear_acta_cerrada()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = pesv, public, pg_temp
AS $$
DECLARE
    v_acta uuid;
BEGIN
    IF TG_TABLE_NAME = 'acta' THEN
        IF OLD.estado = 'cerrada' THEN
            RAISE EXCEPTION 'El acta % esta cerrada y es inmutable', OLD.id USING ERRCODE = 'check_violation';
        END IF;
    ELSE
        v_acta := CASE WHEN TG_OP = 'INSERT' THEN NEW.acta_id ELSE OLD.acta_id END;
        IF EXISTS (SELECT 1 FROM pesv.acta WHERE id = v_acta AND estado = 'cerrada') THEN
            RAISE EXCEPTION 'El acta % esta cerrada; sus asistentes son inmutables', v_acta USING ERRCODE = 'check_violation';
        END IF;
    END IF;
    RETURN CASE WHEN TG_OP = 'DELETE' THEN OLD ELSE NEW END;
END;
$$;

DROP TRIGGER IF EXISTS trg_pesv_acta_inmutable ON pesv.acta;
CREATE TRIGGER trg_pesv_acta_inmutable
BEFORE UPDATE OR DELETE ON pesv.acta
FOR EACH ROW EXECUTE FUNCTION pesv.bloquear_acta_cerrada();

DROP TRIGGER IF EXISTS trg_pesv_acta_asistente_inmutable ON pesv.acta_asistente;
CREATE TRIGGER trg_pesv_acta_asistente_inmutable
BEFORE INSERT OR UPDATE OR DELETE ON pesv.acta_asistente
FOR EACH ROW EXECUTE FUNCTION pesv.bloquear_acta_cerrada();

-- RLS fail-closed, una policy por comando (DROP + CREATE => idempotente).
DO $$
DECLARE
    t text;
    cmd text;
    cond text := 'empresa_id = (SELECT get_my_empresa_id()) OR (SELECT is_admin())';
BEGIN
    FOREACH t IN ARRAY ARRAY['vehiculo', 'conductor', 'acta', 'acta_asistente'] LOOP
        EXECUTE format('ALTER TABLE pesv.%I ENABLE ROW LEVEL SECURITY', t);
        FOREACH cmd IN ARRAY ARRAY['select', 'insert', 'update', 'delete'] LOOP
            EXECUTE format('DROP POLICY IF EXISTS %I ON pesv.%I', t || '_' || cmd, t);
        END LOOP;
        EXECUTE format('CREATE POLICY %I ON pesv.%I FOR SELECT TO authenticated USING (%s)', t || '_select', t, cond);
        EXECUTE format('CREATE POLICY %I ON pesv.%I FOR INSERT TO authenticated WITH CHECK (%s)', t || '_insert', t, cond);
        EXECUTE format('CREATE POLICY %I ON pesv.%I FOR UPDATE TO authenticated USING (%s) WITH CHECK (%s)', t || '_update', t, cond, cond);
        EXECUTE format('CREATE POLICY %I ON pesv.%I FOR DELETE TO authenticated USING (%s)', t || '_delete', t, cond);
        EXECUTE format('REVOKE ALL ON pesv.%I FROM anon, public', t);
        EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON pesv.%I TO authenticated', t);
    END LOOP;
END $$;
