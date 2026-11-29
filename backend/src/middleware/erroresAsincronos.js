// Express 4 no espera las rutas async: si una lanza un error (la base o
// Storage no responden), la promesa queda rechazada sin que nadie la atienda.
// El pedido no recibe respuesta y, por defecto, Node corta el proceso. Esto
// hace que Express pase ese error al manejador de errores de app.js (500), como
// ya pasa con los errores sincrónicos. Es lo mismo que hace Express 5.
import Layer from 'express/lib/router/layer.js';

let instalado = false;

export function atraparErroresAsincronos() {
    if (instalado) return;
    instalado = true;
    Layer.prototype.handle_request = function manejar(req, res, next) {
        const fn = this.handle;
        if (fn.length > 3) return next();
        try {
            const resultado = fn(req, res, next);
            if (resultado && typeof resultado.catch === 'function') resultado.catch(next);
        } catch (err) {
            next(err);
        }
    };
}
