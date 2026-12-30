export const up = pgm => pgm.sql(`
    ALTER TABLE usuarios
        ADD COLUMN correo_verificado_en TIMESTAMPTZ,
        ADD COLUMN enlace_hash TEXT UNIQUE,
        ADD COLUMN enlace_vence_en TIMESTAMPTZ,
        ADD COLUMN enlace_tipo TEXT CHECK (enlace_tipo IN ('verificar','recuperar'));
    CREATE FUNCTION invalidar_enlace_acceso() RETURNS trigger LANGUAGE plpgsql AS $$
    BEGIN
        IF NEW.email IS DISTINCT FROM OLD.email THEN
            NEW.correo_verificado_en := NULL;
        END IF;
        IF NEW.email IS DISTINCT FROM OLD.email OR NEW.contrasena_hash IS DISTINCT FROM OLD.contrasena_hash
            OR NEW.rol IS DISTINCT FROM OLD.rol OR NEW.eliminado_en IS DISTINCT FROM OLD.eliminado_en
            OR NEW.totp_activado_en IS DISTINCT FROM OLD.totp_activado_en THEN
            NEW.enlace_hash := NULL;
            NEW.enlace_vence_en := NULL;
            NEW.enlace_tipo := NULL;
        END IF;
        RETURN NEW;
    END $$;
    CREATE TRIGGER invalidar_enlace BEFORE UPDATE ON usuarios
        FOR EACH ROW EXECUTE FUNCTION invalidar_enlace_acceso();
`);

export const down = pgm => pgm.sql(`
    DROP TRIGGER invalidar_enlace ON usuarios;
    DROP FUNCTION invalidar_enlace_acceso();
    ALTER TABLE usuarios DROP COLUMN correo_verificado_en, DROP COLUMN enlace_hash,
        DROP COLUMN enlace_vence_en, DROP COLUMN enlace_tipo;
`);
