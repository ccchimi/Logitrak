// Pendiente #3: la postulación empieza en la computadora y el escaneo del DNI
// y la selfie se hace con el teléfono. La computadora genera un código de un
// solo uso (se guarda su hash) y lo muestra como QR; el teléfono manda el
// resultado con ese código y la computadora se entera por Realtime.
//
// El resultado (con las fotos en base64) va en una tabla aparte, sin políticas
// de lectura y fuera de la publicación de Realtime: así las fotos no viajan por
// Realtime, que solo avisa el cambio de estado.
export const up = (pgm) => {
    pgm.sql(`
        CREATE TABLE IF NOT EXISTS traspasos_identidad (
            id              BIGSERIAL    PRIMARY KEY,
            usuario_id      INTEGER      NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
            token_hash      CHAR(64)     NOT NULL UNIQUE,
            nombre_completo VARCHAR(120) NOT NULL,
            dni             VARCHAR(8)   NOT NULL,
            estado          VARCHAR(12)  NOT NULL DEFAULT 'pendiente'
                            CHECK (estado IN ('pendiente', 'abierto', 'completado', 'usado', 'cancelado')),
            creado_en       TIMESTAMPTZ  NOT NULL DEFAULT now(),
            expira_en       TIMESTAMPTZ  NOT NULL,
            actualizado_en  TIMESTAMPTZ  NOT NULL DEFAULT now()
        );
        CREATE INDEX IF NOT EXISTS idx_traspasos_identidad_usuario ON traspasos_identidad (usuario_id, creado_en DESC);
        CREATE INDEX IF NOT EXISTS idx_traspasos_identidad_expira ON traspasos_identidad (expira_en);

        CREATE TABLE IF NOT EXISTS traspasos_identidad_resultado (
            traspaso_id BIGINT PRIMARY KEY REFERENCES traspasos_identidad(id) ON DELETE CASCADE,
            datos       JSONB  NOT NULL
        );

        ALTER TABLE traspasos_identidad ENABLE ROW LEVEL SECURITY;
        ALTER TABLE traspasos_identidad_resultado ENABLE ROW LEVEL SECURITY;

        DO $realtime$
        BEGIN
            IF NOT EXISTS (SELECT 1 FROM pg_namespace WHERE nspname = 'auth') THEN
                RAISE NOTICE 'Sin esquema auth: se omite Realtime del traspaso de identidad (no estamos en Supabase).';
                RETURN;
            END IF;

            -- Cada usuario ve solo sus propios traspasos.
            DROP POLICY IF EXISTS traspasos_identidad_lectura ON traspasos_identidad;
            CREATE POLICY traspasos_identidad_lectura ON traspasos_identidad FOR SELECT
                USING (usuario_id = public.logitrak_usuario_id());

            IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND tablename = 'traspasos_identidad') THEN
                ALTER PUBLICATION supabase_realtime ADD TABLE traspasos_identidad;
            END IF;
        END
        $realtime$;
    `);
};

export const down = (pgm) => {
    pgm.sql('DROP TABLE IF EXISTS traspasos_identidad_resultado; DROP TABLE IF EXISTS traspasos_identidad;');
};
