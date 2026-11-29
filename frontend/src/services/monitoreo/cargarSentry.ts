// En la web Sentry se carga aparte y después de mostrar la página: es la
// librería más grande de la app (unos 2,3 MB de código), y cargarla de entrada
// demoraba la portada en el celular. Solo se descarga si hay DSN configurado.
// En el teléfono se usa cargarSentry.native.ts, que lo carga al arrancar.
import type * as ModuloSentry from '@sentry/react-native';

export type Sentry = typeof ModuloSentry;

export const sentryAlArrancar: Sentry | null = null;

export const cargarSentry = (): Promise<Sentry> => import('@sentry/react-native');
