import { RADIOS } from "../theme/diseno";
import ControlesMapa from './envio/ControlesMapa';
import { useMovimientoReducido } from '../hooks/useMovimientoReducido';
import { useTema } from "../hooks/useTema";
import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { analizarDireccion } from '../services/botLogistica';
import { calcularRumbo, type Coordenada, type PuntoRuta } from '../services/seguimientoService';
import { ubicacionVieja, type UbicacionChofer } from '../helpers/ubicacion';


const WEB_MAPS_KEY = process.env.EXPO_PUBLIC_GOOGLE_MAPS_WEB_KEY?.trim();

export interface EventoMapa {
    tipo: 'exito' | 'info' | 'alerta' | 'error';
    titulo: string;
    detalle?: string;
}

interface Props {
    origen: PuntoRuta;
    destino: PuntoRuta;
    chofer: string;
    onEvento?: (evento: EventoMapa) => void;
    compacto?: boolean;
    /**
     * Posición real del chofer. Sin la prop (undefined) el mapa es una
     * demostración y anima el recorrido; con null espera la primera posición.
     */
    ubicacionChofer?: UbicacionChofer | null;
}

interface MarcadoresChofer {
    maps: any;
    marcador: any;
    flecha: any;
    mapa: any;
    anterior: Coordenada | null;
    rumbo: number | null;
    centrado: boolean;
}

let promesaGoogleMaps: Promise<any> | null = null;

function cargarGoogleMaps(clave: string): Promise<any> {
    const w = window as any;
    if (w.google?.maps?.Map) return Promise.resolve(w.google.maps);
    if (promesaGoogleMaps) return promesaGoogleMaps;

    promesaGoogleMaps = new Promise((resolve, reject) => {
        const nombreCallback = '__logitrakMapsListo';
        w[nombreCallback] = () => resolve(w.google.maps);

        const script = document.createElement('script');
        script.src =
            'https://maps.googleapis.com/maps/api/js' +
            `?key=${encodeURIComponent(clave)}&language=es&region=AR&callback=${nombreCallback}`;
        script.async = true;
        script.onerror = () => {
            promesaGoogleMaps = null;
            reject(new Error('No se pudo descargar el SDK de Google Maps.'));
        };
        document.head.appendChild(script);
    });

    return promesaGoogleMaps;
}

const ESTILO_NOCTURNO = [
    { elementType: 'geometry', stylers: [{ color: '#161616' }] },
    { elementType: 'labels.text.fill', stylers: [{ color: '#8a8880' }] },
    { elementType: 'labels.text.stroke', stylers: [{ color: '#0e0e0e' }] },
    { featureType: 'administrative', elementType: 'geometry', stylers: [{ color: '#3a3a3a' }] },
    { featureType: 'poi', elementType: 'labels.text.fill', stylers: [{ color: '#6e6c64' }] },
    { featureType: 'poi.park', elementType: 'geometry', stylers: [{ color: '#142117' }] },
    { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#262626' }] },
    { featureType: 'road', elementType: 'geometry.stroke', stylers: [{ color: '#1b1b1b' }] },
    { featureType: 'road', elementType: 'labels.text.fill', stylers: [{ color: '#9a988f' }] },
    { featureType: 'road.highway', elementType: 'geometry', stylers: [{ color: '#3d3415' }] },
    { featureType: 'road.highway', elementType: 'geometry.stroke', stylers: [{ color: '#2b2511' }] },
    { featureType: 'road.highway', elementType: 'labels.text.fill', stylers: [{ color: '#d6b94c' }] },
    { featureType: 'transit', elementType: 'geometry', stylers: [{ color: '#222222' }] },
    { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#0b1620' }] },
    { featureType: 'water', elementType: 'labels.text.fill', stylers: [{ color: '#4a5b6b' }] },
];

const PIN_PATH = 'M 0,0 C -2,-20 -10,-22 -10,-30 A 10,10 0 1,1 10,-30 C 10,-22 2,-20 0,0 z';

interface PuntoResuelto {
    lat: number;
    lng: number;
    etiqueta: string;
    aproximado: boolean;
}

async function resolverPunto(geocoder: any, punto: PuntoRuta): Promise<PuntoResuelto | null> {
    if (punto.latitude !== 0 || punto.longitude !== 0) {
        return { lat: punto.latitude, lng: punto.longitude, etiqueta: punto.direccion, aproximado: false };
    }

    try {
        const respuesta = await geocoder.geocode({ address: punto.direccion, region: 'AR' });
        const resultado = respuesta?.results?.[0];
        if (resultado) {
            const loc = resultado.geometry.location;
            return { lat: loc.lat(), lng: loc.lng(), etiqueta: punto.direccion, aproximado: false };
        }
    } catch {
    }

    const analisis = analizarDireccion(punto.direccion);
    if (analisis.localidad) {
        return {
            lat: analisis.localidad.lat,
            lng: analisis.localidad.lng,
            etiqueta: `${punto.direccion} (centro de ${analisis.localidad.nombre})`,
            aproximado: true,
        };
    }

    return null;
}

function moverChofer(m: MarcadoresChofer, u: UbicacionChofer | null) {
    if (!u) {
        m.marcador.setMap(null);
        m.flecha.setMap(null);
        m.anterior = null;
        return;
    }
    const actual = { latitude: u.lat, longitude: u.lng };
    const anterior = m.anterior;
    const seMovio = anterior !== null && (anterior.latitude !== actual.latitude || anterior.longitude !== actual.longitude);
    // Sin rumbo del GPS se calcula con la posición anterior; si el sondeo
    // repite la misma posición, se mantiene el último rumbo conocido.
    const rumbo = u.rumbo ?? (seMovio ? calcularRumbo(anterior!, actual) : m.rumbo);
    m.rumbo = rumbo;
    m.anterior = actual;
    const vieja = ubicacionVieja(u);

    m.marcador.setPosition({ lat: u.lat, lng: u.lng });
    m.marcador.setOpacity(vieja ? 0.5 : 1);
    m.marcador.setTitle(vieja ? 'Última ubicación conocida del chofer' : 'Chofer');
    if (!m.marcador.getMap()) m.marcador.setMap(m.mapa);

    if (rumbo === null || vieja) {
        m.flecha.setMap(null);
    } else {
        const rad = (rumbo * Math.PI) / 180;
        m.flecha.setPosition({ lat: u.lat + Math.cos(rad) * 0.00035, lng: u.lng + Math.sin(rad) * 0.00045 });
        m.flecha.setIcon({
            path: m.maps.SymbolPath.FORWARD_CLOSED_ARROW,
            scale: 4,
            fillColor: '#FFDE00',
            fillOpacity: 1,
            strokeColor: '#FFDE00',
            strokeWeight: 1,
            rotation: rumbo,
        });
        if (!m.flecha.getMap()) m.flecha.setMap(m.mapa);
    }

    // La primera vez que aparece, se asegura de que el chofer quede a la vista.
    if (!m.centrado) {
        m.centrado = true;
        const limites = m.mapa.getBounds?.();
        if (limites && !limites.contains({ lat: u.lat, lng: u.lng })) {
            limites.extend({ lat: u.lat, lng: u.lng });
            m.mapa.fitBounds(limites, 60);
        }
    }
}

export default function MapaSeguimiento({ origen, destino, chofer, onEvento, compacto = false, ubicacionChofer }: Props) {
    const reducido = useMovimientoReducido();
    const enVivo = ubicacionChofer !== undefined;
    const nombre = enVivo ? "Chofer" : chofer;
    const choferRef = useRef<MarcadoresChofer | null>(null);
    const ubicacionRef = useRef(ubicacionChofer);
    useEffect(() => { ubicacionRef.current = ubicacionChofer; }, [ubicacionChofer]);
  const tema = useTema();
    const centrarRuta = useRef<() => void>(() => {});
    const mapaRef = useRef<any>(null);
    const temaActual = useRef(tema.claro);
    useEffect(() => { temaActual.current = tema.claro; }, [tema.claro]);
    useEffect(() => { mapaRef.current?.setOptions({ styles: tema.claro ? [] : ESTILO_NOCTURNO }); }, [tema.claro]);
    const contenedorRef = useRef<HTMLDivElement | null>(null);
    const limpiezaRef = useRef<(() => void) | null>(null);
    const eventoRef = useRef(onEvento);
    useEffect(() => { eventoRef.current = onEvento; }, [onEvento]);

    const [estado, setEstado] = useState<'cargando' | 'listo' | 'error'>('cargando');
    const [mensajeError, setMensajeError] = useState('');

    useEffect(() => {
        let activo = true;
        const emitir = (evento: EventoMapa) => {
            if (activo) eventoRef.current?.(evento);
        };

        const fallar = (mensaje: string) => {
            if (!activo) return;
            setMensajeError(mensaje);
            setEstado('error');
            emitir({ tipo: 'error', titulo: 'Problema con el mapa', detalle: mensaje });
        };

        // El usuario ve un mensaje que entiende; el detalle técnico (qué clave
        // falta o fue rechazada) queda en la consola para quien mantiene la app.
        const NO_DISPONIBLE = 'El mapa no está disponible en este momento. El estado del envío se sigue actualizando.';
        if (!WEB_MAPS_KEY) {
            console.warn('Mapa: falta EXPO_PUBLIC_GOOGLE_MAPS_WEB_KEY en el entorno de la Web App.');
            fallar(NO_DISPONIBLE);
            return;
        }

        (window as any).gm_authFailure = () => {
            console.warn('Mapa: Google rechazó la clave web (revisar la API key y sus restricciones).');
            fallar(NO_DISPONIBLE);
        };

        (async () => {
            let maps: any;
            try {
                maps = await cargarGoogleMaps(WEB_MAPS_KEY);
            } catch {
                fallar('No se pudo descargar Google Maps. Revisá la conexión a internet.');
                return;
            }
            if (!activo || !contenedorRef.current) return;

            const geocoder = new maps.Geocoder();
            const [puntoOrigen, puntoDestino] = await Promise.all([
                resolverPunto(geocoder, origen),
                resolverPunto(geocoder, destino),
            ]);
            if (!activo) return;

            if (!puntoOrigen || !puntoDestino) {
                const faltan = [
                    !puntoOrigen ? `el origen ("${origen.direccion}")` : null,
                    !puntoDestino ? `el destino ("${destino.direccion}")` : null,
                ].filter(Boolean);
                fallar(`No se pudo ubicar ${faltan.join(' ni ')} en el mapa.`);
                return;
            }

            if (puntoOrigen.aproximado || puntoDestino.aproximado) {
                emitir({
                    tipo: 'alerta',
                    titulo: 'Ubicación aproximada',
                    detalle: 'Una de las direcciones se ubicó por su localidad, no por la altura exacta.',
                });
            }

            const mapa = new maps.Map(contenedorRef.current, {
                center: {
                    lat: (puntoOrigen.lat + puntoDestino.lat) / 2,
                    lng: (puntoOrigen.lng + puntoDestino.lng) / 2,
                },
                zoom: 12,
                styles: temaActual.current ? [] : ESTILO_NOCTURNO,
                disableDefaultUI: true,
                zoomControl: !compacto,
                zoomControlOptions: { position: maps.ControlPosition.RIGHT_CENTER },
                gestureHandling: compacto ? 'none' : 'auto',
                keyboardShortcuts: !compacto,
                clickableIcons: !compacto,
                backgroundColor: '#0E0E0E',
            });

            mapaRef.current = mapa;
            const crearPin = (color: string) => ({
                path: PIN_PATH,
                fillColor: color,
                fillOpacity: 1,
                strokeColor: '#0E0E0E',
                strokeWeight: 1.6,
                scale: 1.25,
                anchor: new maps.Point(0, 0),
            });

            const marcadorOrigen = new maps.Marker({
                map: mapa,
                position: { lat: puntoOrigen.lat, lng: puntoOrigen.lng },
                title: `Retiro: ${puntoOrigen.etiqueta}`,
                icon: crearPin('#FFDE00'),
            });

            const marcadorDestino = new maps.Marker({
                map: mapa,
                position: { lat: puntoDestino.lat, lng: puntoDestino.lng },
                title: `Entrega: ${puntoDestino.etiqueta}`,
                icon: crearPin('#10B981'),
            });

            const informacion = (titulo: string, direccion: string) => {
                const content = document.createElement('div');
                content.style.color = '#111';
                content.textContent = titulo + ' · ' + direccion;
                return new maps.InfoWindow({ content });
            };
            const infoOrigen = informacion('Retiro', puntoOrigen.etiqueta);
            const infoDestino = informacion('Entrega', puntoDestino.etiqueta);
            marcadorOrigen.addListener('click', () => infoOrigen.open({ map: mapa, anchor: marcadorOrigen }));
            marcadorDestino.addListener('click', () => infoDestino.open({ map: mapa, anchor: marcadorDestino }));

            let ruta: Coordenada[] = [];
            let polilinea: any = null;

            try {
                const directions = new maps.DirectionsService();
                const resultado = await directions.route({
                    origin: { lat: puntoOrigen.lat, lng: puntoOrigen.lng },
                    destination: { lat: puntoDestino.lat, lng: puntoDestino.lng },
                    travelMode: maps.TravelMode.DRIVING,
                });
                const camino = resultado?.routes?.[0]?.overview_path ?? [];
                ruta = camino.map((p: any) => ({ latitude: p.lat(), longitude: p.lng() }));
            } catch {
                ruta = [];
            }
            if (!activo) return;

            const esRutaReal = ruta.length > 1;
            if (!esRutaReal) {
                ruta = [
                    { latitude: puntoOrigen.lat, longitude: puntoOrigen.lng },
                    { latitude: puntoDestino.lat, longitude: puntoDestino.lng },
                ];
                emitir({
                    tipo: 'info',
                    titulo: 'Ruta estimada',
                    detalle: 'No se pudo trazar la ruta por calles; se muestra el trayecto directo.',
                });
            } else {
                emitir({
                    tipo: 'exito',
                    titulo: 'Ruta trazada',
                    detalle: 'Recorrido calculado por calles con Google Directions.',
                });
            }

            polilinea = new maps.Polyline({
                map: mapa,
                path: ruta.map((p) => ({ lat: p.latitude, lng: p.longitude })),
                geodesic: !esRutaReal,
                strokeColor: '#FFDE00',
                strokeOpacity: 0.9,
                strokeWeight: 4,
            });

            const limites = new maps.LatLngBounds();
            ruta.forEach((p) => limites.extend({ lat: p.latitude, lng: p.longitude }));
            centrarRuta.current = () => mapa.fitBounds(
                limites,
                compacto ? { top: 26, right: 22, bottom: 26, left: 22 } : { top: 46, right: 44, bottom: 34, left: 32 }
            );

            centrarRuta.current();
            const marcadorChofer = new maps.Marker({
                map: enVivo ? null : mapa,
                position: { lat: ruta[0].latitude, lng: ruta[0].longitude },
                title: nombre,
                zIndex: 60,
                icon: {
                    path: maps.SymbolPath.CIRCLE,
                    scale: 15,
                    fillColor: '#0E0E0E',
                    fillOpacity: 1,
                    strokeColor: '#FFDE00',
                    strokeWeight: 2.5,
                },
                label: { text: '\u25CF', fontSize: '16px' },
            });

            const flecha = new maps.Marker({
                map: enVivo ? null : mapa,
                position: { lat: ruta[0].latitude, lng: ruta[0].longitude },
                zIndex: 59,
                clickable: false,
                icon: {
                    path: maps.SymbolPath.FORWARD_CLOSED_ARROW,
                    scale: 4,
                    fillColor: '#FFDE00',
                    fillOpacity: 1,
                    strokeColor: '#FFDE00',
                    strokeWeight: 1,
                    rotation: 0,
                },
            });

            choferRef.current = { maps, marcador: marcadorChofer, flecha, mapa, anterior: null, rumbo: null, centrado: false };
            if (enVivo) moverChofer(choferRef.current, ubicacionRef.current ?? null);

            let indice = 0;
            const paso = Math.max(1, Math.floor(ruta.length / 120));
            const intervalo = enVivo || reducido ? null : setInterval(() => {
                indice = indice + paso >= ruta.length ? 0 : indice + paso;
                const actual = ruta[indice];
                const siguiente = ruta[Math.min(indice + paso, ruta.length - 1)];
                marcadorChofer.setPosition({ lat: actual.latitude, lng: actual.longitude });

                const rumbo = calcularRumbo(actual, siguiente);
                const desplazado = {
                    lat: actual.latitude + (siguiente.latitude - actual.latitude) * 0.35,
                    lng: actual.longitude + (siguiente.longitude - actual.longitude) * 0.35,
                };
                flecha.setPosition(desplazado);
                flecha.setIcon({
                    path: maps.SymbolPath.FORWARD_CLOSED_ARROW,
                    scale: 4,
                    fillColor: '#FFDE00',
                    fillOpacity: 1,
                    strokeColor: '#FFDE00',
                    strokeWeight: 1,
                    rotation: rumbo,
                });
            }, 250);

            limpiezaRef.current = () => {
                if (intervalo) clearInterval(intervalo);
                choferRef.current = null;
                marcadorOrigen.setMap(null);
                marcadorDestino.setMap(null);
                marcadorChofer.setMap(null);
                flecha.setMap(null);
                if (polilinea) polilinea.setMap(null);
            };

            setEstado('listo');
        })();

        return () => {
            activo = false;
            limpiezaRef.current?.();
            limpiezaRef.current = null;
        };
    }, [origen, destino, compacto, enVivo, reducido, nombre]);

    useEffect(() => {
        if (enVivo && choferRef.current) moverChofer(choferRef.current, ubicacionChofer ?? null);
    }, [enVivo, ubicacionChofer]);

    return (
        <>
        <View style={tema.estilo(estilos.contenedor)}>
            <div ref={contenedorRef} aria-label="Mapa del recorrido" style={{ width: '100%', height: '100%' }} />

            {estado === 'cargando' && (
                <View style={tema.estilo(estilos.overlay)}>
                    <ActivityIndicator color={tema.color("#FFDE00")} size={compacto ? 'small' : 'large'} />
                    {!compacto && <Text style={tema.estilo(estilos.overlayTexto)}>Cargando mapa…</Text>}
                </View>
            )}

            {estado === 'error' && (
                <ScrollView style={StyleSheet.absoluteFill} contentContainerStyle={tema.estilo([estilos.overlay, { position: 'relative', flexGrow: 1 }])}>
                    <Text style={tema.estilo(estilos.errorIcono)}>—</Text>
                    <Text style={tema.estilo(estilos.errorTitulo)}>No pudimos mostrar el mapa</Text>
                    <Text style={tema.estilo(estilos.errorTexto)}>{mensajeError}</Text>

                    <View style={tema.estilo(estilos.rutaFallback)}>
                        <Text style={tema.estilo(estilos.rutaPunto)}>Retiro: {origen.direccion}</Text>
                        <Text style={tema.estilo(estilos.rutaFlecha)}>↓</Text>
                        <Text style={tema.estilo(estilos.rutaPunto)}>Entrega: {destino.direccion}</Text>
                    </View>
                </ScrollView>
            )}
        </View>
        {!compacto && estado === 'listo' && <ControlesMapa
            ruta={() => centrarRuta.current()}
            chofer={ubicacionChofer ? () => mapaRef.current?.setCenter({ lat: ubicacionChofer.lat, lng: ubicacionChofer.lng }) : undefined}
        />}
        </>
    );
}

const estilos = StyleSheet.create({
    contenedor: {
        flex: 1,
        backgroundColor: '#0E0E0E',
    },

    overlay: {
        ...StyleSheet.absoluteFill,
        backgroundColor: '#0E0E0E',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 24,
    },

    overlayTexto: {
        color: 'rgba(255, 255, 255, 0.6)',
        fontSize: 14,
        marginTop: 14,
        fontFamily: 'DMSans_500Medium',
    },

    errorIcono: { fontSize: 40, marginBottom: 12 },

    errorTitulo: {
        color: '#FFFFFF',
        fontSize: 17,
        fontFamily: 'DMSans_700Bold',
        marginBottom: 6,
        textAlign: 'center',
    },

    errorTexto: {
        color: 'rgba(255, 255, 255, 0.6)',
        fontSize: 13,
        lineHeight: 19,
        textAlign: 'center',
        maxWidth: 420,
        marginBottom: 20,
        fontFamily: 'DMSans_400Regular',
    },

    rutaFallback: {
        alignItems: 'center',
        backgroundColor: '#161616',
        borderWidth: 1,
        borderColor: 'rgba(255, 215, 0, 0.3)',
        paddingVertical: 16,
        paddingHorizontal: 24,
        borderRadius: RADIOS.contenedor,
    },

    rutaPunto: {
        fontSize: 14,
        color: '#FFFFFF',
        fontFamily: 'DMSans_500Medium',
        textAlign: 'center',
    },

    rutaFlecha: {
        fontSize: 18,
        color: '#FFDE00',
        marginVertical: 4,
    },
});
