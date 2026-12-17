-- REQUIERE OK APARTE. NO aplicar con la migracion 01.
-- Expone el esquema pesv en PostgREST. <ACTUALES> NO se pudo averiguar desde el repo:
-- antes de aplicar, ejecutar `SHOW pgrst.db_schemas;` (o revisar Dashboard > API > Exposed schemas)
-- y reemplazar el marcador por el valor real (normalmente 'public,graphql_public'), anadiendo ',pesv'.
-- Tambien se puede hacer desde el Dashboard (Settings > API > Exposed schemas), que es lo recomendado en Supabase.

-- ALTER ROLE authenticator SET pgrst.db_schemas = '<ACTUALES>,pesv';
-- NOTIFY pgrst, 'reload config';
