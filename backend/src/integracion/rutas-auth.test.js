import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { ACEPTA_TERMINOS, levantarApi, SALTEAR } from './entorno.js';

describe('/api/auth (integración)', { skip: SALTEAR }, () => {
    let e;
    const nuevoUsuario = (p) => `${p}.${randomBytes(3).toString('hex')}`.slice(0, 20);

    before(async () => {
        e = await levantarApi();
    });
    after(() => e?.cerrar());

    const registrar = (usuario, extra = {}) =>
        e.http('post', '/api/auth/registro').send({
            nombreCompleto: 'Persona de Prueba',
            usuario,
            contrasena: e.clave,
            confirmacion: e.clave,
            ...ACEPTA_TERMINOS,
            ...extra,
        });

    describe('POST /registro', () => {
        test('crea la cuenta siempre como cliente, aunque pida otro rol', async () => {
            const usuario = nuevoUsuario('reg.ok');
            const r = await registrar(usuario, { rol: 'admin' });
            assert.equal(r.status, 201);
            assert.equal(r.body.exito, true);
            const fila = (await e.pool.query('SELECT rol, contrasena_hash FROM usuarios WHERE usuario = $1', [usuario])).rows[0];
            assert.equal(fila.rol, 'cliente');
            assert.notEqual(fila.contrasena_hash, e.clave, 'la contraseña se guarda hasheada');
            assert.match(fila.contrasena_hash, /^\$2[aby]\$/);
        });

        test('guarda qué versión de los términos aceptó y cuándo', async () => {
            const usuario = nuevoUsuario('reg.term');
            assert.equal((await registrar(usuario)).status, 201);
            const fila = (await e.pool.query(
                'SELECT terminos_version, terminos_aceptados_en FROM usuarios WHERE usuario = $1',
                [usuario]
            )).rows[0];
            assert.equal(fila.terminos_version, ACEPTA_TERMINOS.versionTerminos);
            assert.ok(fila.terminos_aceptados_en instanceof Date);
        });

        test('sin aceptar los términos no crea la cuenta', async () => {
            for (const extra of [{ aceptaTerminos: false }, { aceptaTerminos: undefined }, { versionTerminos: 'cualquiera' }]) {
                const usuario = nuevoUsuario('reg.noac');
                const r = await registrar(usuario, extra);
                assert.equal(r.status, 400, JSON.stringify(extra));
                assert.match(JSON.stringify(r.body), /aceptar los términos/);
                const { rowCount } = await e.pool.query('SELECT 1 FROM usuarios WHERE usuario = $1', [usuario]);
                assert.equal(rowCount, 0);
            }
        });

        test('usuario repetido: 409', async () => {
            const usuario = nuevoUsuario('reg.dup');
            assert.equal((await registrar(usuario)).status, 201);
            assert.equal((await registrar(usuario)).status, 409);
        });

        test('datos inválidos: 400 con el detalle por campo', async () => {
            const r = await registrar(nuevoUsuario('reg.mal'), { confirmacion: 'otra-cosa' });
            assert.equal(r.status, 400);
            assert.equal(r.body.status, 'fail');
            assert.ok(Array.isArray(r.body.errors) && r.body.errors.length > 0);
            assert.equal((await e.http('post', '/api/auth/registro').send({})).status, 400);
        });
    });

    describe('GET /existe/:usuario', () => {
        test('dice si el usuario está tomado', async () => {
            const usuario = nuevoUsuario('reg.ex');
            await registrar(usuario);
            assert.equal((await e.http('get', `/api/auth/existe/${usuario}`)).body.existe, true);
            assert.equal((await e.http('get', `/api/auth/existe/${nuevoUsuario('nadie')}`)).body.existe, false);
        });
    });

    describe('POST /login', () => {
        test('con la contraseña correcta devuelve sesión, usuario y permisos; queda auditado', async () => {
            const s = await e.cuenta('log.ok');
            const r = await e.http('post', '/api/auth/login').send({ usuario: s.usuario, contrasena: e.clave });
            assert.equal(r.status, 200);
            assert.ok(r.body.token && r.body.refreshToken);
            assert.equal(r.body.usuario.usuario, s.usuario);
            assert.deepEqual(r.body.usuario.permisos, []);
            assert.equal(r.body.usuario.contrasena_hash, undefined, 'nunca devuelve el hash');
            const aud = await e.pool.query('SELECT exito FROM auditoria_accesos WHERE usuario = $1 ORDER BY id DESC LIMIT 1', [s.usuario]);
            assert.equal(aud.rows[0].exito, true);
        });

        test('contraseña incorrecta o usuario inexistente: 401 con el mismo mensaje', async () => {
            const s = await e.cuenta('log.mal');
            const malaClave = await e.http('post', '/api/auth/login').send({ usuario: s.usuario, contrasena: 'incorrecta-123' });
            const inexistente = await e.http('post', '/api/auth/login').send({ usuario: nuevoUsuario('nadie'), contrasena: 'incorrecta-123' });
            assert.equal(malaClave.status, 401);
            assert.equal(inexistente.status, 401);
            assert.equal(malaClave.body.error, inexistente.body.error, 'no revela si el usuario existe');
            const aud = await e.pool.query('SELECT exito FROM auditoria_accesos WHERE usuario = $1 ORDER BY id DESC LIMIT 1', [s.usuario]);
            assert.equal(aud.rows[0].exito, false);
        });

        test('sin datos: 400', async () => {
            assert.equal((await e.http('post', '/api/auth/login').send({})).status, 400);
        });

        test('modo "verificar": confirma la contraseña sin abrir otra sesión', async () => {
            const s = await e.cuenta('log.ver');
            const antes = Number((await e.pool.query('SELECT count(*) FROM sesiones WHERE usuario_id = $1', [s.perfil.id])).rows[0].count);
            const r = await e.http('post', '/api/auth/login', { appNueva: false })
                .set('X-Logitrak-Sesion', 'verificar')
                .send({ usuario: s.usuario, contrasena: e.clave });
            assert.equal(r.status, 200);
            assert.equal(r.body.token, undefined);
            const despues = Number((await e.pool.query('SELECT count(*) FROM sesiones WHERE usuario_id = $1', [s.perfil.id])).rows[0].count);
            assert.equal(despues, antes);
        });

        test('después de 10 intentos desde la misma IP responde 429', async () => {
            const ip = `203.0.113.${Math.floor(Math.random() * 200) + 1}`;
            let ultimo;
            for (let i = 0; i < 11; i++) {
                ultimo = await e.http('post', '/api/auth/login').set('X-Forwarded-For', ip).send({ usuario: 'quien', contrasena: 'cualquiera' });
            }
            assert.equal(ultimo.status, 429);
        });
    });

    describe('POST /terminos', () => {
        test('una cuenta sin versión aceptada acepta la vigente y el perfil la informa', async () => {
            const s = await e.cuenta('term.vieja');
            await e.pool.query('UPDATE usuarios SET terminos_version = NULL, terminos_aceptados_en = NULL WHERE usuario = $1', [s.usuario]);
            const antes = await e.api('/api/auth/perfil', { token: s.token });
            assert.equal(antes.body.usuario.terminosVersion, null);

            const r = await e.api('/api/auth/terminos', {
                metodo: 'POST',
                token: s.token,
                cuerpo: { aceptaTerminos: true, versionTerminos: '2027-01-10' },
            });
            assert.equal(r.status, 200, JSON.stringify(r.body));
            assert.equal(r.body.usuario.terminosVersion, '2027-01-10');
            const fila = (await e.pool.query('SELECT terminos_aceptados_en FROM usuarios WHERE usuario = $1', [s.usuario])).rows[0];
            assert.ok(fila.terminos_aceptados_en instanceof Date);
        });

        test('sin sesión o sin aceptar no cambia nada', async () => {
            const s = await e.cuenta('term.no');
            assert.equal((await e.api('/api/auth/terminos', { metodo: 'POST', cuerpo: ACEPTA_TERMINOS })).status, 401);
            const r = await e.api('/api/auth/terminos', {
                metodo: 'POST',
                token: s.token,
                cuerpo: { aceptaTerminos: false, versionTerminos: '2027-01-10' },
            });
            assert.equal(r.status, 400);
        });

        test('el login devuelve la versión aceptada al registrarse', async () => {
            const s = await e.cuenta('term.login');
            assert.equal(s.perfil.terminosVersion, ACEPTA_TERMINOS.versionTerminos);
        });
    });

    describe('GET /perfil', () => {
        test('con sesión devuelve los datos; sin sesión, 401', async () => {
            const s = await e.cuenta('per.ok');
            const r = await e.http('get', '/api/auth/perfil', { token: s.token });
            assert.equal(r.status, 200);
            assert.equal(r.body.usuario.usuario, s.usuario);
            assert.equal((await e.http('get', '/api/auth/perfil')).status, 401);
            assert.equal((await e.http('get', '/api/auth/perfil', { token: 'no.es.un.token' })).body.codigo, 'token_invalido');
        });
    });

    describe('POST /recuperar', () => {
        test('no cambia la contraseña: deja el pedido a soporte', async () => {
            const s = await e.cuenta('rec.ok');
            const r = await e.http('post', '/api/auth/recuperar').send({ usuario: s.usuario, contacto: 'ana@mail.com' });
            assert.equal(r.status, 200);
            assert.equal((await e.http('post', '/api/auth/login').send({ usuario: s.usuario, contrasena: e.clave })).status, 200, 'la contraseña sigue igual');
        });

        test('la respuesta no revela si el usuario existe; sin contacto: 400', async () => {
            const s = await e.cuenta('rec.mal');
            const existe = await e.http('post', '/api/auth/recuperar').send({ usuario: s.usuario, contacto: '11 5555 1234' });
            const noExiste = await e.http('post', '/api/auth/recuperar').send({ usuario: nuevoUsuario('nadie'), contacto: '11 5555 1234' });
            assert.deepEqual(noExiste.status, existe.status);
            assert.deepEqual(noExiste.body, existe.body);
            assert.equal((await e.http('post', '/api/auth/recuperar').send({ usuario: s.usuario })).status, 400);
        });
    });

    describe('POST /refresh y /logout', () => {
        test('renovar rota el token y cerrar sesión lo invalida', async () => {
            const s = await e.cuenta('ses.rt');
            const r = await e.http('post', '/api/auth/refresh').send({ refreshToken: s.refreshToken });
            assert.equal(r.status, 200);
            assert.notEqual(r.body.refreshToken, s.refreshToken);
            assert.equal((await e.http('post', '/api/auth/logout').send({ refreshToken: r.body.refreshToken })).status, 200);
            assert.equal((await e.http('post', '/api/auth/refresh').send({ refreshToken: r.body.refreshToken })).status, 401);
        });
    });
});
