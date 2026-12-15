import { useCallback, useRef, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { impago, normalizar, obtenerPanelEnvios, puedePagar, verificarViaje, type Filtro, type Viaje } from '../services/viajesService';
import type { Envio } from '../services/enviosService';

async function reunirPaginas({ filtro, q, desc, vigente, desde, objetivo }: {
    filtro: Filtro; q: string; desc: boolean; vigente: () => boolean; desde: string | null; objetivo: number;
}) {
    const encontrados = new Map<string, Viaje>();
    const cursores = new Set<string>();
    do {
        const pagina = await obtenerPanelEnvios(filtro, q, desde, vigente);
        if (!vigente()) return null;
        for (const v of pagina.viajes) encontrados.set(v.envio.codigo, v);
        if (desde) cursores.add(desde);
        desde = pagina.siguiente;
        if (desde && cursores.has(desde)) throw new Error('No se pudo avanzar en el listado.');
    } while (desde && (!desc || encontrados.size < objetivo));
    const nuevos = Array.from(encontrados.values());
    return { nuevos: desc ? nuevos : nuevos.reverse(), siguiente: desde };
}

export function useViajes(clienteId: number | undefined, filtro: Filtro, texto: string, desc: boolean) {
    const q = normalizar(texto);
    const [viajes, setViajes] = useState<Viaje[]>([]);
    const [mas, setMas] = useState(false);
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState('');
    const [aviso, setAviso] = useState('');
    const [verificando, setVerificando] = useState('');
    const sesion = useRef(0);
    const ocupado = useRef(false);
    const fondo = useRef(false);
    const [limite, setLimite] = useState(20);

    function interrumpirFondo() {
        if (!fondo.current) return;
        sesion.current++;
        ocupado.current = false;
        fondo.current = false;
    }
    const cursor = useRef<string | null>(null);
    const cantidad = useRef(0);
    const reintentarMas = useRef(false);

    const cargar = useCallback(async (agregar = false, silencioso = false) => {
        if (!silencioso) interrumpirFondo();
        if (ocupado.current) return;
        ocupado.current = true;
        fondo.current = silencioso;
        const id = sesion.current;
        const vigente = () => sesion.current === id;
        if (!silencioso) {
            setCargando(true);
            setAviso('');
        }
        setError('');
        try {
            const pagina = await reunirPaginas({
                filtro, q, desc, vigente, desde: agregar ? cursor.current : null,
                objetivo: agregar ? 1 : Math.max(1, cantidad.current),
            });
            if (!pagina || !vigente()) return;
            const { nuevos, siguiente } = pagina;
            cursor.current = siguiente;
            setMas(!!siguiente);
            cantidad.current = (agregar ? cantidad.current : 0) + nuevos.length;
            setViajes(prev => {
                if (!agregar) return nuevos;
                return [...new Map([...prev, ...nuevos].map(v => [v.envio.codigo, v])).values()];
            });
        } catch (e) {
            if (vigente()) {
                reintentarMas.current = agregar;
                setError(e instanceof Error ? e.message : 'No pudimos cargar los envíos.');
            }
        } finally {
            if (vigente()) {
                ocupado.current = false;
                fondo.current = false;
                setCargando(false);
            }
        }
    }, [filtro, q, desc]);

    useFocusEffect(useCallback(() => {
        cursor.current = null;
        cantidad.current = 0;
        setLimite(20);
        setViajes([]);
        setMas(false);
        setCargando(true);
        setVerificando('');
        setAviso('');
        setError('');
        if (clienteId == null) {
            setCargando(false);
            setError('Iniciá sesión para consultar tus envíos.');
            return;
        }
        const espera = setTimeout(() => void cargar(), q ? 300 : 0);
        return () => {
            clearTimeout(espera);
            fondo.current = false;
            sesion.current++;
            ocupado.current = false;
        };
    }, [cargar, clienteId, q]));

    const activos = viajes.some(v => v.estado === 'Buscando chofer' || impago(v.envio));
    useFocusEffect(useCallback(() => {
        if (!activos || error) return;
        const reloj = setInterval(() => void cargar(false, true), 15000);
        return () => clearInterval(reloj);
    }, [activos, error, cargar]));

    async function pagar(codigo: string, abrir: (envio: Envio) => void) {
        interrumpirFondo();
        if (ocupado.current) return;
        ocupado.current = true;
        const id = sesion.current;
        setVerificando(codigo);
        setAviso('');
        try {
            const v = await verificarViaje(codigo);
            if (id !== sesion.current) return;
            if (!v) {
                setAviso('No pudimos verificar el pago. Volvé a intentarlo.');
                return;
            }
            setViajes(prev => prev.map(item => item.envio.codigo === codigo ? v : item)
                .filter(item => !item.envio.archivadoEn && (filtro === 'Todos' || item.estado === filtro)));
            if (puedePagar(v, clienteId)) abrir(v.envio);
            else setAviso('El pago ya no está disponible. Revisá el estado del envío.');
        } catch {
            if (id === sesion.current) setAviso('No pudimos verificar el pago. Volvé a intentarlo.');
        } finally {
            if (id === sesion.current) {
                ocupado.current = false;
                setVerificando('');
            }
        }
    }

    return {
        viajes: desc ? viajes : viajes.slice(0, limite),
        mas: desc ? mas : viajes.length > limite,
        cargando, error, aviso, verificando, pagar,
        cargarMas: () => desc ? cargar(true) : setLimite(n => n + 20),
        reintentar: () => cargar(reintentarMas.current),
    };
}
