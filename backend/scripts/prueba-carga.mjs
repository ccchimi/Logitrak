// Prueba de carga y concurrencia de la API (RNF06): muchos usuarios a la vez
// sin pasar los 3 s de RNF02. Sin dependencias: usa fetch.
//
// Uso (con la API corriendo contra una base local, nunca producción):
//   node scripts/prueba-carga.mjs http://localhost:4100 [usuarios] [segundos]
//
// Crea `usuarios` cuentas de cliente, cada una con un envío, y durante
// `segundos` cada usuario repite lo que hace la app al abrir la pantalla de
// inicio: consultar su perfil y su lista de envíos. Aparte mide el ingreso
// (bcrypt, lo más caro por CPU) y la cotización. Informa por escenario la
// cantidad de pedidos, los errores y los percentiles de tiempo.
import { randomBytes, randomInt } from 'node:crypto';

const [base = 'http://localhost:4100', usuariosTxt = '50', segundosTxt = '30'] = process.argv.slice(2);
const USUARIOS = Number(usuariosTxt);
const SEGUNDOS = Number(segundosTxt);
const LIMITE_RNF02_MS = 3000;

if (!/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(base) && !process.env.PERMITIR_CARGA_REMOTA) {
    console.error('Solo contra una API local. Para otra (por ejemplo staging), definí PERMITIR_CARGA_REMOTA=1.');
    process.exit(2);
}

// Cada pedido sale de una IP distinta para no chocar con los límites por IP,
// que en la vida real reparten a usuarios de redes diferentes.
const ip = () => `198.18.${randomInt(250)}.${randomInt(1, 251)}`;
const CLAVE = 'prueba-de-carga-1234';

async function pedir(metodo, ruta, { token, cuerpo } = {}) {
    const inicio = performance.now();
    try {
        const r = await fetch(base + ruta, {
            method: metodo,
            headers: {
                'Content-Type': 'application/json',
                'X-Forwarded-For': ip(),
                'X-Logitrak-Sesion': 'refresh',
                ...(token ? { Authorization: `Bearer ${token}` } : {}),
            },
            body: cuerpo ? JSON.stringify(cuerpo) : undefined,
        });
        const body = await r.json().catch(() => ({}));
        return { ok: r.ok, status: r.status, ms: performance.now() - inicio, body };
    } catch (e) {
        return { ok: false, status: 0, ms: performance.now() - inicio, body: { error: String(e) } };
    }
}

const percentil = (ordenados, p) => ordenados[Math.min(ordenados.length - 1, Math.floor((p / 100) * ordenados.length))] ?? 0;

function resumen(nombre, resultados, segundos) {
    const ms = resultados.map((r) => r.ms).sort((a, b) => a - b);
    const errores = resultados.filter((r) => !r.ok);
    const codigos = [...new Set(errores.map((r) => r.status))].join(', ');
    const fila = {
        escenario: nombre,
        pedidos: resultados.length,
        'por segundo': segundos ? Math.round(resultados.length / segundos) : '-',
        errores: errores.length + (codigos ? ` (${codigos})` : ''),
        'p50 ms': Math.round(percentil(ms, 50)),
        'p95 ms': Math.round(percentil(ms, 95)),
        'máx ms': Math.round(ms.at(-1) ?? 0),
        'cumple 3 s': percentil(ms, 95) <= LIMITE_RNF02_MS ? 'sí' : 'NO',
    };
    return fila;
}

async function enLotes(cantidad, concurrencia, tarea) {
    const resultados = [];
    let siguiente = 0;
    await Promise.all(
        Array.from({ length: concurrencia }, async () => {
            while (siguiente < cantidad) {
                const i = siguiente++;
                resultados[i] = await tarea(i);
            }
        })
    );
    return resultados;
}

async function crearUsuario(i) {
    const usuario = `carga.${i}.${randomBytes(2).toString('hex')}`.slice(0, 20);
    const alta = await pedir('POST', '/api/auth/registro', {
        cuerpo: {
            nombreCompleto: 'Usuario de Carga',
            usuario,
            contrasena: CLAVE,
            confirmacion: CLAVE,
            aceptaTerminos: true,
            versionTerminos: '2026-12-15',
        },
    });
    if (alta.status !== 201) throw new Error(`registro: ${alta.status} ${JSON.stringify(alta.body)}`);
    const login = await pedir('POST', '/api/auth/login', { cuerpo: { usuario, contrasena: CLAVE } });
    if (!login.ok) throw new Error(`login: ${login.status} ${JSON.stringify(login.body)}`);
    return { usuario, token: login.body.token };
}

const cotizacion = (s) =>
    pedir('POST', '/api/cotizaciones', {
        token: s.token,
        cuerpo: {
            codigo: `COT-CARGA-${Date.now()}-${randomBytes(3).toString('hex')}`,
            origen: 'Cabildo 2000, Belgrano',
            destino: 'Rivadavia 5000, Caballito',
            descripcionCarga: 'ropa',
            pesoKg: 2,
            bultos: 1,
        },
    });

async function main() {
    const vivo = await pedir('GET', '/api/salud/vivo');
    if (!vivo.ok) throw new Error(`La API no responde en ${base}`);

    console.log(`Preparando ${USUARIOS} usuarios con un envío cada uno...`);
    const usuarios = await enLotes(USUARIOS, 10, crearUsuario);
    await enLotes(USUARIOS, 10, async (i) => {
        const s = usuarios[i];
        const c = await cotizacion(s);
        if (c.status !== 201) throw new Error(`cotización: ${c.status} ${JSON.stringify(c.body)}`);
        await pedir('POST', '/api/envios', { token: s.token, cuerpo: { cotizacionCodigo: c.body.cotizacion?.codigo ?? c.body.codigo } });
    });

    const filas = [];

    // 1. Pantalla de inicio: perfil + lista de envíos, todos a la vez durante N s.
    console.log(`Escenario 1: ${USUARIOS} usuarios abriendo la pantalla de inicio durante ${SEGUNDOS} s...`);
    const inicio = [];
    const fin = Date.now() + SEGUNDOS * 1000;
    await Promise.all(
        usuarios.map(async (s) => {
            while (Date.now() < fin) {
                const [perfil, envios] = await Promise.all([
                    pedir('GET', '/api/auth/perfil', { token: s.token }),
                    pedir('GET', '/api/envios?limite=20', { token: s.token }),
                ]);
                inicio.push(perfil, envios);
            }
        })
    );
    filas.push(resumen(`Inicio (${USUARIOS} usuarios)`, inicio, SEGUNDOS));

    // 2. Ingreso: todos los usuarios inician sesión al mismo tiempo.
    console.log(`Escenario 2: ${USUARIOS} ingresos simultáneos...`);
    const ingresos = await enLotes(USUARIOS, USUARIOS, (i) =>
        pedir('POST', '/api/auth/login', { cuerpo: { usuario: usuarios[i].usuario, contrasena: CLAVE } })
    );
    filas.push(resumen(`Ingreso (${USUARIOS} a la vez)`, ingresos));

    // 3. Cotización: todos cotizan al mismo tiempo.
    console.log(`Escenario 3: ${USUARIOS} cotizaciones simultáneas...`);
    const cotizaciones = await enLotes(USUARIOS, USUARIOS, (i) => cotizacion(usuarios[i]));
    filas.push(resumen(`Cotización (${USUARIOS} a la vez)`, cotizaciones));

    console.table(filas);
}

main().catch((e) => {
    console.error(e.message);
    process.exit(1);
});
