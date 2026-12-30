export const up = pgm => pgm.sql(`
    ALTER TABLE choferes ADD COLUMN disponible_hasta TIMESTAMPTZ;
    CREATE INDEX choferes_disponible_hasta ON choferes (disponible_hasta)
        WHERE disponible_hasta IS NOT NULL;
`);
export const down = pgm => pgm.sql('ALTER TABLE choferes DROP COLUMN disponible_hasta');
