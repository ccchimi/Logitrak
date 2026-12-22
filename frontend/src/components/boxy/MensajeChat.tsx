import { useTema } from "../../hooks/useTema";
import React from 'react';
import { Animated, Text, TouchableOpacity, View } from 'react-native';
import { styles } from '../../styles/SolicitudEnvioStyles';
import { BOT_META, Cotizacion } from '../../services/botLogistica';
import Icono from '../Icono';
import AvatarBoxy from './AvatarBoxy';
import TarjetaCotizacion from './TarjetaCotizacion';
import { CampoEnvio, NOMBRE_CAMPO } from '../../helpers/pasosSolicitudEnvio';

export type ChatMessage = {
    id: string;
    sender: 'bot' | 'user';
    text: string;
    kind?: 'normal' | 'thinking' | 'result';
    result?: Cotizacion;
    /** Dato que respondió este mensaje del usuario; si está, se puede tocar para corregirlo. */
    campo?: CampoEnvio;
    editado?: boolean;
};

type Props = {
    mensaje: ChatMessage;
    opacidadPensando: Animated.Value;
    confirmando: boolean;
    onConfirmar: (resultado: Cotizacion) => void;
    /** Si se puede corregir ahora (Boxy no está escribiendo ni cotizando). */
    puedeCorregir?: boolean;
    onCorregir?: (campo: CampoEnvio) => void;
    /** La cotización del mensaje fue reemplazada por una más nueva. */
    reemplazada?: boolean;
};

const avisoEdicion = (editado?: boolean) => editado ? 'Editado · Tocá para corregir' : 'Tocá para corregir';

export default function MensajeChat({
    mensaje,
    opacidadPensando,
    confirmando,
    onConfirmar,
    puedeCorregir = false,
    onCorregir,
    reemplazada = false,
}: Props) {
  const tema = useTema();
    const aviso = avisoEdicion(mensaje.editado);
    const isBot = mensaje.sender === 'bot';

    return (
        <View style={tema.estilo([styles.messageRow, isBot ? styles.botRow : styles.userRow])}>
            {isBot && <AvatarBoxy />}

            <View
                style={tema.estilo([
                    styles.messageContent,
                    isBot ? styles.botMessageContent : styles.userMessageContent,
                    // La tarjeta de la cotización usa todo el ancho: con el 76 % el
                    // desglose quedaba apretado en el teléfono.
                    mensaje.result && styles.messageContentCotizacion,
                ])}
            >
                <Text style={tema.estilo(styles.messageAuthor)}>{isBot ? BOT_META.nombre : 'Vos'}</Text>

                {mensaje.kind === 'thinking' ? (
                    <Animated.Text accessibilityLiveRegion="polite" style={tema.estilo([styles.thinkingText, { opacity: opacidadPensando }])}>
                        Analizando...
                    </Animated.Text>
                ) : (
                    <>
                        {mensaje.campo && onCorregir ? (
                            <TouchableOpacity
                                style={tema.estilo(styles.respuestaEditable)}
                                accessibilityRole="button"
                                accessibilityLabel={`Corregir ${NOMBRE_CAMPO[mensaje.campo]}: ${mensaje.text}`}
                                accessibilityState={{ disabled: !puedeCorregir }}
                                disabled={!puedeCorregir}
                                onPress={() => mensaje.campo && onCorregir(mensaje.campo)}
                            >
                                <Text style={tema.estilo(styles.userMessageText)}>{mensaje.text}</Text>
                                <Text style={tema.estilo(styles.respuestaEditableAviso)}><Icono nombre="edit" size={14} /> {aviso}</Text>
                            </TouchableOpacity>
                        ) : (
                            <Text style={tema.estilo(isBot ? styles.botMessageText : styles.userMessageText)}>
                                {mensaje.text}
                            </Text>
                        )}

                        {mensaje.result ? (
                            <TarjetaCotizacion
                                resultado={mensaje.result}
                                confirmando={confirmando}
                                onConfirmar={onConfirmar}
                                reemplazada={reemplazada}
                            />
                        ) : null}
                    </>
                )}
            </View>

            {!isBot && (
                <View style={tema.estilo(styles.userAvatar)}>
                    <Text style={tema.estilo(styles.userAvatarText)}>TÚ</Text>
                </View>
            )}
        </View>
    );
}
