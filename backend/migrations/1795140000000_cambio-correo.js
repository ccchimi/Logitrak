export const up = pgm => pgm.sql(`
    CREATE TABLE cambios_correo (
        usuario_id INTEGER PRIMARY KEY REFERENCES usuarios(id) ON DELETE CASCADE,
        destino VARCHAR(120) NOT NULL,
        huella TEXT NOT NULL UNIQUE,
        vence_en TIMESTAMPTZ NOT NULL
    );
    ALTER TABLE cambios_correo ENABLE ROW LEVEL SECURITY;
    CREATE FUNCTION cancelar_cambio_correo() RETURNS trigger LANGUAGE plpgsql AS $$
    BEGIN
        DELETE FROM cambios_correo WHERE usuario_id = NEW.id;
        RETURN NEW;
    END $$;
    CREATE TRIGGER cancelar_cambio_correo AFTER UPDATE ON usuarios
        FOR EACH ROW WHEN (NEW.email IS DISTINCT FROM OLD.email
          OR NEW.contrasena_hash IS DISTINCT FROM OLD.contrasena_hash
          OR NEW.rol IS DISTINCT FROM OLD.rol OR NEW.eliminado_en IS DISTINCT FROM OLD.eliminado_en
          OR NEW.totp_activado_en IS DISTINCT FROM OLD.totp_activado_en)
        EXECUTE FUNCTION cancelar_cambio_correo();
`);
export const down = pgm => pgm.sql(`
    DROP TRIGGER cancelar_cambio_correo ON usuarios;
    DROP FUNCTION cancelar_cambio_correo();
    DROP TABLE cambios_correo;
`);
