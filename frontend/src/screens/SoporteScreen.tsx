import { useTema } from "../hooks/useTema";
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
    ActivityIndicator,
    Image,
    KeyboardAvoidingView,
    Linking,
    Platform,
    ScrollView,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system/legacy';

import {
    crearTicket,
    enviarMensaje,
    escalarTicket,
    listarTickets,
    obtenerTicket,
    resolverTicket,
    type AdjuntoASubir,
    type MensajeSoporte,
    type TicketSoporte,
} from '../services/soporteService';
import { escucharMensajes, type SuscripcionSoporte } from '../services/realtimeSoporte';
import { Hilo, Fecha, Accion, Entrada } from '../components/Conversacion';
import BoxyMark from '../components/BoxyMark';
import Icono from '../components/Icono';
import { etiquetaDia, horaMensaje } from '../helpers/chat';
import {
    extraerCodigoEnvio,
    PRESETS,
    PROBLEMAS_VIAJE,
    presetDe,
    type ProblemaViaje,
    resolverConsulta,
    type PresetSoporte,
} from '../services/botSoporte';
import { ToastStack, useToasts } from '../components/Toasts';
import { puede } from '../services/permisos';
import {
    COLORS,
    ESTADO_TICKET_COLOR,
    ESTADO_TICKET_TEXTO,
    styles,
} from '../styles/SoporteStyles';
const iconos = {
    envio_demorado: 'truck', envio_danado: 'box', problema_pago: 'card',
    facturacion: 'ticket', cuenta: 'person', chofer: 'pin', otro: 'help',
} as const;

const TIPOS_ACEPTADOS = ['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'application/pdf'];
const MAX_BYTES = 10 * 1024 * 1024;
const MS_POLLING = 3000;

async function leerComoBase64(uri: string): Promise<string> {
    if (Platform.OS === 'web') {
        const blob = await (await fetch(uri)).blob();
        const dataUrl: string = await new Promise((resolve, reject) => {
            const lector = new FileReader();
            lector.onload = () => resolve(String(lector.result));
            lector.onerror = () => reject(lector.error);
            lector.readAsDataURL(blob);
        });
        return dataUrl.replace(/^data:[^;]+;base64,/, '');
    }
    return FileSystem.readAsStringAsync(uri, { encoding: 'base64' });
}

const pesoLegible = (bytes: number) =>
    bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.round(bytes / 1024)} KB`;

function Badge({ estado }: { estado: string }) {
  const tema = useTema();
    const color = ESTADO_TICKET_COLOR[estado] ?? COLORS.muted;
    return (
        <View style={tema.estilo([styles.badge, { backgroundColor: `${color}22` }])}>
            <View style={tema.estilo([styles.badgePunto, { backgroundColor: color }])} />
            <Text style={tema.estilo([styles.badgeTexto, { color: COLORS.white }])}>{ESTADO_TICKET_TEXTO[estado] ?? estado}</Text>
        </View>
    );
}

function Burbuja({ mensaje, propio }: { mensaje: MensajeSoporte; propio: boolean }) {
  const tema = useTema();
    let autor = mensaje.autorNombre || 'Usuario';
    if (mensaje.autor === 'admin') autor = 'Soporte · ' + (mensaje.autorNombre || 'Logitrak');
    if (mensaje.autor === 'bot') autor = 'Boxy';
    const esImagen = mensaje.adjunto?.tipo?.startsWith('image/');

    return (
        <View style={tema.estilo([styles.burbujaFila, propio && styles.burbujaFilaPropia])}>
            <View
                style={tema.estilo([
                    styles.burbuja,
                    propio
                        ? styles.burbujaPropia
                        : mensaje.autor === 'admin'
                          ? styles.burbujaAdmin
                          : styles.burbujaBot,
                ])}
            >
                {!propio && (
                    <Text
                        style={tema.estilo([
                            styles.autor,
                            mensaje.autor === 'admin' ? styles.autorAdmin : styles.autorBot,
                        ])}
                    >
                        {autor}
                    </Text>
                )}

                {mensaje.texto ? <Text selectable style={tema.estilo(styles.mensajeTexto)}>{mensaje.texto}</Text> : null}

                {mensaje.adjunto ? (
                    <TouchableOpacity
                        accessibilityRole="link" accessibilityLabel={mensaje.adjunto.nombre}
                        style={tema.estilo(styles.adjunto)}
                        disabled={!mensaje.adjunto.url}
                        onPress={() => mensaje.adjunto?.url && Linking.openURL(mensaje.adjunto.url)}
                    >
                        {esImagen && mensaje.adjunto.url ? (
                            <Image
                                source={{ uri: mensaje.adjunto.url }}
                                style={tema.estilo(styles.adjuntoImagen)}
                                resizeMode="contain"
                            />
                        ) : (
                            <View style={tema.estilo(styles.adjuntoArchivo)}>
                                <Text style={tema.estilo(styles.botonIconoTexto)}>📎</Text>
                                <View style={tema.estilo({ flex: 1, minWidth: 0 })}>
                                    <Text style={tema.estilo(styles.adjuntoNombre)}>{mensaje.adjunto.nombre}</Text>
                                    <Text style={tema.estilo(styles.adjuntoPeso)}>{pesoLegible(mensaje.adjunto.bytes)}</Text>
                                </View>
                            </View>
                        )}
                    </TouchableOpacity>
                ) : null}

                <Text style={tema.estilo(styles.hora)}>{horaMensaje(mensaje.creadoEn)}</Text>
            </View>
        </View>
    );
}

interface Props {
    route?: { params?: { envioCodigo?: string } };
}

export default function SoporteScreen({ route }: Props = {}) {
  const tema = useTema();
    // Llega con el envío cuando el chofer toca "Avisar un problema" en el viaje.
    const envioDelViaje = route?.params?.envioCodigo ?? null;
    const [viaje, setViaje] = useState<string | null>(envioDelViaje);
    const [envioAnterior, setEnvioAnterior] = useState(envioDelViaje);
    if (envioAnterior !== envioDelViaje) {
        setEnvioAnterior(envioDelViaje);
        setViaje(envioDelViaje);
    }
    const { toasts, mostrar, cerrar } = useToasts();
    const esAdmin = puede('soporte.atender');

    const [tickets, setTickets] = useState<TicketSoporte[]>([]);
    const [activo, setActivo] = useState<TicketSoporte | null>(null);
    const [mensajes, setMensajes] = useState<MensajeSoporte[]>([]);
    const [cargando, setCargando] = useState(true);
    const [texto, setTexto] = useState('');
    const [adjunto, setAdjunto] = useState<(AdjuntoASubir & { bytes: number }) | null>(null);
    const [enviando, setEnviando] = useState(false);
    const [enVivo, setEnVivo] = useState(false);

    const [errorLista, setErrorLista] = useState(false);
    const [errorHilo, setErrorHilo] = useState(false);
    const secuencia = useRef(0);
    const ultimoAplicado = useRef(0);
    const bloqueado = useRef(false);
    const ejecutar = async (accion: () => Promise<void>) => {
        if (bloqueado.current) return;
        bloqueado.current = true;
        setEnviando(true);
        try {
            await accion();
        } catch {
            mostrar('error', 'No se pudo completar la acción', 'Probá de nuevo.');
        } finally {
            bloqueado.current = false;
            setEnviando(false);
        }
    };
    const intentosRef = useRef(0);
    const envioRef = useRef<string | null>(null);

    const cargarLista = useCallback(async () => {
        setCargando(true);
        const lista = await listarTickets(esAdmin);
        setErrorLista(!lista);
        if (lista) setTickets(lista);
        setCargando(false);
    }, [esAdmin]);

    const cargarHilo = useCallback(async (codigo: string) => {
        const id = ++secuencia.current;
        const d = await obtenerTicket(codigo);
        if (id <= ultimoAplicado.current) return;
        ultimoAplicado.current = id;
        setErrorHilo(!d);
        if (!d) return;
        setActivo(d.ticket);
        setMensajes(d.mensajes);
    }, []);

    useEffect(() => {
        void cargarLista();
    }, [cargarLista]);

    const ticketId = activo?.id;
    const codigo = activo?.codigo;
    useEffect(() => {
        if (!ticketId || !codigo) return;
        let vivo = true;
        let suscripcion: SuscripcionSoporte | null = null;
        const actualizar = () => { if (vivo) void cargarHilo(codigo); };
        let intervalo: ReturnType<typeof setInterval> | null = setInterval(actualizar, MS_POLLING);
        const conexion = (conectado: boolean) => {
            if (!vivo) return;
            setEnVivo(conectado);
            if (intervalo) clearInterval(intervalo);
            intervalo = conectado ? null : setInterval(actualizar, MS_POLLING);
            if (conectado) actualizar();
        };
        void escucharMensajes(ticketId, actualizar, conexion).then(s => {
            if (vivo) suscripcion = s;
            else s?.cerrar();
        }).catch(() => conexion(false));
        return () => {
            vivo = false;
            suscripcion?.cerrar();
            if (intervalo) clearInterval(intervalo);
        };
    }, [ticketId, codigo, cargarHilo]);

    const abrirTicket = async (codigo: string) => {
        setMensajes([]);
        intentosRef.current = 0;
        envioRef.current = null;
        await cargarHilo(codigo);
    };

    const enviarBot = async (codigo: string, texto: string) => {
        const r = await enviarMensaje(codigo, { texto, autor: 'bot' });
        if ('error' in r) mostrar('error', 'Boxy no pudo responder', r.error);
    };

    const empezarConPreset = async (preset: PresetSoporte) => {
        const ticket = await crearTicket({ asunto: preset.asunto, categoria: preset.categoria });
        if (!ticket) {
            mostrar('error', 'No se pudo abrir la consulta', 'Probá de nuevo en unos segundos.');
            return;
        }

        await enviarBot(ticket.codigo, preset.respuesta);
        if (preset.derivaDirecto) await derivar(ticket.codigo);

        intentosRef.current = 0;
        envioRef.current = null;
        await cargarLista();
        await cargarHilo(ticket.codigo);
    };

    const avisarProblemaViaje = async (codigoEnvio: string, problema: ProblemaViaje) => {
        const ticket = await crearTicket({
            asunto: `Viaje ${codigoEnvio}: ${problema.etiqueta}`,
            categoria: 'otro',
            envioCodigo: codigoEnvio,
        });
        if (!ticket) {
            mostrar('error', 'No se pudo enviar el aviso', 'Probá de nuevo en unos segundos.');
            return;
        }

        await enviarBot(ticket.codigo, problema.respuesta);
        await derivar(ticket.codigo);

        setViaje(null);
        intentosRef.current = 0;
        envioRef.current = codigoEnvio;
        await cargarLista();
        await cargarHilo(ticket.codigo);
    };

    const elegirAdjunto = async () => {
        const r = await DocumentPicker.getDocumentAsync({
            type: TIPOS_ACEPTADOS,
            copyToCacheDirectory: true,
            multiple: false,
        });
        if (r.canceled || !r.assets?.[0]) return;

        const a = r.assets[0];
        const tipo = a.mimeType ?? '';
        if (!TIPOS_ACEPTADOS.includes(tipo)) {
            mostrar('error', 'Formato no admitido', 'Solo se pueden adjuntar fotos (JPG, PNG, WEBP) o PDF.');
            return;
        }
        if ((a.size ?? 0) > MAX_BYTES) {
            mostrar('error', 'Archivo muy pesado', 'El límite es 10 MB.');
            return;
        }

        try {
            const base64 = await leerComoBase64(a.uri);
            setAdjunto({ nombre: a.name, tipo, base64, bytes: a.size ?? 0 });
        } catch {
            mostrar('error', 'No se pudo leer el archivo', 'Probá con otro archivo.');
        }
    };

    const responderComoBot = async (ticket: TicketSoporte, mensajeUsuario: string) => {
        const codigoEnvio = extraerCodigoEnvio(mensajeUsuario);
        if (codigoEnvio) envioRef.current = codigoEnvio;

        const r = resolverConsulta(mensajeUsuario, {
            categoria: ticket.categoria,
            intentosFallidos: intentosRef.current,
            envioCodigo: envioRef.current,
        });

        if (r.tipo === 'resuelto') intentosRef.current = 0;
        else intentosRef.current += 1;

        await enviarBot(ticket.codigo, r.respuesta);
        if (r.tipo === 'derivar') await derivar(ticket.codigo);
    };

    const enviar = async () => {
        if (!activo || enviando) return;
        const limpio = texto.trim();
        if (!limpio && !adjunto) return;

        const r = await enviarMensaje(activo.codigo, {
            texto: limpio || undefined,
            adjunto: adjunto
                ? { nombre: adjunto.nombre, tipo: adjunto.tipo, base64: adjunto.base64 }
                : undefined,
        });

        if ('error' in r) {
            mostrar('error', 'No se pudo enviar', r.error);
            return;
        }

        setTexto('');
        setAdjunto(null);

        if (!esAdmin && activo.estado === 'bot' && limpio) {
            await responderComoBot(activo, limpio);
        }

        await cargarHilo(activo.codigo);
    };

    const marcarResuelta = async () => {
        if (!activo) return;
        if (await resolverTicket(activo.codigo)) {
            mostrar('exito', 'Consulta resuelta', 'Gracias por avisarnos.');
            await cargarLista();
            await cargarHilo(activo.codigo);
        } else mostrar('error', 'No se pudo resolver la consulta', 'Probá nuevamente.');
    };

    const derivar = async (codigo: string) => {
        const ok = await escalarTicket(codigo);
        if (!ok) mostrar('error', 'No se pudo derivar la consulta', 'Probá nuevamente.');
        return ok;
    };

    const pedirPersona = async () => {
        if (!activo) return;
        if (await derivar(activo.codigo)) {
            await cargarHilo(activo.codigo);
        }
    };

    if (!activo) {
        return (
            <SafeAreaView style={tema.estilo(styles.safeArea)}>
                <View style={[tema.estilo(styles.header), styles.contenido, { alignSelf: "center" }]}>
                    {!esAdmin && <BoxyMark size={46} />}
                    <View style={tema.estilo(styles.headerTextos)}>
                        <Text style={tema.estilo(styles.kicker)}>Soporte</Text>
                        <Text style={tema.estilo(styles.titulo)}>{esAdmin ? 'Consultas del equipo' : 'Centro de ayuda'}</Text>
                    </View>
                </View>

                <ScrollView contentContainerStyle={styles.lista}>
                    <View style={tema.estilo(styles.contenido)}>
                        {!esAdmin && viaje && (
                            <>
                                <Text style={tema.estilo(styles.bloqueTitulo)}>¿Qué pasa con el viaje {viaje}?</Text>
                                <Text style={tema.estilo(styles.bloqueTexto)}>
                                    El aviso va directo a una persona del equipo, con el envío ya cargado. Después
                                    podés sumar detalles o una foto en el mismo hilo.
                                </Text>

                                <View style={styles.categorias}>
                                    {PROBLEMAS_VIAJE.map((p) => (
                                        <Accion
                                            key={p.id}
                                            style={styles.preset}
                                            disabled={enviando}
                                            onPress={() => void ejecutar(() => avisarProblemaViaje(viaje, p))}
                                        >
                                            <View style={tema.estilo(styles.simbolo)}><Icono nombre="truck" color={COLORS.accent} /></View>
                                            <Text style={tema.estilo(styles.presetTexto)}>{p.etiqueta}</Text>
                                            <Icono nombre="chevron" color={COLORS.mutedStrong} />
                                        </Accion>
                                    ))}
                                </View>
                                <Accion style={styles.botonTexto} disabled={enviando} onPress={() => setViaje(null)}>
                                    <Text style={tema.estilo(styles.botonTextoTexto)}>Es otra consulta</Text>
                                </Accion>
                                <View style={tema.estilo(styles.separador)} />
                            </>
                        )}

                        {!esAdmin && !viaje && (
                            <>
                                <Text style={tema.estilo(styles.bloqueTitulo)}>¿Con qué necesitás ayuda?</Text>
                                <Text style={tema.estilo(styles.bloqueTexto)}>
                                    Boxy atiende primero. Si no puede resolverlo, deriva la consulta a una persona
                                    del equipo y siguen conversando en el mismo hilo.
                                </Text>

                                <View style={styles.categorias}>
                                    {PRESETS.map((p) => (
                                        <Accion
                                            key={p.categoria}
                                            style={styles.preset}
                                            disabled={enviando}
                                            onPress={() => void ejecutar(() => empezarConPreset(p))}
                                        >
                                            <View style={tema.estilo(styles.simbolo)}><Icono nombre={iconos[p.categoria]} color={COLORS.accent} /></View>
                                            <Text style={tema.estilo(styles.presetTexto)}>{p.etiqueta}</Text>
                                            <Icono nombre="chevron" color={COLORS.mutedStrong} />
                                        </Accion>
                                    ))}
                                </View>
                                <View style={tema.estilo(styles.separador)} />
                            </>
                        )}

                        <Text style={tema.estilo(styles.bloqueTitulo)}>
                            {esAdmin ? 'Consultas abiertas' : 'Tus consultas'}
                        </Text>

                        {errorHilo && <Text accessibilityRole="alert" style={tema.estilo(styles.vacio)}>No pudimos abrir la consulta. Volvé a seleccionarla.</Text>}
                        {errorLista && (
                            <Accion style={styles.botonTexto} disabled={cargando} onPress={cargarLista}>
                                <Text style={tema.estilo(styles.botonTextoTexto)}>No pudimos actualizar. Reintentar</Text>
                            </Accion>
                        )}
                        {(cargando || enviando) && (
                            <ActivityIndicator color={tema.color(COLORS.accent)} style={tema.estilo({ marginTop: 20 })} />
                        )}
                        {!cargando && !enviando && !errorLista && !tickets.length && (
                            <Text style={tema.estilo(styles.vacio)}>
                                {esAdmin
                                    ? 'No hay consultas abiertas ahora mismo.'
                                    : 'Todavía no abriste ninguna consulta.'}
                            </Text>
                        )}
                        {!cargando && !enviando && tickets.map((t) => (
                                <Accion
                                    key={t.codigo}
                                    style={styles.ticketFila}
                                    onPress={() => void ejecutar(() => abrirTicket(t.codigo))}
                                >
                                    <View style={tema.estilo(styles.ticketTop)}>
                                        <Text style={tema.estilo(styles.ticketAsunto)}>{t.asunto}</Text>
                                        <Badge estado={t.estado} />
                                    </View>
                                    <Text style={tema.estilo(styles.ticketMeta)}>
                                        {t.codigo} · {etiquetaDia(t.ultimoMensajeEn)} · {horaMensaje(t.ultimoMensajeEn)}
                                        {esAdmin && t.usuarioNombre ? ` · ${t.usuarioNombre}` : ''}
                                        {t.envioCodigo ? ` · ${t.envioCodigo}` : ''}
                                    </Text>
                                </Accion>
                        ))}
                    </View>
                </ScrollView>

                <ToastStack toasts={toasts} onCerrar={cerrar} />
            </SafeAreaView>
        );
    }

    const actualizacion = enVivo ? 'Conectado en tiempo real' : 'Actualizando cada pocos segundos';
    const cerrada = activo.estado === 'cerrado';
    const preset = presetDe(activo.categoria);

    return (
        <SafeAreaView style={tema.estilo(styles.safeArea)}>
            <View style={styles.marco}>
                <View style={tema.estilo(styles.header)}>
                    <Accion disabled={enviando}
                        style={styles.volver}
                        accessibilityRole="button"
                        accessibilityLabel="Volver a tus consultas"
                        onPress={() => {
                            ultimoAplicado.current = ++secuencia.current;
                            setEnVivo(false);
                            setErrorHilo(false);
                            setTexto('');
                            setAdjunto(null);
                            setActivo(null);
                            void cargarLista();
                        }}
                    >
                        <Text style={tema.estilo(styles.volverTexto)}>‹</Text>
                    </Accion>
                    <View style={tema.estilo(styles.headerTextos)}>
                        <Text style={tema.estilo(styles.kicker)}>{activo.codigo}</Text>
                        <Text style={tema.estilo(styles.titulo)}>{activo.asunto}</Text>
                    </View>
                    <Badge estado={activo.estado} />
                </View>

                <View style={tema.estilo(styles.barraEstado)}>
                    <View style={tema.estilo([styles.badgePunto, { backgroundColor: enVivo ? COLORS.green : COLORS.muted }])} />
                    <Text style={tema.estilo(styles.barraEstadoTexto)}>
                        {errorHilo ? 'No se pudo actualizar' : actualizacion}
                        {activo.adminNombre ? ` · Te atiende ${activo.adminNombre}` : ''}
                    </Text>
                    {errorHilo && <Accion style={styles.botonTexto} onPress={() => cargarHilo(activo.codigo)}>
                        <Text style={tema.estilo(styles.botonTextoTexto)}>Reintentar</Text>
                    </Accion>}
                </View>

                <KeyboardAvoidingView
                    style={tema.estilo(styles.flex)}
                    behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                >
                    <Hilo ultimo={mensajes[mensajes.length - 1]?.id}>
                        {!mensajes.length && <Text style={tema.estilo(styles.vacio)}>Todavía no hay mensajes.</Text>}
                        {mensajes.map((m, i) => (
                            <React.Fragment key={m.id}>
                                {(!i || etiquetaDia(m.creadoEn) !== etiquetaDia(mensajes[i - 1].creadoEn)) &&
                                    <Fecha texto={etiquetaDia(m.creadoEn)} />}
                                <Burbuja mensaje={m} propio={esAdmin ? m.autor === 'admin' : m.autor === 'usuario'} />
                            </React.Fragment>
                        ))}

                        {!esAdmin && activo.estado === 'bot' && (
                            <View style={tema.estilo(styles.accionesFila)}>
                                <Accion style={styles.botonTexto} disabled={enviando} onPress={() => void ejecutar(pedirPersona)}>
                                    <Text style={tema.estilo(styles.botonTextoTexto)}>Hablar con una persona</Text>
                                </Accion>
                            </View>
                        )}

                        {activo.estado !== 'resuelto' && activo.estado !== 'cerrado' && (
                            <View style={tema.estilo(styles.accionesFila)}>
                                <Accion style={styles.botonTexto} disabled={enviando} onPress={() => void ejecutar(marcarResuelta)}>
                                    <Text style={tema.estilo(styles.botonTextoTexto)}>
                                        {esAdmin ? 'Marcar como resuelta' : 'Ya se resolvió'}
                                    </Text>
                                </Accion>
                            </View>
                        )}
                    </Hilo>

                    {cerrada ? (
                        <View style={tema.estilo(styles.composer)}>
                            <Text style={tema.estilo(styles.vacio)}>Esta consulta está cerrada. Abrí una nueva si necesitás algo.</Text>
                        </View>
                    ) : (
                        <View style={tema.estilo(styles.composer)}>
                            {adjunto ? (
                                <View style={tema.estilo(styles.adjuntoPreview)}>
                                    <View style={tema.estilo({ flex: 1, minWidth: 0 })}>
                                        <Text style={tema.estilo(styles.adjuntoNombre)} numberOfLines={1}>
                                            {adjunto.nombre}
                                        </Text>
                                        <Text style={tema.estilo(styles.adjuntoPeso)}>{pesoLegible(adjunto.bytes)}</Text>
                                    </View>
                                    <Accion disabled={enviando} accessibilityLabel="Quitar adjunto" style={styles.volver} onPress={() => setAdjunto(null)}>
                                        <Text style={tema.estilo(styles.quitar)}>✕</Text>
                                    </Accion>
                                </View>
                            ) : null}

                            <Entrada texto={texto} cambiar={setTexto} enviando={enviando} adjunto={!!adjunto}
                                elegir={() => void ejecutar(elegirAdjunto)} enviar={() => void ejecutar(enviar)}
                                placeholder={preset.pideAdjunto ? 'Mensaje o comprobante' : 'Escribí tu mensaje…'} />
                        </View>
                    )}
                </KeyboardAvoidingView>
            </View>

            <ToastStack toasts={toasts} onCerrar={cerrar} />
        </SafeAreaView>
    );
}
