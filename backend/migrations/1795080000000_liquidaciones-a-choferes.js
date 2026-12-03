// Pago a los choferes (pendiente #22). El cliente le paga a Logitrak antes de
// que haya chofer; después de cada entrega se registra lo que le corresponde
// al chofer (la tarifa menos la comisión) y se le transfiere a la cuenta
// bancaria que cargó: automáticamente si hay un proveedor de transferencias
// configurado, o a mano desde el panel mientras tanto.
export const up = (pgm) => {
    pgm.sql(`
        CREATE TABLE IF NOT EXISTS cuentas_cobro_chofer (
            chofer_id      INTEGER      PRIMARY KEY REFERENCES choferes(id) ON DELETE CASCADE,
            titular        VARCHAR(120) NOT NULL,
            cuit           CHAR(11)     NOT NULL,
            cbu_cvu        CHAR(22)     NOT NULL,
            creado_en      TIMESTAMPTZ  NOT NULL DEFAULT now(),
            actualizado_en TIMESTAMPTZ  NOT NULL DEFAULT now()
        );
        ALTER TABLE cuentas_cobro_chofer ENABLE ROW LEVEL SECURITY;

        CREATE SEQUENCE IF NOT EXISTS liquidaciones_codigo_seq;
        CREATE TABLE IF NOT EXISTS liquidaciones_chofer (
            id             SERIAL PRIMARY KEY,
            codigo         VARCHAR(24)   UNIQUE NOT NULL
                           DEFAULT ('LIQ-' || to_char(now(), 'YYYY') || '-'
                                    || lpad(nextval('liquidaciones_codigo_seq')::text, 6, '0')),
            chofer_id      INTEGER       NOT NULL REFERENCES choferes(id) ON DELETE CASCADE,
            asignacion_id  INTEGER       UNIQUE REFERENCES asignaciones(id) ON DELETE SET NULL,
            envio_id       INTEGER       REFERENCES envios(id) ON DELETE SET NULL,
            tarifa         NUMERIC(14,2) NOT NULL,
            monto          NUMERIC(14,2) NOT NULL CHECK (monto >= 0),
            comision       NUMERIC(14,2) NOT NULL,
            estado         VARCHAR(12)   NOT NULL DEFAULT 'pendiente'
                           CHECK (estado IN ('pendiente', 'en_proceso', 'pagada', 'fallida')),
            proveedor      VARCHAR(20),
            referencia     VARCHAR(120),
            intentos       INTEGER       NOT NULL DEFAULT 0,
            error          VARCHAR(300),
            cbu_cvu        CHAR(22),
            disponible_en  TIMESTAMPTZ   NOT NULL,
            creado_en      TIMESTAMPTZ   NOT NULL DEFAULT now(),
            pagado_en      TIMESTAMPTZ,
            pagado_por     INTEGER       REFERENCES usuarios(id) ON DELETE SET NULL
        );
        CREATE INDEX IF NOT EXISTS idx_liquidaciones_por_pagar
            ON liquidaciones_chofer (disponible_en) WHERE estado IN ('pendiente', 'fallida');
        CREATE INDEX IF NOT EXISTS idx_liquidaciones_chofer ON liquidaciones_chofer (chofer_id, creado_en DESC);
        ALTER TABLE liquidaciones_chofer ENABLE ROW LEVEL SECURITY;
    `);
};

export const down = (pgm) => {
    pgm.sql(`
        DROP TABLE IF EXISTS liquidaciones_chofer;
        DROP SEQUENCE IF EXISTS liquidaciones_codigo_seq;
        DROP TABLE IF EXISTS cuentas_cobro_chofer;
    `);
};
