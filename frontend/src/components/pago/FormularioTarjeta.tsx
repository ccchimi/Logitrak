import React, { useState } from 'react';
import { Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useTema } from '../../hooks/useTema';
import { pagarConTarjeta, type Pago } from '../../services/pagosService';
import { styles, COLORS } from '../../styles/PagoStyles';
import { importeExacto as formatearARS } from '../../helpers/formato';
import {
    formatearNumeroTarjeta,
    formatearVencimiento,
    largoCvv,
    marcaPorPrefijo,
    resumenErrores,
    validarTarjeta,
} from '../../helpers/tarjeta';

const CUOTAS_OPCIONES = [1, 3, 6, 12];

type Props = {
    procesando: boolean;
    volverASeleccion: () => void;
    envioCodigo: string;
    total: number;
    cupon?: string;
    ejecutar: (accion: () => Promise<void>) => Promise<void>;
    setPago: (pago: Pago) => void;
    mostrar: (tipo: 'error', titulo: string, detalle: string) => void;
};

export default function FormularioTarjeta({ procesando, volverASeleccion, envioCodigo, total, cupon, ejecutar, setPago, mostrar }: Props) {
    const tema = useTema();
    const [rechazo, setRechazo] = useState('');
    const [numero, setNumero] = useState('');
    const [titular, setTitular] = useState('');
    const [vencimiento, setVencimiento] = useState('');
    const [cvv, setCvv] = useState('');
    const [cuotas, setCuotas] = useState(1);

    const marcaUI = marcaPorPrefijo(numero);
    const [intentoPagar, setIntentoPagar] = useState(false);
    const errores = validarTarjeta({ numero, titular, vencimiento, cvv }, { completo: intentoPagar });

    const pagarTarjeta = async () => {
        setIntentoPagar(true);
        const resumen = resumenErrores(validarTarjeta({ numero, titular, vencimiento, cvv }, { completo: true }));
        if (resumen) {
            mostrar('error', 'Revisá la tarjeta', resumen);
            return;
        }
        setRechazo('');
        const res = await pagarConTarjeta(envioCodigo, { numero, titular, vencimiento, cvv, cuotas }, cupon).finally(() => {
            setCvv('');
            setIntentoPagar(false);
        });

        if (res.aprobado && res.pago) {
            setPago(res.pago);
        } else {
            setRechazo(res.pago?.estado === 'rechazado' ? 'Pago rechazado. ' + res.motivo : res.motivo);
        }
    };

    const renderErrorCampo = (mensaje?: string) =>
        mensaje ? (
            <Text style={tema.estilo(styles.errorCampo)} accessibilityRole="alert" accessibilityLiveRegion="polite">
                {mensaje}
            </Text>
        ) : null;

    return (
        <View style={tema.estilo(styles.panel)}>
            <View style={tema.estilo(styles.panelHeaderRow)}>
                <Text style={tema.estilo(styles.panelTitulo)}>Tarjeta</Text>
                <TouchableOpacity accessibilityRole="button" disabled={procesando} onPress={volverASeleccion}>
                    <Text style={tema.estilo(styles.cambiarMetodo)}>Cambiar</Text>
                </TouchableOpacity>
            </View>

            <Text style={tema.estilo(styles.sandboxBadge)}>SIMULACIÓN · Usá solo datos de prueba</Text>
            <View style={tema.estilo(styles.inputMarcaRow)}>
                <Text style={tema.estilo(styles.inputLabel)}>Número de tarjeta</Text>
                {marcaUI ? <Text style={tema.estilo(styles.marcaPill)}>{marcaUI}</Text> : null}
            </View>
            <TextInput editable={!procesando}
                style={tema.estilo([styles.input, errores.numero && styles.inputError])}
                value={numero}
                onChangeText={(t) => {
                    const nuevo = formatearNumeroTarjeta(t);
                    setNumero(nuevo);
                    if (largoCvv(marcaPorPrefijo(nuevo)) !== largoCvv(marcaUI)) setCvv('');
                }}
                placeholder="1234 5678 9012 3456"
                placeholderTextColor={tema.color(COLORS.muted)}
                keyboardType="number-pad"
                maxLength={19}
                accessibilityLabel="Número de tarjeta"
                accessibilityHint={errores.numero}
            />
            {renderErrorCampo(errores.numero)}

            <Text style={tema.estilo(styles.inputLabel)}>Titular</Text>
            <TextInput editable={!procesando}
                style={tema.estilo([styles.input, errores.titular && styles.inputError])}
                value={titular}
                onChangeText={setTitular}
                placeholder="Como figura en la tarjeta"
                placeholderTextColor={tema.color(COLORS.muted)}
                autoCapitalize="characters"
                accessibilityLabel="Titular"
                accessibilityHint={errores.titular}
            />
            {renderErrorCampo(errores.titular)}

            <View style={tema.estilo(styles.filaDoble)}>
                <View style={tema.estilo(styles.columna)}>
                    <Text style={tema.estilo(styles.inputLabel)}>Vencimiento</Text>
                    <TextInput editable={!procesando}
                        style={tema.estilo([styles.input, errores.vencimiento && styles.inputError])}
                        value={vencimiento}
                        onChangeText={(t) => setVencimiento(formatearVencimiento(t))}
                        placeholder="MM/AA"
                        placeholderTextColor={tema.color(COLORS.muted)}
                        keyboardType="number-pad"
                        maxLength={5}
                        accessibilityLabel="Vencimiento"
                        accessibilityHint={errores.vencimiento}
                    />
                    {renderErrorCampo(errores.vencimiento)}
                </View>
                <View style={tema.estilo(styles.columna)}>
                    <Text style={tema.estilo(styles.inputLabel)}>CVV</Text>
                    <TextInput editable={!procesando}
                        style={tema.estilo([styles.input, errores.cvv && styles.inputError])}
                        value={cvv}
                        onChangeText={(t) => setCvv(t.replace(/\D/g, '').slice(0, largoCvv(marcaUI)))}
                        placeholder={marcaUI === 'amex' ? '1234' : '123'}
                        placeholderTextColor={tema.color(COLORS.muted)}
                        keyboardType="number-pad"
                        maxLength={largoCvv(marcaUI)}
                        secureTextEntry
                        accessibilityLabel="Código de seguridad"
                        accessibilityHint={errores.cvv}
                    />
                    {renderErrorCampo(errores.cvv)}
                </View>
            </View>

            <Text style={tema.estilo(styles.inputLabel)}>Cuotas</Text>
            <View style={tema.estilo(styles.cuotasRow)}>
                {CUOTAS_OPCIONES.map((c) => {
                    const activa = cuotas === c;
                    return (
                        <TouchableOpacity accessibilityRole="button" disabled={procesando}
                            accessibilityState={{ selected: activa, disabled: procesando }}
                            key={c}
                            style={tema.estilo([styles.cuotaChip, activa && styles.cuotaChipActiva])}
                            onPress={() => setCuotas(c)}
                        >
                            <Text style={tema.estilo([styles.cuotaChipTexto, activa && styles.cuotaChipTextoActiva])}>
                                {c === 1 ? '1 pago' : `${c} cuotas`}
                            </Text>
                        </TouchableOpacity>
                    );
                })}
            </View>

            {rechazo && <Text accessibilityLiveRegion="assertive" style={tema.estilo(styles.errorCampo)}>{rechazo}</Text>}
            <TouchableOpacity accessibilityRole="button" disabled={procesando}
                style={tema.estilo([styles.botonPrimario, { marginTop: 20 }, procesando && styles.botonDeshabilitado])}
                onPress={() => void ejecutar(pagarTarjeta)}
            >
                <Text style={tema.estilo(styles.botonPrimarioTexto)}>
                    {procesando ? 'Procesando…' : `Pagar ${formatearARS(total)}`}
                </Text>
            </TouchableOpacity>

            <Text style={tema.estilo(styles.aclaracionSimulado)}>
                Procesamiento simulado para la demo. No se guarda el número de tarjeta,
                solo la marca y los últimos 4 dígitos.
            </Text>
        </View>
    );
}
