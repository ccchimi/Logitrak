// Hash y verificación de contraseñas (bcrypt) en hilos aparte.
//
// bcryptjs es JavaScript puro: en el hilo principal, cada verificación ocupa
// unos 60 ms de CPU. La versión asíncrona reparte ese trabajo entre todos los
// pedidos a la vez, así que con 200 ingresos simultáneos ninguno terminaba
// antes de 11 s (prueba de carga, RNF06). Acá cada cálculo va a un hilo
// (worker_threads) por orden de llegada: el primero que entra es el primero
// que termina, se aprovechan los núcleos que haya y el resto de la API no se
// frena mientras tanto. Misma interfaz que bcryptjs: hash(texto, costo) y
// compare(texto, hash).
import { availableParallelism } from 'node:os';
import { Worker } from 'node:worker_threads';

const CODIGO_HILO = `
const { parentPort } = require('node:worker_threads');
const cargado = import(process.env.LOGITRAK_URL_BCRYPT).then((m) => m.default ?? m);
parentPort.on('message', async ({ id, tipo, texto, valor }) => {
    try {
        const bcrypt = await cargado;
        const resultado = tipo === 'hash' ? bcrypt.hashSync(texto, valor) : bcrypt.compareSync(texto, valor);
        parentPort.postMessage({ id, resultado });
    } catch (e) {
        parentPort.postMessage({ id, error: String(e && e.message ? e.message : e) });
    }
});
`;

const URL_BCRYPT = import.meta.resolve('bcryptjs');
// Hasta 4 hilos y al menos 1; con un solo núcleo, igual se gana el orden de llegada.
const CANTIDAD = Math.max(1, Math.min(4, availableParallelism() - 1));

let hilos = [];
const libres = [];
const cola = [];
const pendientes = new Map();
let siguienteId = 0;

function crearHilo() {
    const hilo = new Worker(CODIGO_HILO, {
        eval: true,
        env: { LOGITRAK_URL_BCRYPT: URL_BCRYPT },
    });
    hilo.on('message', ({ id, resultado, error }) => {
        const p = pendientes.get(id);
        pendientes.delete(id);
        if (error) p?.reject(new Error(error));
        else p?.resolve(resultado);
        hilo.unref();
        libres.push(hilo);
        despachar();
    });
    hilo.on('error', (e) => {
        // Un hilo que se cae: se rechaza su tarea y se lo reemplaza.
        for (const [id, p] of pendientes) {
            if (p.hilo === hilo) {
                pendientes.delete(id);
                p.reject(e);
            }
        }
        hilos = hilos.filter((h) => h !== hilo);
        const nuevo = crearHilo();
        hilos.push(nuevo);
        libres.push(nuevo);
        despachar();
    });
    // Libre, el hilo no impide que el proceso termine (pruebas, apagado); se
    // referencia solo mientras calcula. Va después de los listeners, que lo
    // vuelven a referenciar.
    hilo.unref();
    return hilo;
}

function despachar() {
    while (libres.length && cola.length) {
        const hilo = libres.shift();
        const tarea = cola.shift();
        pendientes.set(tarea.id, { ...tarea, hilo });
        hilo.ref();
        hilo.postMessage({ id: tarea.id, tipo: tarea.tipo, texto: tarea.texto, valor: tarea.valor });
    }
}

function encolar(tipo, texto, valor) {
    if (!hilos.length) {
        hilos = Array.from({ length: CANTIDAD }, crearHilo);
        libres.push(...hilos);
    }
    return new Promise((resolve, reject) => {
        cola.push({ id: ++siguienteId, tipo, texto: String(texto), valor, resolve, reject });
        despachar();
    });
}

export const hash = (texto, costo) => encolar('hash', texto, costo);
export const compare = (texto, hashGuardado) => encolar('compare', texto, hashGuardado);

export default { hash, compare };
