export const up = pgm => pgm.sql(`
    CREATE TABLE auditoria_financiera (
        id BIGSERIAL PRIMARY KEY,
        fecha TIMESTAMPTZ NOT NULL DEFAULT now(),
        actor_id INTEGER REFERENCES usuarios(id) ON DELETE SET NULL,
        accion TEXT NOT NULL CHECK (accion IN ('reembolso', 'cancelacion', 'archivo', 'devolucion_manual',
            'pago_chofer', 'anulacion_chofer', 'tarifario')),
        codigo TEXT NOT NULL,
        resultado TEXT NOT NULL,
        monto NUMERIC(16,2),
        moneda VARCHAR(3),
        modo TEXT,
        porcentaje_chofer NUMERIC(5,2)
    );
    ALTER TABLE auditoria_financiera ENABLE ROW LEVEL SECURITY;
    CREATE INDEX auditoria_financiera_codigo ON auditoria_financiera (codigo, id DESC);
`);

export const down = pgm => pgm.sql('DROP TABLE auditoria_financiera');
