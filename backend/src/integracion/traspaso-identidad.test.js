import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash, randomInt } from 'node:crypto';
import { rm } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { levantarApi, SALTEAR } from './entorno.js';
import { enlaceDeTraspaso } from '../servicios/traspasoIdentidad.js';

const URL_WEB = 'https://ccchimi.github.io/Logitrak/';
const SELFIE = `data:image/jpeg;base64,${Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(200)]).toString('base64')}`;
const pdf417 = (dni, apellido = 'PEREZ', nombre = 'JUAN') => `00123456789@${apellido}@${nombre}@M@${dni}@A@01/01/1990@01/01/2020`;
const dniNuevo = () => String(randomInt(20_000_000, 89_999_999));

describe('enlaceDeTraspaso', () => {
    test('la Web App con el código en la dirección, sin lo que tuviera antes', () => {
        assert.equal(enlaceDeTraspaso('https://ccchimi.github.io/Logitrak/?x=1#arriba', 'abc_-1'), 'https://ccchimi.github.io/Logitrak/?escanear=abc_-1');
    });
});

describe('escaneo del DNI desde el teléfono (pendiente #3, integración)', { skip: SALTEAR }, () => {
    let e;
    const codigosChofer = [];

    before(async () => {
        e = await levantarApi();
    });
    after(async () => {
        for (const c of codigosChofer) {
            await rm(fileURLToPath(new URL(`../../uploads/choferes/${c}`, import.meta.url)), { recursive: true, force: true });
        }
        await e?.cerrar();
    });

    const crear = (s, cuerpo = {}) =>
        e.api('/api/identidad/traspasos', {
            metodo: 'POST',
            token: s.token,
            cuerpo: { nombreCompleto: 'Juan Perez', dni: '30111222', urlBase: URL_WEB, ...cuerpo },
        });
    const estado = (s, id) => e.api(`/api/identidad/traspasos/${id}`, { token: s.token });
    const codigo = (enlace) => new URL(enlace).searchParams.get('escanear');
    const abrir = (token) => e.api(`/api/identidad/traspasos/codigo/${token}`);
    const completar = (token, cuerpo) => e.api(`/api/identidad/traspasos/codigo/${token}`, { metodo: 'POST', cuerpo });

    test('computadora → teléfono → computadora, y el resultado se entrega una sola vez', async () => {
        const s = await e.cuenta('tra.flujo');
        const r = await crear(s);
        assert.equal(r.status, 201, JSON.stringify(r.body));
        const { id, enlace, qr, expiraEn } = r.body.traspaso;
        assert.ok(enlace.startsWith(`${URL_WEB}?escanear=`));
        assert.match(qr, /^data:image\/png;base64,/);
        assert.ok(new Date(expiraEn) > new Date());
        assert.equal((await estado(s, id)).body.traspaso.estado, 'pendiente');

        const token = codigo(enlace);
        const fila = (await e.pool.query('SELECT token_hash FROM traspasos_identidad WHERE id = $1', [id])).rows[0];
        assert.equal(fila.token_hash, createHash('sha256').update(token).digest('hex'), 'se guarda el hash, no el código');

        const abierto = await abrir(token);
        assert.equal(abierto.status, 200);
        assert.deepEqual([abierto.body.traspaso.nombreCompleto, abierto.body.traspaso.dni], ['Juan Perez', '30111222']);
        assert.equal((await estado(s, id)).body.traspaso.estado, 'abierto');

        const enviado = await completar(token, { dniEscaneado: pdf417('30111222'), selfieBase64: SELFIE, dniFrenteBase64: SELFIE, livenessOk: true });
        assert.equal(enviado.status, 200, JSON.stringify(enviado.body));

        const listo = (await estado(s, id)).body.traspaso;
        assert.equal(listo.estado, 'completado');
        assert.deepEqual(listo.resultado, { dniEscaneado: pdf417('30111222'), selfieBase64: SELFIE, dniFrenteBase64: SELFIE, livenessOk: true });

        const despues = (await estado(s, id)).body.traspaso;
        assert.equal(despues.estado, 'usado');
        assert.equal(despues.resultado, undefined, 'el resultado se entrega una sola vez');
        assert.equal((await e.pool.query('SELECT 1 FROM traspasos_identidad_resultado WHERE traspaso_id = $1', [id])).rowCount, 0, 'las fotos se borran de la base');
        assert.equal((await completar(token, { dniEscaneado: pdf417('30111222') })).status, 404, 'el código no se reutiliza');
        assert.equal((await abrir(token)).status, 404);
    });

    test('con el resultado del teléfono, la postulación sale igual que escaneando en la computadora', async () => {
        const s = await e.cuenta('tra.post');
        const dni = dniNuevo();
        const { id, enlace } = (await crear(s, { dni })).body.traspaso;
        await completar(codigo(enlace), { dniEscaneado: pdf417(dni), selfieBase64: SELFIE, livenessOk: true });
        const { resultado } = (await estado(s, id)).body.traspaso;

        const r = await e.http('post', '/api/choferes/postulacion', { token: s.token }).send({
            nombreCompleto: 'Juan Perez',
            email: 'juan.perez@correo.com',
            telefono: '11 5555-0000',
            domicilio: 'Av. Cabildo 2000, CABA',
            dni,
            vehiculoId: 'utilitario',
            escaneoFacialOk: true,
            ...resultado,
        });
        assert.equal(r.status, 201, JSON.stringify(r.body));
        codigosChofer.push(r.body.usuario.chofer.codigo);
    });

    test('pide sesión de cliente y una Web App conocida para el QR', async () => {
        const s = await e.cuenta('tra.valida');
        assert.equal((await e.api('/api/identidad/traspasos', { metodo: 'POST', cuerpo: { nombreCompleto: 'Juan Perez', dni: '30111222', urlBase: URL_WEB } })).status, 401);
        const ajena = await crear(s, { urlBase: 'https://sitio-falso.example/logitrak' });
        assert.equal(ajena.status, 400);
        assert.match(ajena.body.error, /no está permitida/);
        assert.equal((await crear(s, { dni: '12' })).status, 400);

        const admin = await e.conRol('tra.admin', 'admin');
        assert.equal((await crear(admin)).status, 403, 'solo un cliente se postula');
    });

    test('nadie más ve el código de otro, y un código inventado no sirve', async () => {
        const duenio = await e.cuenta('tra.duenio');
        const otro = await e.cuenta('tra.otro');
        const { id } = (await crear(duenio)).body.traspaso;
        assert.equal((await estado(otro, id)).status, 404);
        assert.equal((await e.api(`/api/identidad/traspasos/${id}`, { metodo: 'DELETE', token: otro.token })).status, 404);
        assert.equal((await abrir('inventado')).status, 404);
        assert.equal((await completar('inventado', { dniEscaneado: pdf417('30111222') })).status, 404);
    });

    test('un código nuevo cancela el anterior, y cancelar lo deja sin uso', async () => {
        const s = await e.cuenta('tra.nuevo');
        const primero = (await crear(s)).body.traspaso;
        const segundo = (await crear(s)).body.traspaso;
        assert.equal((await estado(s, primero.id)).body.traspaso.estado, 'cancelado');
        assert.equal((await abrir(codigo(primero.enlace))).status, 404);

        assert.equal((await e.api(`/api/identidad/traspasos/${segundo.id}`, { metodo: 'DELETE', token: s.token })).status, 200);
        assert.equal((await abrir(codigo(segundo.enlace))).status, 404);
    });

    test('al vencer, el código no sirve, la computadora ve "vencido" y la limpieza borra las fotos', async () => {
        const s = await e.cuenta('tra.vence');
        const { id, enlace } = (await crear(s)).body.traspaso;
        await completar(codigo(enlace), { dniEscaneado: pdf417('30111222'), selfieBase64: SELFIE });
        await e.pool.query(`UPDATE traspasos_identidad SET expira_en = now() - interval '1 minute' WHERE id = $1`, [id]);

        assert.equal((await estado(s, id)).body.traspaso.estado, 'vencido');
        const { aplicarRetencion } = await import('../servicios/retencion.js');
        await aplicarRetencion(e.pool, { env: {}, borrarEnStorage: async () => [] });
        assert.equal((await e.pool.query('SELECT 1 FROM traspasos_identidad_resultado WHERE traspaso_id = $1', [id])).rowCount, 0);

        await e.pool.query(`UPDATE traspasos_identidad SET expira_en = now() - interval '2 days' WHERE id = $1`, [id]);
        const r = await aplicarRetencion(e.pool, { env: {}, borrarEnStorage: async () => [] });
        assert.ok(r.traspasosBorrados >= 1);
        assert.equal((await estado(s, id)).status, 404);
    });
});
