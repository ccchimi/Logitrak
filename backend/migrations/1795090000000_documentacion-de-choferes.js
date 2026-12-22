// Documentación del chofer y de su vehículo. Además de la identidad (DNI,
// selfie y prueba de vida), para trabajar se pide lo que exige la normativa
// argentina: licencia de conducir de la categoría del vehículo, cédula del
// vehículo con su patente, seguro de responsabilidad civil, VTV o RTO,
// certificado de antecedentes penales e inscripción en ARCA.
//
// Cada documento es una fila con su foto, su vencimiento y la revisión del
// equipo. Un documento vencido o rechazado deja al chofer sin ofertas hasta
// que cargue uno nuevo. A los choferes que ya existían no se les exige tenerla
// completa para seguir recibiendo ofertas (documentacion_obligatoria = false):
// la app les pide cargarla.
export const up = (pgm) => {
    pgm.sql(`
        ALTER TABLE choferes
            ADD COLUMN IF NOT EXISTS patente                   VARCHAR(10),
            ADD COLUMN IF NOT EXISTS vehiculo_marca_modelo     VARCHAR(80),
            ADD COLUMN IF NOT EXISTS vehiculo_anio             SMALLINT,
            ADD COLUMN IF NOT EXISTS cuit                      CHAR(11),
            ADD COLUMN IF NOT EXISTS documentacion_obligatoria BOOLEAN NOT NULL DEFAULT FALSE;

        CREATE TABLE IF NOT EXISTS documentos_chofer (
            id               SERIAL PRIMARY KEY,
            chofer_id        INTEGER      NOT NULL REFERENCES choferes(id) ON DELETE CASCADE,
            tipo             VARCHAR(20)  NOT NULL
                             CHECK (tipo IN ('licencia', 'cedula', 'seguro', 'vtv', 'antecedentes', 'arca')),
            archivo_path     VARCHAR(300),
            vence_en         DATE,
            emitido_en       DATE,
            detalle          JSONB        NOT NULL DEFAULT '{}'::jsonb,
            estado           VARCHAR(12)  NOT NULL DEFAULT 'pendiente'
                             CHECK (estado IN ('pendiente', 'aprobado', 'rechazado')),
            motivo_rechazo   VARCHAR(300),
            revisado_por     INTEGER      REFERENCES usuarios(id) ON DELETE SET NULL,
            revisado_en      TIMESTAMPTZ,
            aviso_30_en      TIMESTAMPTZ,
            aviso_7_en       TIMESTAMPTZ,
            aviso_vencido_en TIMESTAMPTZ,
            creado_en        TIMESTAMPTZ  NOT NULL DEFAULT now(),
            actualizado_en   TIMESTAMPTZ  NOT NULL DEFAULT now(),
            UNIQUE (chofer_id, tipo)
        );
        CREATE INDEX IF NOT EXISTS idx_documentos_chofer_por_revisar
            ON documentos_chofer (actualizado_en) WHERE estado = 'pendiente';
        CREATE INDEX IF NOT EXISTS idx_documentos_chofer_vencimiento
            ON documentos_chofer (vence_en) WHERE vence_en IS NOT NULL;
        ALTER TABLE documentos_chofer ENABLE ROW LEVEL SECURITY;
    `);
};

export const down = (pgm) => {
    pgm.sql(`
        DROP TABLE IF EXISTS documentos_chofer;
        ALTER TABLE choferes
            DROP COLUMN IF EXISTS patente,
            DROP COLUMN IF EXISTS vehiculo_marca_modelo,
            DROP COLUMN IF EXISTS vehiculo_anio,
            DROP COLUMN IF EXISTS cuit,
            DROP COLUMN IF EXISTS documentacion_obligatoria;
    `);
};
