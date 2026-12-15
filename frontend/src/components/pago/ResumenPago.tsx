import React from 'react';
import { Text, View } from 'react-native';
import { useTema } from '../../hooks/useTema';
import type { Envio } from '../../services/enviosService';
import { styles, COLORS } from '../../styles/PagoStyles';
import { Dato } from '../envio/Piezas';
import { importeExacto as importe } from '../../helpers/formato';

interface Props {
    envio: Envio;
    total: number;
    descuento: number;
    cupon?: string;
    restante: number | null;
    aprobado: boolean;
    vencido: boolean;
}

export default function ResumenPago({ envio, total, descuento, cupon, restante, aprobado, vencido }: Props) {
    const tema = useTema();
    const etiqueta = vencido ? "Total cotizado" : "Total a pagar";
    return (
        <View style={tema.estilo(styles.montoCard)}>
            <Text accessibilityRole="header" style={tema.estilo(styles.panelTitulo)}>Envío {envio.codigo}</Text>
            <View style={tema.estilo([styles.comprobanteBox, { marginTop: 14, marginBottom: 12 }])}>
                <Dato etiqueta="Retiro" valor={envio.origen} primera largo />
                <Dato etiqueta="Entrega" valor={envio.destino} largo />
                <Dato etiqueta="Carga" valor={envio.descripcionCarga} />
                <Dato etiqueta="Vehículo" valor={envio.vehiculoNombre} />
            </View>
            <Dato etiqueta="Cotización" valor={importe(envio.precio)} primera />
            {descuento > 0 && <Dato etiqueta={cupon ? `Cupón ${cupon}` : 'Descuento'} valor={`− ${importe(descuento)}`} />}
            <View style={tema.estilo({ borderTopWidth: 1, borderTopColor: COLORS.borderStrong, paddingTop: 14 })}>
                <Text style={tema.estilo(styles.montoLabel)}>{aprobado ? 'Total pagado' : etiqueta}</Text>
                <Text accessibilityLiveRegion="polite" style={tema.estilo(styles.montoValor)}>{importe(total)}</Text>
                {!aprobado && restante !== null && restante > 0 && (
                    <Text style={[tema.estilo(styles.montoRef), { color: restante <= 60 ? tema.colores.error : tema.colores.acento }]}>
                        Tenés {Math.floor(restante / 60)}:{String(restante % 60).padStart(2, '0')} para pagar
                    </Text>
                )}
            </View>
        </View>
    );
}
