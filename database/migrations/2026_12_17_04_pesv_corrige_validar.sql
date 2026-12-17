-- Plan 18: corrige 03. NEW.trabajador_id no existe en vehiculo/acta y plpgsql falla al resolver el campo
-- aunque el AND lo haya cortocircuitado. Se anida el IF para no evaluarlo en esas tablas. Misma semantica.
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

    IF TG_TABLE_NAME IN ('conductor', 'acta_asistente') THEN
        IF NEW.trabajador_id IS NOT NULL
           AND NOT EXISTS (SELECT 1 FROM public.trabajadores WHERE id = NEW.trabajador_id AND empresa_id = NEW.empresa_id) THEN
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
