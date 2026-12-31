import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { rm } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { levantarApi, SALTEAR } from './entorno.js';

const FOTO = `data:image/jpeg;base64,${Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(300)]).toString('base64')}`;
// Números inventados que cumplen los dígitos verificadores (no son cuentas reales).
const CBU_PRUEBA = '0170099240000012345672';
const CUIT_PRUEBA = '20123456786';

describe('cobros de los choferes (integración)', { skip: SALTEAR }, () => {
    let e;
    let liquidaciones;
    let admin;
    const codigos = [];

    before(async () => {
        e = await levantarApi();
        liquidaciones = await import('../servicios/pagos/liquidaciones.js');
        admin = await e.conRol('cob.admin', 'admin');
    });

    after(async () => {
        for (const c of codigos) {
            await rm(fileURLToPath(new URL(`../../uploads/entregas/${c}`, import.meta.url)), { recursive: true, force: true });
        }
        await e?.cerrar();
    });

    let n = 0;
    async function viajeEntregado() {
        n += 1;
        const cliente = await e.cuenta(`cob.cli${n}`);
        const chofer = await e.cuenta(`cob.ch${n}`);
        const id = chofer.perfil.id;
        await e.pool.query(`UPDATE usuarios SET rol = 'chofer' WHERE id = $1`, [id]);
        await e.pool.query(
            `INSERT INTO choferes (codigo, usuario_id, nombre_completo, email, telefono, domicilio, dni, vehiculo_id)
             VALUES ($1, $2, 'Chofer Cobros', 'c@mail.com', '1155550000', 'Calle 1', $3, 'moto')`,
            [`CH-C${id}`, id, String(71000000 + id)]
        );
        const token = (await e.api('/api/auth/login', { metodo: 'POST', cuerpo: { usuario: chofer.usuario, contrasena: e.clave } })).body.token;
        const envio = await e.crearEnvio(cliente);
        const tomado = await e.api(`/api/asignaciones/${envio.codigo}/tomar`, { metodo: 'POST', token });
        assert.equal(tomado.status, 201, JSON.stringify(tomado.body));
        codigos.push(envio.codigo);
        const pin = (await e.api(`/api/envios/${envio.codigo}`, { token: cliente.token })).body.entrega.pin;
        const fin = await e.api(`/api/asignaciones/${tomado.body.asignacion.codigo}/completar`, {
            metodo: 'POST',
            token,
            cuerpo: { pin, foto: FOTO },
        });
        assert.equal(fin.status, 200, JSON.stringify(fin.body));
        return { token, envio, asignacion: tomado.body.asignacion, choferId: id };
    }

    const cuentaCobro = (token, cuerpo) => e.api('/api/cobros/cuenta', { metodo: 'PUT', token, cuerpo });
    const misLiquidaciones = (token) => e.api('/api/cobros/liquidaciones', { token });

    test('al entregar se registra lo que le corresponde al chofer: la tarifa menos la comisión', async () => {
        const v = await viajeEntregado();
        const r = await misLiquidaciones(v.token);
        assert.equal(r.status, 200);
        assert.equal(r.body.liquidaciones.length, 1);
        const l = r.body.liquidaciones[0];
        assert.match(l.codigo, /^LIQ-\d{4}-\d{6}$/);
        assert.equal(l.envioCodigo, v.envio.codigo);
        assert.equal(l.monto, v.asignacion.pagoChofer);
        assert.equal(l.comision, l.tarifa - l.monto);
        assert.ok(l.comision > 0, 'Logitrak se queda con la comisión');
        assert.equal(l.estado, 'pendiente');
        assert.equal(r.body.totales.porCobrar, l.monto);
        assert.equal(r.body.esperaHoras, 72);
        assert.ok(new Date(l.disponibleEn) > new Date(Date.now() + 71 * 3600_000), 'se paga después del plazo de reclamo');

        assert.equal(await liquidaciones.generarLiquidaciones(e.pool), 0, 'no se duplica');
    });

    test('la cuenta de cobro valida el CBU/CVU y el CUIT con sus dígitos verificadores', async () => {
        const v = await viajeEntregado();
        assert.equal((await cuentaCobro(v.token, { titular: 'Chofer Cobros', cuit: CUIT_PRUEBA, cbuCvu: '123' })).status, 400);
        const cbuMal = CBU_PRUEBA.slice(0, 21) + ((Number(CBU_PRUEBA[21]) + 1) % 10);
        assert.equal((await cuentaCobro(v.token, { titular: 'Chofer Cobros', cuit: CUIT_PRUEBA, cbuCvu: cbuMal })).status, 400);
        assert.equal((await cuentaCobro(v.token, { titular: 'Chofer Cobros', cuit: '20123456781', cbuCvu: CBU_PRUEBA })).status, 400);

        const ok = await cuentaCobro(v.token, { titular: 'Chofer Cobros', cuit: '20-12345678-6', cbuCvu: '0170099 2 40000012345672' });
        assert.equal(ok.status, 200, JSON.stringify(ok.body));
        assert.deepEqual(
            { cuit: ok.body.cuenta.cuit, cbu: ok.body.cuenta.cbuCvu, tipo: ok.body.cuenta.tipo },
            { cuit: CUIT_PRUEBA, cbu: CBU_PRUEBA, tipo: 'CBU' }
        );
        assert.equal((await e.api('/api/cobros/cuenta', { token: v.token })).body.cuenta.titular, 'Chofer Cobros');
        const cliente = await e.cuenta('cob.curioso');
        assert.equal((await e.api('/api/cobros/cuenta', { token: cliente.token })).status, 403, 'solo choferes');
    });

    test('con un proveedor configurado, el trabajo transfiere las disponibles a la cuenta del chofer', async () => {
        const v = await viajeEntregado();
        await cuentaCobro(v.token, { titular: 'Chofer Cobros', cuit: CUIT_PRUEBA, cbuCvu: CBU_PRUEBA });
        const { codigo } = (await misLiquidaciones(v.token)).body.liquidaciones[0];
        const id = (await e.pool.query('SELECT id FROM liquidaciones_chofer WHERE codigo = $1', [codigo])).rows[0].id;

        assert.ok(!(await liquidaciones.liquidacionesParaPagar(e.pool)).includes(id), 'antes de las 72 h no se paga');
        await e.pool.query(`UPDATE liquidaciones_chofer SET disponible_en = now() - interval '1 minute' WHERE id = $1`, [id]);
        assert.ok((await liquidaciones.liquidacionesParaPagar(e.pool)).includes(id));
        assert.deepEqual(await liquidaciones.liquidacionesParaTransferir(e.pool, { env: {} }), [], 'con el proveedor manual el barrido no encola nada');
        assert.ok((await liquidaciones.liquidacionesParaTransferir(e.pool, { env: { PAGOS_CHOFERES_PROVEEDOR: 'simulado' } })).includes(id));

        assert.equal(await liquidaciones.pagarLiquidacion(e.pool, id, { env: {} }), 'manual', 'sin proveedor no transfiere');

        const enviadas = [];
        const proveedores = {
            prueba: {
                transferir: async (datos) => {
                    enviadas.push(datos);
                    return { referencia: 'OP-123' };
                },
            },
            ...liquidaciones.PROVEEDORES,
        };
        // El proveedor de prueba se elige como "simulado" para usar la ruta real del código.
        proveedores.simulado = proveedores.prueba;
        const r = await liquidaciones.pagarLiquidacion(e.pool, id, { env: { PAGOS_CHOFERES_PROVEEDOR: 'simulado' }, proveedores });
        assert.equal(r, 'pagada');
        assert.equal(enviadas.length, 1);
        assert.deepEqual(
            { cbu: enviadas[0].cbuCvu, cuit: enviadas[0].cuit, codigo: enviadas[0].codigo },
            { cbu: CBU_PRUEBA, cuit: CUIT_PRUEBA, codigo }
        );

        const pagada = (await misLiquidaciones(v.token)).body;
        assert.equal(pagada.liquidaciones[0].estado, 'pagada');
        assert.equal(pagada.liquidaciones[0].cuenta, '…5672', 'al chofer se le muestra la cuenta abreviada');
        assert.equal(pagada.totales.porCobrar, 0);
        assert.equal(await liquidaciones.pagarLiquidacion(e.pool, id, { env: { PAGOS_CHOFERES_PROVEEDOR: 'simulado' }, proveedores }), 'omitida', 'no se paga dos veces');
    });

    test('con un reclamo abierto por el envío, el pago espera a que soporte lo resuelva', async () => {
        const v = await viajeEntregado();
        await cuentaCobro(v.token, { titular: 'Chofer Cobros', cuit: CUIT_PRUEBA, cbuCvu: CBU_PRUEBA });
        const fila = (await e.pool.query(
            'SELECT l.id, l.envio_id FROM liquidaciones_chofer l JOIN choferes c ON c.id = l.chofer_id WHERE c.usuario_id = $1',
            [v.choferId]
        )).rows[0];
        await e.pool.query(`UPDATE liquidaciones_chofer SET disponible_en = now() - interval '1 minute' WHERE id = $1`, [fila.id]);
        const cliente = (await e.pool.query('SELECT cliente_id FROM envios WHERE id = $1', [fila.envio_id])).rows[0].cliente_id;
        const ticket = (await e.pool.query(
            `INSERT INTO soporte_tickets (usuario_id, envio_id, asunto, categoria, estado)
             VALUES ($1, $2, 'Llegó roto', 'envio_danado', 'escalado') RETURNING id`,
            [cliente, fila.envio_id]
        )).rows[0].id;
        assert.ok(!(await liquidaciones.liquidacionesParaPagar(e.pool)).includes(fila.id), 'con el reclamo abierto no se paga');
        await e.pool.query(`UPDATE soporte_tickets SET estado = 'resuelto' WHERE id = $1`, [ticket]);
        assert.ok((await liquidaciones.liquidacionesParaPagar(e.pool)).includes(fila.id), 'resuelto, se paga');
    });

    test('si el proveedor falla queda "fallida" para reintentar; el simulado nunca corre en producción', async () => {
        const v = await viajeEntregado();
        await cuentaCobro(v.token, { titular: 'Chofer Cobros', cuit: CUIT_PRUEBA, cbuCvu: CBU_PRUEBA });
        const fila = (await e.pool.query('SELECT l.id FROM liquidaciones_chofer l JOIN choferes c ON c.id = l.chofer_id WHERE c.usuario_id = $1', [v.choferId])).rows[0];
        const falla = { simulado: { transferir: async () => { throw new Error('Banco caído'); } } };
        assert.equal(await liquidaciones.pagarLiquidacion(e.pool, fila.id, { env: { PAGOS_CHOFERES_PROVEEDOR: 'simulado' }, proveedores: falla }), 'fallida');
        const l = (await e.pool.query('SELECT estado, intentos, error FROM liquidaciones_chofer WHERE id = $1', [fila.id])).rows[0];
        assert.deepEqual(l, { estado: 'fallida', intentos: 1, error: 'Banco caído' });

        assert.equal(liquidaciones.configuracionPagos({ PAGOS_CHOFERES_PROVEEDOR: 'simulado', ENTORNO: 'produccion' }).proveedor, 'manual');
        assert.equal(liquidaciones.configuracionPagos({ PAGOS_CHOFERES_PROVEEDOR: 'otro' }).proveedor, 'manual');
    });

    test('sin proveedor, el admin las ve con la cuenta completa y las marca pagadas a mano', async () => {
        const v = await viajeEntregado();
        await cuentaCobro(v.token, { titular: 'Chofer Cobros', cuit: CUIT_PRUEBA, cbuCvu: CBU_PRUEBA });
        const { codigo } = (await misLiquidaciones(v.token)).body.liquidaciones[0];

        assert.equal((await e.api('/api/cobros/admin/liquidaciones', { token: v.token })).status, 403);
        const lista = await e.api('/api/cobros/admin/liquidaciones', { token: admin.token });
        assert.equal(lista.status, 200);
        assert.equal(lista.body.proveedor, 'manual');
        const item = lista.body.liquidaciones.find((l) => l.codigo === codigo);
        assert.equal(item.cuentaCobro.cbuCvu, CBU_PRUEBA);
        assert.equal(item.choferNombre, 'Chofer Cobros');

        const pagar = (cuerpo) => e.api(`/api/cobros/admin/liquidaciones/${codigo}/pagada`, { metodo: 'POST', token: admin.token, cuerpo });
        assert.equal((await pagar({})).status, 400, 'pide el número de operación');
        assert.equal((await pagar({ referencia: 'Transferencia 998877' })).status, 200);
        assert.equal((await pagar({ referencia: 'Otra vez' })).status, 409, 'no se marca dos veces');
        const registro = await e.pool.query('SELECT actor_id, accion FROM auditoria_financiera WHERE codigo = $1 AND actor_id = $2', [codigo, admin.perfil.id]);
        assert.deepEqual(registro.rows, [{ actor_id: admin.perfil.id, accion: 'pago_chofer' }]);
        const despues = (await misLiquidaciones(v.token)).body.liquidaciones[0];
        assert.deepEqual({ estado: despues.estado, referencia: despues.referencia }, { estado: 'pagada', referencia: 'Transferencia 998877' });
    });

    test('el admin anula con un motivo una liquidación que no corresponde pagar, y no vuelve a generarse', async () => {
        const v = await viajeEntregado();
        await cuentaCobro(v.token, { titular: 'Chofer Cobros', cuit: CUIT_PRUEBA, cbuCvu: CBU_PRUEBA });
        const { codigo } = (await misLiquidaciones(v.token)).body.liquidaciones[0];
        const anular = (cuerpo, token = admin.token) =>
            e.api(`/api/cobros/admin/liquidaciones/${codigo}/anular`, { metodo: 'POST', token, cuerpo });

        assert.equal((await anular({ motivo: 'Dato de prueba' }, v.token)).status, 403, 'solo el admin');
        assert.equal((await anular({ motivo: 'no' })).status, 400, 'pide un motivo');
        assert.equal((await anular({ motivo: 'Dato de prueba de la tesis' })).status, 200);
        assert.equal((await anular({ motivo: 'Dato de prueba de la tesis' })).status, 409, 'no se anula dos veces');
        const registro = await e.pool.query('SELECT actor_id, accion FROM auditoria_financiera WHERE codigo = $1 AND actor_id = $2', [codigo, admin.perfil.id]);
        assert.deepEqual(registro.rows, [{ actor_id: admin.perfil.id, accion: 'anulacion_chofer' }]);

        await liquidaciones.generarLiquidaciones(e.pool);
        const propias = (await misLiquidaciones(v.token)).body;
        assert.equal(propias.liquidaciones.length, 1, 'el barrido no la regenera');
        assert.deepEqual(
            { estado: propias.liquidaciones[0].estado, motivo: propias.liquidaciones[0].motivoAnulacion },
            { estado: 'anulada', motivo: 'Dato de prueba de la tesis' }
        );
        assert.equal(propias.totales.porCobrar, 0, 'no suma en lo que tiene por cobrar');

        const id = (await e.pool.query('SELECT id FROM liquidaciones_chofer WHERE codigo = $1', [codigo])).rows[0].id;
        await e.pool.query(`UPDATE liquidaciones_chofer SET disponible_en = now() - interval '1 minute' WHERE id = $1`, [id]);
        assert.ok(!(await liquidaciones.liquidacionesParaPagar(e.pool)).includes(id), 'anulada no se paga');

        const porPagar = await e.api('/api/cobros/admin/liquidaciones', { token: admin.token });
        assert.ok(!porPagar.body.liquidaciones.some((l) => l.codigo === codigo), 'sale de las pendientes del panel');
        const anuladas = await e.api('/api/cobros/admin/liquidaciones?estado=anulada', { token: admin.token });
        assert.ok(anuladas.body.liquidaciones.some((l) => l.codigo === codigo));
    });

    test('con cobros pendientes el chofer no puede eliminar la cuenta', async () => {
        const v = await viajeEntregado();
        await cuentaCobro(v.token, { titular: 'Chofer Cobros', cuit: CUIT_PRUEBA, cbuCvu: CBU_PRUEBA });
        const borrar = await e.api('/api/perfil/eliminar-cuenta', { metodo: 'POST', token: v.token, cuerpo: { contrasena: e.clave } });
        assert.equal(borrar.status, 409);
        assert.match(borrar.body.error, /cobros pendientes/);
    });
});
