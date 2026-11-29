// En el teléfono Sentry se carga al arrancar, así registra también los errores
// de los primeros segundos y puede envolver la app. En la web se usa
// cargarSentry.ts, que lo carga aparte.
import * as ModuloSentry from '@sentry/react-native';

export type Sentry = typeof ModuloSentry;

export const sentryAlArrancar: Sentry | null = ModuloSentry;

export const cargarSentry = (): Promise<Sentry> => Promise.resolve(ModuloSentry);
