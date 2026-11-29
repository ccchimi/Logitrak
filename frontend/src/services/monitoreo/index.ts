import type { ComponentType } from 'react';
import { limpiarEvento, sinQuery } from './filtro';
import { cargarSentry, sentryAlArrancar, type Sentry } from './cargarSentry';

const DSN = process.env.EXPO_PUBLIC_SENTRY_DSN?.trim();

let activo = false;
// En el teléfono está desde el arranque; en la web llega después (ver
// cargarSentry.ts). Mientras no llegue, las llamadas de abajo no hacen nada.
let sentry: Sentry | null = null;

function iniciar(s: Sentry) {
    s.init({
        dsn: DSN,
        environment: __DEV__ ? 'desarrollo' : 'produccion',
        sendDefaultPii: false,
        tracesSampleRate: 0,
        beforeSend: (evento) => limpiarEvento(evento as Parameters<typeof limpiarEvento>[0]) as typeof evento,
    });
    sentry = s;
}

export function iniciarMonitoreo() {
    if (!DSN || activo) return;
    activo = true;
    if (sentryAlArrancar) iniciar(sentryAlArrancar);
    else void cargarSentry().then(iniciar).catch(() => undefined);
}

export function envolverApp<P extends object>(App: ComponentType<P>): ComponentType<P> {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return sentry ? (sentry.wrap(App as ComponentType<any>) as ComponentType<P>) : App;
}

export function identificarUsuario(usuario: { id: number | string } | null) {
    sentry?.setUser(usuario ? { id: String(usuario.id) } : null);
}

export function registrarFallaApi(metodo: string, ruta: string, status: number, requestId?: string | null) {
    if (!sentry) return;
    sentry.addBreadcrumb({
        category: 'api',
        level: 'error',
        message: `${metodo} ${sinQuery(ruta)} → ${status}`,
        data: requestId ? { requestId } : undefined,
    });
    if (requestId) sentry.setTag('ultimoRequestIdConError', requestId);
}

export function capturarError(error: unknown, contexto?: Record<string, unknown>) {
    sentry?.captureException(error, contexto ? { extra: contexto } : undefined);
}
