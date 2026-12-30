import { useTema } from "../hooks/useTema";
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
    ActivityIndicator,
    Image,
    Linking,
    ScrollView,
    Text,
    TouchableOpacity,
    useWindowDimensions,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { styles, COLORS } from '../styles/PagoStyles';
import { importeExacto as formatearARS } from '../helpers/formato';
import ResumenPago from '../components/pago/ResumenPago';
import FormularioTarjeta from '../components/pago/FormularioTarjeta';
import Icono from '../components/Icono';
import Boton from '../components/Boton';
import { estadoVisible } from '../services/viajesService';
import type { Envio } from '../services/enviosService';
import { NOMBRE_ESTADO_PAGO_DETALLE } from '../helpers/detalleEnvio';
import { obtenerEnvio } from '../services/enviosService';
import { listarCupones, type Cupon } from '../services/cuponesService';
import { useConsultaPantalla } from '../hooks/useConsultaPantalla';
import { Accion } from '../components/actividad/Elementos';
import { aplicarDescuento, cuponesDisponibles, estadoDeCupon } from '../helpers/cupones';
import SelectorCupon from '../components/pago/SelectorCupon';
import { ToastStack, useToasts } from '../components/Toasts';
import {
    iniciarCheckout,
    confirmarPagoSandbox,
    obtenerPago,
    type CheckoutPago,
    type MetodoPago,
    type Pago,
} from '../services/pagosService';
import EvitarTeclado from "../components/EvitarTeclado";

const NOMBRE_METODO: Record<MetodoPago, string> = {
    mercadopago: 'Mercado Pago',
    modo: 'MODO',
    tarjeta: 'Tarjeta de débito/crédito',
};

export default function PagoScreen({ navigation, route }: any) {
    const tema = useTema();
    const { toasts, mostrar, cerrar } = useToasts();
    const escritorio = useWindowDimensions().width >= 900;

    const envioCodigo: string = route?.params?.envioCodigo;
    const [envio, setEnvio] = useState<Envio | null>(null);
    const [bloqueo, setBloqueo] = useState('');
    const [hayChofer, indicarDisponibilidad] = useState<boolean | null>(null);
    const [revision, revisar] = useState(0);
    const monto = envio?.precio ?? route?.params?.monto;
    const ocupado = useRef(false);
    const [falloConsulta, setFalloConsulta] = useState(false);
    const scroll = useRef<React.ElementRef<typeof ScrollView>>(null);
    const seguimiento = route?.params?.seguimiento ?? {};

    const [metodo, setMetodo] = useState<MetodoPago | null>(null);
    const [checkout, setCheckout] = useState<CheckoutPago | null>(null);
    const [pago, setPago] = useState<Pago | null>(null);
    const [procesando, setProcesando] = useState(false);

    const aprobado = pago?.estado === 'aprobado';

    const { datos, error: errorCupones, cargando: buscando, cargar } = useConsultaPantalla(listarCupones, navigation);
    const [codigo, setCodigo] = useState<string | null>(route?.params?.cuponCodigo ?? null);
    const cupones = cuponesDisponibles(datos ?? []);
    const cupon = cupones.find(c => c.codigo === codigo) ?? null;
    const setCupon = (c: Cupon | null) => setCodigo(c?.codigo ?? null);
    const sinValidar = !!codigo && (!cupon || buscando);
    const conCupon = cupon ? aplicarDescuento(monto, cupon.descuentoPct) : null;
    const total = pago?.monto ?? conCupon?.monto ?? monto;

    const [venceEn, setVenceEn] = useState<number | null>(null);
    const [restanteSeg, setRestanteSeg] = useState<number | null>(null);
    const agotado = restanteSeg === 0;
    useEffect(() => {
        let activo = true;
        void obtenerEnvio(envioCodigo).catch(() => null).then(datos => {
            if (!activo) return;
            if (!datos || datos.envio.codigo !== envioCodigo || !Number.isFinite(datos.envio.precio)) {
                setBloqueo('No pudimos verificar la cotización.');
                return;
            }
            const e = datos.envio;
            const estado = estadoVisible(e, datos.pagos);
            if (e.archivadoEn || !['Pago rechazado', 'Pendiente de pago'].includes(estado)) {
                setBloqueo(e.archivadoEn ? 'Envío archivado' : estado);
                return;
            }
            indicarDisponibilidad(datos.hayChofer ?? null);
            const limite = Date.parse(e.pagoVenceEn ?? '');
            if (Number.isFinite(limite)) {
                setVenceEn(limite);
                setRestanteSeg(Math.max(0, Math.ceil((limite - Date.now()) / 1000)));
            }
            setEnvio(e);
        });
        return () => {
            activo = false;
        };
    }, [envioCodigo, revision]);
    useEffect(() => {
        if (venceEn === null || aprobado || agotado) return;
        const actualizar = () => setRestanteSeg(Math.max(0, Math.ceil((venceEn - Date.now()) / 1000)));
        actualizar();
        const id = setInterval(actualizar, 1000);
        return () => clearInterval(id);
    }, [venceEn, aprobado, agotado]);
    const vencido = !aprobado && !procesando && agotado;
    useEffect(() => {
        if (!pago || pago.metodo === 'tarjeta' || pago.estado !== 'pendiente') return;

        const codigo = pago.codigo;
        let activo = true;
        let consultando = false;
        const id = setInterval(async () => {
            if (consultando) return;
            consultando = true;
            const actual = await obtenerPago(codigo).catch(() => null);
            consultando = false;
            if (!activo || ocupado.current) return;
            setFalloConsulta(!actual);
            if (actual && actual.estado !== 'pendiente') {
                setPago(actual);
            }
        }, 3500);

        return () => { activo = false; clearInterval(id); };
    }, [pago]);

    useEffect(() => {
        scroll.current?.scrollTo?.({ y: 0, animated: false });
    }, [metodo, aprobado, vencido, pago?.estado]);

    const ejecutar = useCallback(async (accion: () => Promise<void>) => {
        if (ocupado.current || aprobado) return;
        if (venceEn !== null && venceEn <= Date.now()) { setRestanteSeg(0); return; }
        if (!pago && (sinValidar || (cupon && estadoDeCupon(cupon) !== 'activo'))) {
            setMetodo(null);
            mostrar('error', 'Revisá el cupón', 'Elegí un descuento disponible o continuá sin cupón.');
            return;
        }
        ocupado.current = true;
        setProcesando(true);
        try {
            await accion();
        } catch {
            if (!pago) setMetodo(null);
            mostrar('error', 'No pudimos confirmar el pago', 'Consultá el detalle del envío antes de reintentar.');
        } finally {
            ocupado.current = false;
            setProcesando(false);
        }
    }, [aprobado, venceEn, pago, sinValidar, cupon, mostrar]);

    const elegirQr = async (m: 'mercadopago' | 'modo') => {
        setMetodo(m);
        const res = await iniciarCheckout(envioCodigo, m, cupon?.codigo);

        if ('error' in res) {
            mostrar('error', 'No se pudo iniciar el pago', res.error);
            setMetodo(null);
            return;
        }
        setCheckout(res.checkout);
        setPago(res.pago);
    };

    const abrirApp = async () => {
        const destino = checkout?.url || checkout?.deeplink;
        if (!destino) return;
        try {
            await Linking.openURL(destino);
        } catch {
            mostrar('info', NOMBRE_METODO[metodo ?? 'mercadopago'], 'Escaneá el QR desde la app para pagar.');
        }
    };

    const confirmarSandbox = async () => {
        if (!pago) return;
        const actualizado = await confirmarPagoSandbox(pago.codigo);
        if (actualizado) setPago(actualizado);
        else mostrar('error', 'No se pudo confirmar', 'Reintentá en unos segundos.');
    };

    const irASeguimiento = () => {
        navigation.replace('Seguimiento', { ...seguimiento, envioCodigo, referencia: envioCodigo });
    };

    const volverASeleccion = () => {
        if (checkout) {
            setEnvio(null);
            setVenceEn(null);
            setRestanteSeg(null);
            revisar(n => n + 1);
        }
        setMetodo(null);
        setCheckout(null);
        setPago(null);
        setFalloConsulta(false);
    };

    const titulo = vencido || bloqueo ? 'Estado del pedido' : 'Pagá tu envío';
    const avisoCupon = errorCupones ? 'No pudimos consultar tus cupones. Revisá tu conexión.'
        : 'El cupón seleccionado ya no está disponible.';
    const renderHeader = () => (
        <View style={tema.estilo(styles.header)}>
            {/* En el teléfono la flecha para volver ya está en el encabezado. */}
            {escritorio ? (
                <TouchableOpacity accessibilityRole="button"
                    style={tema.estilo(styles.backButton)}
                    onPress={() => (navigation.canGoBack() ? navigation.goBack() : navigation.navigate('Home', undefined, { pop: true }))}
                    accessibilityLabel="Volver"
                >
                    <Text style={tema.estilo(styles.backButtonText)}>←</Text>
                </TouchableOpacity>
            ) : null}
            <View>
                <Text style={tema.estilo(styles.headerKicker)}>logitrak · Pago</Text>
                <Text style={tema.estilo(styles.headerTitle)}>{aprobado ? 'Pago confirmado' : titulo}</Text>
            </View>
        </View>
    );

    const renderSelector = () => (
        <>
            {buscando || errorCupones || sinValidar ? (
                <View style={{ gap: 8, marginBottom: 14 }}>
                    <Text accessibilityLiveRegion="polite" style={tema.estilo(styles.metodoNombre)}>
                        {buscando ? 'Consultando cupones…' : avisoCupon}
                    </Text>
                    {errorCupones && <Accion texto="Reintentar" accion={cargar} />}
                    {sinValidar && !buscando && <Accion texto="Continuar sin cupón" accion={() => setCupon(null)} />}
                </View>
            ) : null}
            {!buscando && !errorCupones && !sinValidar && !cupones.length &&
                <Text style={tema.estilo(styles.montoRef)}>No tenés cupones disponibles.</Text>}
            <SelectorCupon cupones={cupones} elegido={cupon} onElegir={setCupon} deshabilitado={procesando || buscando} />
            <Text style={tema.estilo(styles.seccionTitulo)}>Elegí cómo pagar</Text>
            {hayChofer === true && <Text style={tema.estilo(styles.metodoDetalle)}>
                Hay un vehículo compatible en línea. La asignación depende de que un chofer acepte el viaje.
            </Text>}

            <TouchableOpacity accessibilityRole="button" disabled={sinValidar || procesando} style={tema.estilo([styles.metodoCard, sinValidar && styles.botonDeshabilitado])} onPress={() => void ejecutar(() => elegirQr('mercadopago'))} activeOpacity={0.85}>
                <View style={tema.estilo([styles.metodoIcono, { backgroundColor: 'rgba(0, 177, 234, 0.16)' }])}>
                    <Text style={tema.estilo(styles.metodoIconoTexto)}>MP</Text>
                </View>
                <View style={tema.estilo(styles.metodoTextos)}>
                    <Text style={tema.estilo(styles.metodoNombre)}>Mercado Pago</Text>
                    <Text style={tema.estilo(styles.metodoDetalle)}>Escaneá el QR con Mercado Pago o MODO</Text>
                </View>
                <Text style={tema.estilo(styles.metodoChevron)}>›</Text>
            </TouchableOpacity>

            <TouchableOpacity accessibilityRole="button" disabled={sinValidar || procesando} style={tema.estilo([styles.metodoCard, sinValidar && styles.botonDeshabilitado])} onPress={() => setMetodo('tarjeta')} activeOpacity={0.85}>
                <View style={tema.estilo([styles.metodoIcono, { backgroundColor: COLORS.accentSoft }])}>
                    <Icono nombre="card" color={COLORS.accent} />
                </View>
                <View style={tema.estilo(styles.metodoTextos)}>
                    <Text style={tema.estilo(styles.metodoNombre)}>Tarjeta de débito/crédito</Text>
                    <Text style={tema.estilo(styles.metodoDetalle)}>Pago simulado · Usá datos de prueba</Text>
                </View>
                <Text style={tema.estilo(styles.metodoChevron)}>›</Text>
            </TouchableOpacity>
        </>
    );

    const renderCheckoutQr = (checkout: CheckoutPago) => (
        <View style={tema.estilo(styles.panel)}>
            <View style={tema.estilo(styles.panelHeaderRow)}>
                <Text style={tema.estilo(styles.panelTitulo)}>{NOMBRE_METODO[metodo as MetodoPago]}</Text>
                <TouchableOpacity accessibilityRole="button" disabled={procesando} onPress={volverASeleccion}>
                    <Text style={tema.estilo(styles.cambiarMetodo)}>Cambiar</Text>
                </TouchableOpacity>
            </View>

            <Text style={tema.estilo(styles.sandboxBadge)}>
                {checkout?.sandbox ? 'MODO PRUEBA · SANDBOX' : 'Pago real · ' + NOMBRE_METODO[checkout.metodo]}
            </Text>

            {falloConsulta && <Text accessibilityRole="alert" style={tema.estilo(styles.errorCampo)}>Sin confirmación. Seguimos consultando el estado del pago.</Text>}
            {checkout?.qr && <View style={styles.qrWrapper}>
                    <Image accessibilityLabel="QR de pago" style={tema.estilo(styles.qrImage)} source={{ uri: checkout.qr }} resizeMode="contain" />
            </View>}
            <Text style={tema.estilo(styles.qrInstruccion)}>
                {checkout?.qr ? 'Escaneá el QR con Mercado Pago o MODO para pagar' : 'Importe de la operación'}{' '}
                {formatearARS(total)}.
            </Text>

            {(checkout?.url || checkout?.deeplink) && <TouchableOpacity accessibilityRole="button" disabled={procesando} style={tema.estilo(styles.botonPrimario)} onPress={() => void abrirApp()}>
                <Text style={tema.estilo(styles.botonPrimarioTexto)}>Abrir {NOMBRE_METODO[metodo as MetodoPago]}</Text>
            </TouchableOpacity>}

            {checkout?.sandbox ? (
                <TouchableOpacity accessibilityRole="button"
                    style={tema.estilo([styles.botonSecundario, procesando && styles.botonDeshabilitado])}
                    onPress={() => void ejecutar(confirmarSandbox)}
                    disabled={procesando}
                >
                    <Text style={tema.estilo(styles.botonSecundarioTexto)}>
                        {procesando ? 'Confirmando…' : 'Ya pagué (simular aprobación)'}
                    </Text>
                </TouchableOpacity>
            ) : (
                <View style={tema.estilo(styles.esperandoRow)}>
                    <ActivityIndicator color={tema.color(COLORS.accent)} />
                    <Text style={tema.estilo(styles.esperandoTexto)}>Esperando la confirmación del pago…</Text>
                </View>
            )}
        </View>
    );

    const renderExito = () => (
        <View style={tema.estilo(styles.panel)}>
            <View style={tema.estilo(styles.exitoIcono)}>
                <Text style={tema.estilo(styles.exitoIconoTexto)}>✓</Text>
            </View>
            <Text style={tema.estilo(styles.exitoTitulo)} accessibilityLiveRegion="polite">Pago aprobado</Text>
            {(pago?.modoProc === 'sandbox' || pago?.metodo === 'tarjeta' || checkout?.sandbox) &&
                <Text style={tema.estilo(styles.exitoSub)}>Simulación · Sin cobro real</Text>}
            <Text style={tema.estilo(styles.exitoSub)}>Ya podés seguir tu envío en tiempo real.</Text>

            <View style={tema.estilo(styles.comprobanteBox)}>
                <View style={tema.estilo(styles.comprobanteLinea)}>
                    <Text style={tema.estilo(styles.comprobanteLabel)}>Comprobante</Text>
                    <Text style={tema.estilo(styles.comprobanteValor)}>{pago?.comprobante ?? '—'}</Text>
                </View>
                <View style={tema.estilo(styles.comprobanteLinea)}>
                    <Text style={tema.estilo(styles.comprobanteLabel)}>Método</Text>
                    <Text style={tema.estilo(styles.comprobanteValor)}>{pago ? NOMBRE_METODO[pago.metodo] : '—'}</Text>
                </View>
                {pago?.tarjetaUltimos ? (
                    <View style={tema.estilo(styles.comprobanteLinea)}>
                        <Text style={tema.estilo(styles.comprobanteLabel)}>Tarjeta</Text>
                        <Text style={tema.estilo(styles.comprobanteValor)}>
                            {(pago.tarjetaMarca ?? '').toUpperCase()} ···· {pago.tarjetaUltimos}
                            {pago.cuotas && pago.cuotas > 1 ? ` · ${pago.cuotas} cuotas` : ''}
                        </Text>
                    </View>
                ) : null}
                <View style={tema.estilo(styles.comprobanteLinea)}>
                    <Text style={tema.estilo(styles.comprobanteLabel)}>Importe</Text>
                    <Text style={tema.estilo(styles.comprobanteValor)}>{formatearARS(total)}</Text>
                </View>
                <View style={tema.estilo(styles.comprobanteLinea)}>
                    <Text style={tema.estilo(styles.comprobanteLabel)}>Envío</Text>
                    <Text style={tema.estilo(styles.comprobanteValor)}>{envioCodigo}</Text>
                </View>
            </View>

            <TouchableOpacity accessibilityRole="button" style={tema.estilo(styles.botonPrimario)} onPress={irASeguimiento}>
                <Text style={tema.estilo(styles.botonPrimarioTexto)}>Ver seguimiento del envío</Text>
            </TouchableOpacity>
        </View>
    );

    const renderVencido = () => (
        <View style={tema.estilo([styles.panel, { alignItems: 'center' }])}>
            <Text accessibilityRole="alert" style={tema.estilo(styles.exitoTitulo)}>El pedido venció</Text>
            <Text style={tema.estilo([styles.exitoSub, { textAlign: 'center' }])}>
                Terminó el plazo para pagar. Si ya hiciste el pago, revisá su estado antes de volver a cotizar.
            </Text>
            <TouchableOpacity accessibilityRole="button"
                style={tema.estilo([styles.botonPrimario, { marginTop: 18, alignSelf: 'stretch' }])}
                onPress={() => navigation.replace('SolicitudEnvio')}
            >
                <Text style={tema.estilo(styles.botonPrimarioTexto)}>Cotizar de nuevo</Text>
            </TouchableOpacity>
        </View>
    );

    const renderContenido = () => {
        if (bloqueo) return (
            <View style={tema.estilo(styles.panel)}>
                <Text accessibilityRole="alert" style={tema.estilo(styles.exitoSub)}>{bloqueo}</Text>
                <Boton texto="Actualizar estado" onPress={() => { setBloqueo(''); revisar(n => n + 1); }} />
                <Boton secundario texto="Ver detalle del envío" onPress={() => navigation.replace('DetalleEnvio', { codigo: envioCodigo })} />
            </View>
        );
        if (!envio) return <ActivityIndicator accessibilityLabel="Verificando cotización" color={tema.colores.acento} />;
        if (aprobado) return renderExito();
        if (vencido) return renderVencido();
        if (hayChofer === false) return (
            <View style={tema.estilo(styles.panel)}>
                <Text accessibilityRole="alert" style={tema.estilo(styles.exitoSub)}>
                    No hay choferes disponibles para esta carga. Podés actualizar o volver desde el detalle antes de que venza el pedido.
                </Text>
                <Boton texto="Actualizar estado" onPress={() => { setEnvio(null); revisar(n => n + 1); }} />
                <Boton secundario texto="Ver detalle del envío" onPress={() => navigation.replace('DetalleEnvio', { codigo: envioCodigo })} />
            </View>
        );
        if (pago && pago.estado !== 'pendiente') return (
            <View style={tema.estilo(styles.panel)}>
                <Text accessibilityRole="alert" style={tema.estilo(styles.exitoSub)}>Pago · {NOMBRE_ESTADO_PAGO_DETALLE[pago.estado]}</Text>
                {pago.estado === 'reembolsado'
                    ? <Boton texto="Ver detalle" onPress={() => navigation.replace('DetalleEnvio', { codigo: envioCodigo })} />
                    : <Boton texto="Volver a elegir método" onPress={volverASeleccion} />}
            </View>
        );
        if (metodo === 'tarjeta') return <FormularioTarjeta {...{ procesando, volverASeleccion, envioCodigo, total, ejecutar, setPago, mostrar }} cupon={cupon?.codigo} />;
        if (metodo && checkout) return renderCheckoutQr(checkout);
        if (metodo && procesando) {
            return (
                <View style={tema.estilo([styles.panel, { alignItems: 'center' }])}>
                    <ActivityIndicator color={tema.color(COLORS.accent)} size="large" />
                    <Text style={tema.estilo([styles.esperandoTexto, { marginTop: 14 }])}>Iniciando el pago…</Text>
                </View>
            );
        }
        return renderSelector();
    };

    return (
        <SafeAreaView style={tema.estilo(styles.safeArea)}>
            <EvitarTeclado
                style={tema.estilo({ flex: 1 })}
            >
                <ScrollView ref={scroll}
                    style={tema.estilo(styles.scroll)}
                    contentContainerStyle={styles.scrollContent}
                    keyboardShouldPersistTaps="handled"
                    showsVerticalScrollIndicator={false}
                >
                    {renderHeader()}
                    <View style={escritorio ? { flexDirection: 'row', gap: 24, alignItems: 'flex-start' } : undefined}>
                        {envio && <View style={escritorio ? { flex: 0.9, minWidth: 0 } : undefined}>
                            <ResumenPago {...{ envio, total, aprobado, vencido }} restante={restanteSeg}
                                descuento={(pago ? pago.descuento : conCupon?.descuento) ?? 0} cupon={cupon?.codigo} />
                        </View>}
                        <View style={escritorio ? { flex: 1.1, minWidth: 0 } : undefined}>{renderContenido()}</View>
                    </View>
                </ScrollView>
            </EvitarTeclado>

            <ToastStack toasts={toasts} onCerrar={cerrar} topOffset={56} />
        </SafeAreaView>
    );
}
