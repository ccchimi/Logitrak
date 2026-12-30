export const up = pgm => pgm.sql(`
    CREATE TABLE tarifarios (
        version INTEGER PRIMARY KEY CHECK (version > 0),
        minimos JSONB NOT NULL,
        porcentaje_chofer NUMERIC(5,2) NOT NULL CHECK (porcentaje_chofer > 0 AND porcentaje_chofer <= 100),
        motivo VARCHAR(200) NOT NULL,
        autor INTEGER REFERENCES usuarios(id) ON DELETE SET NULL,
        creado_en TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    ALTER TABLE tarifarios ENABLE ROW LEVEL SECURITY;
    ALTER TABLE cotizaciones ADD COLUMN tarifario JSONB;
`);

export const down = pgm => pgm.sql(`
    ALTER TABLE cotizaciones DROP COLUMN tarifario;
    DROP TABLE tarifarios;
`);
