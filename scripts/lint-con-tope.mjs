// ESLint con tope: la CI falla si la cantidad de problemas supera la anotada
// en lint-tope.json de la carpeta (frontend o backend). El tope solo baja:
// cuando alguien arregla problemas, el script avisa el número nuevo para
// anotarlo. Así el análisis estático frena lo nuevo sin exigir arreglar de
// golpe los problemas que ya había (conclusiones de QA, sección 4).
//
// Uso, desde frontend/ o backend/:  node ../scripts/lint-con-tope.mjs
import { execFileSync } from 'node:child_process';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const carpeta = process.cwd();
const archivoTope = join(carpeta, 'lint-tope.json');
if (!existsSync(archivoTope)) {
    console.error(`Falta ${archivoTope} con {"maximo": N}.`);
    process.exit(2);
}
const { maximo } = JSON.parse(readFileSync(archivoTope, 'utf8'));

let salida;
try {
    salida = execFileSync(process.execPath, [join(carpeta, 'node_modules/eslint/bin/eslint.js'), '.', '-f', 'json'], {
        cwd: carpeta,
        maxBuffer: 256 * 1024 * 1024,
        encoding: 'utf8',
    });
} catch (e) {
    // ESLint sale con código 1 cuando encuentra errores; la salida igual sirve.
    if (!e.stdout) throw e;
    salida = e.stdout;
}

const resultados = JSON.parse(salida);
let total = 0;
const porRegla = new Map();
for (const archivo of resultados) {
    for (const m of archivo.messages) {
        total += 1;
        const regla = m.ruleId ?? '(sin regla)';
        porRegla.set(regla, (porRegla.get(regla) ?? 0) + 1);
    }
}

const principales = [...porRegla.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8);
console.log(`ESLint: ${total} problemas (tope ${maximo}).`);
for (const [regla, n] of principales) console.log(`  ${String(n).padStart(4)}  ${regla}`);

if (total > maximo) {
    console.error(`\nHay ${total - maximo} problemas nuevos. Corré "npx eslint ." y arreglalos antes de subir.`);
    process.exit(1);
}
if (total < maximo) {
    console.log(`\nBajaron los problemas: anotá {"maximo": ${total}} en lint-tope.json para que no vuelvan a subir.`);
}
