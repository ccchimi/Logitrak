// Liquidaciones anuladas: el admin puede anular, con un motivo, la liquidación
// de un envío que no corresponde pagar (un dato de prueba, un reclamo resuelto
// a favor del cliente). Borrarla no sirve: el barrido la vuelve a generar desde
// el envío entregado. Anulada, no se paga ni suma en los totales.
export const up = (pgm) => {
    pgm.sql(`
        ALTER TABLE liquidaciones_chofer DROP CONSTRAINT IF EXISTS liquidaciones_chofer_estado_check;
        ALTER TABLE liquidaciones_chofer
            ADD CONSTRAINT liquidaciones_chofer_estado_check
                CHECK (estado IN ('pendiente', 'en_proceso', 'pagada', 'fallida', 'anulada')),
            ADD COLUMN IF NOT EXISTS motivo_anulacion VARCHAR(200),
            ADD COLUMN IF NOT EXISTS anulada_en       TIMESTAMPTZ,
            ADD COLUMN IF NOT EXISTS anulada_por      INTEGER REFERENCES usuarios(id) ON DELETE SET NULL;
    `);
};

export const down = (pgm) => {
    pgm.sql(`
        UPDATE liquidaciones_chofer SET estado = 'pendiente' WHERE estado = 'anulada';
        ALTER TABLE liquidaciones_chofer DROP CONSTRAINT IF EXISTS liquidaciones_chofer_estado_check;
        ALTER TABLE liquidaciones_chofer
            ADD CONSTRAINT liquidaciones_chofer_estado_check
                CHECK (estado IN ('pendiente', 'en_proceso', 'pagada', 'fallida')),
            DROP COLUMN IF EXISTS motivo_anulacion,
            DROP COLUMN IF EXISTS anulada_en,
            DROP COLUMN IF EXISTS anulada_por;
    `);
};
