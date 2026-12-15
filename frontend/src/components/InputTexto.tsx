import { RADIOS } from "../theme/diseno";
import { useTema } from "../hooks/useTema";
import React from 'react';
import { View, TextInput, Text, StyleSheet } from 'react-native';
import { TEMA } from '../theme/colores';

interface InputProps {
    label: string;
    placeholder: string;
    secureTextEntry?: boolean;
    value: string;
    onChangeText: (text: string) => void;
}

export default function InputTexto({ label, placeholder, secureTextEntry, value, onChangeText }: InputProps) {
  const tema = useTema();
    return (
        <View style={tema.estilo(styles.container)}>
            <Text style={tema.estilo(styles.label)}>{label}</Text>
            <TextInput
                style={tema.estilo(styles.input)}
                placeholder={placeholder}
                placeholderTextColor={tema.color(TEMA.colores.textoSecundario)}
                secureTextEntry={secureTextEntry}
                value={value}
                onChangeText={onChangeText}
                autoCapitalize="none"
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: { width: '100%', marginBottom: 15 },
    label: { fontSize: 14, fontWeight: '600', color: TEMA.colores.textoPrincipal, marginBottom: 5 },
    input: {
        width: '100%',
        height: 50,
        backgroundColor: TEMA.colores.superficie,
        borderRadius: RADIOS.input,
        paddingHorizontal: 15,
        borderWidth: 1,
        borderColor: TEMA.colores.borde,
        fontSize: 16,
        color: TEMA.colores.textoPrincipal
    }
});