export const up = pgm => pgm.sql(`
    CREATE TABLE auditoria_cuentas (
        id BIGSERIAL PRIMARY KEY,
        creado_en TIMESTAMPTZ NOT NULL DEFAULT now(),
        actor_id INTEGER REFERENCES usuarios(id) ON DELETE SET NULL,
        usuario_id INTEGER REFERENCES usuarios(id) ON DELETE SET NULL,
        accion TEXT NOT NULL CHECK (accion IN ('rol', 'perfil', 'contrasena_temporal', 'restablecer_2fa')),
        campos TEXT[] NOT NULL DEFAULT '{}',
        rol_anterior TEXT,
        rol_nuevo TEXT
    );
    CREATE INDEX auditoria_cuentas_usuario ON auditoria_cuentas (usuario_id, id DESC);
    ALTER TABLE auditoria_cuentas ENABLE ROW LEVEL SECURITY;
`);

export const down = pgm => pgm.sql('DROP TABLE auditoria_cuentas');
