// Lanzamiento: qué versión de los términos y la política de privacidad aceptó
// cada persona al registrarse, y los pedidos del botón de arrepentimiento
// (Resolución 424/2020 de la Secretaría de Comercio Interior), que se hacen
// sin iniciar sesión.
export const up = (pgm) => {
    pgm.sql(`
        ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS terminos_version VARCHAR(20);
        ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS terminos_aceptados_en TIMESTAMPTZ;

        CREATE SEQUENCE IF NOT EXISTS arrepentimientos_codigo_seq;
        CREATE TABLE IF NOT EXISTS arrepentimientos (
            id            SERIAL PRIMARY KEY,
            codigo        VARCHAR(24)   UNIQUE NOT NULL
                          DEFAULT ('ARR-' || to_char(now(), 'YYYY') || '-'
                                   || lpad(nextval('arrepentimientos_codigo_seq')::text, 6, '0')),
            nombre        VARCHAR(120)  NOT NULL,
            contacto      VARCHAR(120)  NOT NULL,
            codigo_envio  VARCHAR(24),
            envio_id      INTEGER       REFERENCES envios(id) ON DELETE SET NULL,
            ticket_id     INTEGER       REFERENCES soporte_tickets(id) ON DELETE SET NULL,
            detalle       VARCHAR(1000),
            atendido_en   TIMESTAMPTZ,
            atendido_por  INTEGER       REFERENCES usuarios(id) ON DELETE SET NULL,
            creado_en     TIMESTAMPTZ   NOT NULL DEFAULT now()
        );
        CREATE INDEX IF NOT EXISTS idx_arrepentimientos_pendientes
            ON arrepentimientos (creado_en) WHERE atendido_en IS NULL;
        -- Sin políticas: solo la API (que no pasa por RLS) la lee y escribe. Así
        -- no queda expuesta por la API pública de Supabase.
        ALTER TABLE arrepentimientos ENABLE ROW LEVEL SECURITY;
    `);
};

export const down = (pgm) => {
    pgm.sql(`
        DROP TABLE IF EXISTS arrepentimientos;
        DROP SEQUENCE IF EXISTS arrepentimientos_codigo_seq;
        ALTER TABLE usuarios DROP COLUMN IF EXISTS terminos_aceptados_en;
        ALTER TABLE usuarios DROP COLUMN IF EXISTS terminos_version;
    `);
};
