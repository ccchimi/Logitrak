import React, { useState } from "react";
import { Image, Text, View } from "react-native";
import { useTema } from "../hooks/useTema";
import Dialogo, { Acciones, useOperacion } from "./perfil/Dialogo";
import { s } from "./perfil/estilos";
import CampoFormulario from "./CampoFormulario";
import Boton from "./Boton";
import {
    activarDobleFactor,
    desactivarDobleFactor,
    iniciarDobleFactor,
    regenerarCodigosRespaldo,
    type EstadoDobleFactor,
} from '../services/dobleFactorService';
import { guardarArchivo } from '../services/descargas';
import { codigoCompleto, normalizarCodigo, secretoLegible, textoCodigosRespaldo } from '../helpers/dobleFactor';
import { DISENO as D, RADIOS } from '../theme/diseno';


export type AccionDobleFactor = 'activar' | 'desactivar' | 'codigos';

interface Props {
    accion: AccionDobleFactor | null;
    usuario: string;
    onClose: () => void;
    /** Avisa el nuevo estado y un mensaje para mostrar en la pantalla. */
    onCambio: (estado: EstadoDobleFactor, mensaje: string) => void;
}

type Paso = 'contrasena' | 'qr' | 'codigos';

const TITULOS: Record<AccionDobleFactor, string> = {
    activar: 'Activar la verificación en dos pasos',
    desactivar: 'Desactivar la verificación en dos pasos',
    codigos: 'Nuevos códigos de respaldo',
};

const ETAPAS: Record<Paso, string> = {
    contrasena: "1 de 3 · Identidad",
    qr: "2 de 3 · Vinculá tu app",
    codigos: "3 de 3 · Respaldo",
};

const DESCRIPCIONES: Record<AccionDobleFactor, string> = {
    activar: "Para ingresar vas a usar tu contraseña y un código que cambia cada 30 segundos. Tené a mano una app como Google Authenticator, Microsoft Authenticator o Authy.",
    desactivar: "Confirmá con tu contraseña y un código. Después solo necesitarás la contraseña para ingresar.",
    codigos: "Confirmá con tu contraseña y un código. Los códigos de respaldo anteriores dejarán de funcionar.",
};

const ACCIONES: Record<AccionDobleFactor, string> = {
    activar: "Continuar",
    desactivar: "Desactivar",
    codigos: "Generar códigos",
};

export default function DobleFactorModal(props: Props) {
    return props.accion ? <Flujo key={props.accion} {...props} accion={props.accion} /> : null;
}

function Flujo({ accion, usuario, onClose, onCambio }: Props & { accion: AccionDobleFactor }) {
    const tema = useTema();
    const { ocupado, error, setError, ejecutar } = useOperacion();
    const [descarga, setDescarga] = useState("");
    const [paso, setPaso] = useState<Paso>('contrasena');
    const [contrasena, setContrasena] = useState('');
    const [codigo, setCodigo] = useState('');
    const [qr, setQr] = useState<{ imagen: string; secreto: string } | null>(null);
    const [respaldo, setRespaldo] = useState<string[]>([]);
    const [estadoFinal, setEstadoFinal] = useState<EstadoDobleFactor | null>(null);
    // Los códigos de respaldo se muestran una sola vez: al cerrar, recién ahí se avisa el cambio.
    const cerrar = () => {
        if (ocupado) return;
        if (estadoFinal) {
            onCambio(
                estadoFinal,
                accion === 'activar'
                    ? 'Activaste la verificación en dos pasos. Desde ahora, al ingresar te vamos a pedir el código.'
                    : 'Generaste códigos de respaldo nuevos. Los anteriores ya no sirven.',
            );
        }
        onClose();
    };

    const conCodigo = () => {
        if (!codigoCompleto(codigo)) {
            setError('Ingresá los 6 dígitos de tu app o un código de respaldo.');
            return null;
        }
        return normalizarCodigo(codigo);
    };

    const continuar = () => ejecutar(async () => {
        if (accion === 'activar' && paso === 'contrasena') {
            if (!contrasena) return setError('Ingresá tu contraseña.');
            const r = await iniciarDobleFactor(contrasena);
            if (!r.exito) return setError(r.error);
            setQr({ imagen: r.qr, secreto: r.secreto });
            setContrasena('');
            setPaso('qr');
            return;
        }
        if (accion === 'activar' && paso === 'qr') {
            if (!/^\d{6}$/.test(normalizarCodigo(codigo))) return setError('Ingresá el código de 6 dígitos que muestra la app.');
            const r = await activarDobleFactor(normalizarCodigo(codigo));
            if (!r.exito) return setError(r.error);
            setCodigo('');
            setQr(null);
            setRespaldo(r.codigosRespaldo);
            setEstadoFinal(r.dobleFactor);
            setPaso('codigos');
            return;
        }
        // Desactivar o regenerar: contraseña + código, en un solo paso.
        if (!contrasena) return setError('Ingresá tu contraseña.');
        const c = conCodigo();
        if (!c) return;
        if (accion === 'desactivar') {
            const r = await desactivarDobleFactor(contrasena, c);
            if (!r.exito) return setError(r.error);
            onCambio(r.dobleFactor, 'Desactivaste la verificación en dos pasos. Ahora alcanza con la contraseña para ingresar.');
            onClose();
            return;
        }
        const r = await regenerarCodigosRespaldo(contrasena, c);
        if (!r.exito) return setError(r.error);
        setContrasena('');
        setCodigo('');
        setQr(null);
        setRespaldo(r.codigosRespaldo);
        setEstadoFinal(r.dobleFactor);
        setPaso('codigos');
    });

    const descargarCodigos = () => ejecutar(async () => {
        setDescarga('');
        const r = await guardarArchivo('logitrak-codigos-de-respaldo.txt', textoCodigosRespaldo(usuario, respaldo), 'text/plain');
        if (!r.exito) setError(r.error);
        else setDescarga(r.mensaje);
    });

    const activar = accion === "activar";
    const desactivar = accion === "desactivar";
    const mostrarCodigos = paso === "codigos";
    const soloApp = paso === "qr";
    const respaldoEtapa = mostrarCodigos ? "Respaldo" : undefined;
    const etapa = activar ? ETAPAS[paso] : respaldoEtapa;

    return (
        <Dialogo titulo={mostrarCodigos ? "Códigos de respaldo" : TITULOS[accion]}
            etapa={etapa} icono="lock" ocupado={ocupado} peligro={desactivar} onCerrar={cerrar}>
            {paso === "contrasena" && (
                <>
                    <Text style={tema.estilo(s.description)}>
                        {DESCRIPCIONES[accion]}
                    </Text>
                    <CampoFormulario label="Contraseña actual" revelarClave autoComplete="current-password"
                        autoCapitalize="none" autoCorrect={false} editable={!ocupado}
                        value={contrasena} onChangeText={v => { setContrasena(v); setError(""); }}
                        onSubmitEditing={activar ? continuar : undefined} />
                </>
            )}
            {soloApp && qr && (
                <>
                    <Text style={tema.estilo(s.description)}>Agregá una cuenta en tu app autenticadora y escaneá el QR.</Text>
                    <View style={{ alignSelf: "center", backgroundColor: "#fff", padding: 10, borderRadius: RADIOS.imagen }}>
                        <Image source={{ uri: qr.imagen }} style={{ width: 200, height: 200 }}
                            accessibilityLabel="Código QR para la app autenticadora" />
                    </View>
                    <Text style={tema.estilo(s.description)}>También podés ingresar esta clave manualmente y elegir la opción basada en tiempo.</Text>
                    <Text selectable style={[s.value, { color: tema.colores.acento, textAlign: "center" }]}>
                        {secretoLegible(qr.secreto)}
                    </Text>
                </>
            )}
            {!mostrarCodigos && (soloApp || !activar) && (
                <CampoFormulario apilado label={soloApp ? "Código de 6 dígitos de la app" : "Código de la app o de respaldo"}
                    autoCapitalize="none" autoCorrect={false} autoComplete="one-time-code" textContentType="oneTimeCode"
                    keyboardType={soloApp ? "number-pad" : "default"} maxLength={soloApp ? 7 : 12}
                    editable={!ocupado} value={codigo} onChangeText={v => { setCodigo(v); setError(""); }}
                    onSubmitEditing={continuar} />
            )}
            {mostrarCodigos && (
                <>
                    <Text style={tema.estilo(s.description)}>
                        Guardá estos códigos en un lugar seguro. Cada uno permite ingresar una sola vez si perdés el teléfono. No volveremos a mostrarlos.
                    </Text>
                    <View style={s.links}>
                        {respaldo.map(c => (
                            <Text key={c} selectable style={tema.estilo([s.value, {
                                backgroundColor: D.profundo, textAlign: "center", flexGrow: 1,
                                flexBasis: "45%", padding: 8, borderRadius: RADIOS.contenedor,
                            }])}>{c}</Text>
                        ))}
                    </View>
                    {respaldo.length ? (
                        <Boton texto="Descargar los códigos (.txt)" secundario ocupado={ocupado} onPress={descargarCodigos} />
                    ) : (
                        <Text accessibilityRole="alert" style={tema.estilo(s.warning)}>No recibimos códigos. Generá nuevos desde Seguridad.</Text>
                    )}
                    {!!descarga && <Text role="status" style={tema.estilo(s.success)}>{descarga}</Text>}
                </>
            )}
            {!!error && <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={tema.estilo(s.warning)}>{error}</Text>}
            {mostrarCodigos ? (
                <Boton texto={respaldo.length ? "Ya los guardé" : "Cerrar"} disabled={ocupado} onPress={cerrar} />
            ) : (
                <Acciones texto={soloApp ? "Activar" : ACCIONES[accion]}
                    ocupado={ocupado} peligro={desactivar} onCerrar={cerrar} onConfirmar={continuar} />
            )}
        </Dialogo>
    );
}
