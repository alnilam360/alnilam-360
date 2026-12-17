-- Plan 18: endurece pesv (hallazgos M1 y M2 del verificador). Aditivo e idempotente; NO edita la 01.
-- M1: bloquear_acta_cerrada tambien mira NEW.acta_id en UPDATE de acta_asistente y prohibe cambiar acta_id/empresa_id.
-- M2: la RLS solo valida empresa_id; este trigger valida que sede_id/trabajador_id/acta_id pertenezcan a NEW.empresa_id
--     (public.sedes y public.trabajadores tienen empresa_id). SECURITY DEFINER para leer sin que RLS oculte filas;
--     errores genericos (no revelan si un UUID ajeno existe).
-- VECTORES (documentacion; NO ejecutar tal cual en prod; A y B = empresas distintas):
--  1. UPDATE pesv.acta_asistente SET acta_id = <acta cerrada de A> en asistente de acta abierta de A => excepcion check_violation.
--  2. UPDATE pesv.acta_asistente SET acta_id = <otra acta abierta de A> => excepcion (acta_id inmutable).
--  3. INSERT pesv.vehiculo (empresa_id=A, sede_id=<sede de B>) => excepcion 'Referencia invalida'.
--  4. INSERT pesv.conductor (empresa_id=A, sede de A, trabajador_id=<trabajador de B>) => excepcion.
--  5. INSERT pesv.acta_asistente (acta de A en sede S1, sede_id=S2 de A) => excepcion (sede debe igualar la del acta).
--  6. INSERT pesv.acta_asistente (acta_id=<acta de B>, empresa_id=A) => excepcion generica.
--  7. INSERT valido (todo de A, trabajador_id NULL en asistente) => OK.
--  8. has_function_privilege('authenticated','pesv.validar_pertenencia()','EXECUTE') = false; los triggers siguen funcionando.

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
        IF TG_OP = 'UPDATE' AND (NEW.acta_id IS DISTINCT FROM OLD.acta_id OR NEW.empresa_id IS DISTINCT FROM OLD.empresa_id) THEN
            RAISE EXCEPTION 'acta_id y empresa_id de un asistente no se pueden cambiar' USING ERRCODE = 'check_violation';
        END IF;
        v_acta := CASE WHEN TG_OP = 'INSERT' THEN NEW.acta_id ELSE OLD.acta_id END;
        IF EXISTS (SELECT 1 FROM pesv.acta WHERE id = v_acta AND estado = 'cerrada') THEN
            RAISE EXCEPTION 'El acta % esta cerrada; sus asistentes son inmutables', v_acta USING ERRCODE = 'check_violation';
        END IF;
    END IF;
    RETURN CASE WHEN TG_OP = 'DELETE' THEN OLD ELSE NEW END;
END;
$$;

CREATE OR REPLACE FUNCTION pesv.validar_pertenencia()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pesv, public, pg_temp
AS $$
DECLARE
    v_emp  uuid;
    v_sede uuid;
BEGIN
    IF NOT EXISTS (SELECT 1 FROM public.sedes WHERE id = NEW.sede_id AND empresa_id = NEW.empresa_id) THEN
        RAISE EXCEPTION 'Referencia invalida' USING ERRCODE = 'foreign_key_violation';
    END IF;

    IF TG_TABLE_NAME IN ('conductor', 'acta_asistente') AND NEW.trabajador_id IS NOT NULL THEN
        IF NOT EXISTS (SELECT 1 FROM public.trabajadores WHERE id = NEW.trabajador_id AND empresa_id = NEW.empresa_id) THEN
            RAISE EXCEPTION 'Referencia invalida' USING ERRCODE = 'foreign_key_violation';
        END IF;
    END IF;

    IF TG_TABLE_NAME = 'acta_asistente' THEN
        SELECT empresa_id, sede_id INTO v_emp, v_sede FROM pesv.acta WHERE id = NEW.acta_id;
        IF v_emp IS DISTINCT FROM NEW.empresa_id OR v_sede IS DISTINCT FROM NEW.sede_id THEN
            RAISE EXCEPTION 'Referencia invalida' USING ERRCODE = 'foreign_key_violation';
        END IF;
    END IF;

    RETURN NEW;
END;
$$;

REVOKE EXECUTE ON FUNCTION pesv.validar_pertenencia() FROM PUBLIC, anon, authenticated;

DO $$
DECLARE t text;
BEGIN
    FOREACH t IN ARRAY ARRAY['vehiculo', 'conductor', 'acta', 'acta_asistente'] LOOP
        EXECUTE format('DROP TRIGGER IF EXISTS trg_pesv_%s_validar ON pesv.%I', t, t);
        EXECUTE format('CREATE TRIGGER trg_pesv_%s_validar BEFORE INSERT OR UPDATE ON pesv.%I FOR EACH ROW EXECUTE FUNCTION pesv.validar_pertenencia()', t, t);
    END LOOP;
END $$;
