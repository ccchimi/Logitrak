import { test } from 'node:test';
import assert from 'node:assert/strict';
import { disponibilidad } from './disponibilidad.js';

const activo = { DISPONIBILIDAD_PREPAGO: 'true' };
const ficha = documentos => ({ documentos, documentacion_obligatoria: false });
const db = (...rows) => ({ query: async () => ({ rows }) });

test('sin activar no bloquea ni consulta presencia', async () => {
    assert.equal(await disponibilidad(null, 1, {}), null);
});

test('excluye fichas incompletas, vencidas o rechazadas y acepta una habilitada', async () => {
    const incompleta = { documentos: [], documentacion_obligatoria: true };
    const vencida = ficha([{ tipo: 'licencia', estado: 'aprobado', vence_en: '2020-01-01' }]);
    const rechazada = ficha([{ tipo: 'licencia', estado: 'rechazado' }]);
    assert.equal(await disponibilidad(db(incompleta, vencida, rechazada), 1, activo), false);
    assert.equal(await disponibilidad(db(incompleta, ficha([])), 1, activo), true);
});
