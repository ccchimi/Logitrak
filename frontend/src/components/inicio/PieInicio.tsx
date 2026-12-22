import { useTema } from "../../hooks/useTema";
import React from 'react';
import { Linking, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { styles } from '../../styles/InicioStyles';
import { URL_RECLAMOS_CONSUMO } from '../../constants/legal';
import type { PaginaPublica } from '../../helpers/paginasPublicas';

export default function PieInicio({
  isMobile,
  onAbrirPagina,
}: {
  isMobile: boolean;
  onAbrirPagina?: (pagina: PaginaPublica) => void;
}) {
  const tema = useTema();
  const insets = useSafeAreaInsets();
  const enlace = (texto: string, pagina: PaginaPublica) => (
    <Text
      accessibilityRole="link"
      onPress={() => onAbrirPagina?.(pagina)}
      style={tema.estilo([styles.footerColLink, { textDecorationLine: 'underline' }])}
    >
      {texto}
    </Text>
  );

  return (
    <>
      <View style={tema.estilo([styles.footerTop, isMobile && styles.footerPadM])}>
        <View style={tema.estilo([styles.footerInner, isMobile && styles.column])}>
          <View style={tema.estilo(styles.footerBrandCol)}>
            <Text style={tema.estilo(styles.footerLogo)}>
              logitrak<Text style={tema.estilo(styles.logoDot)}>.</Text>
            </Text>
            <Text style={tema.estilo(styles.footerTagline)}>
              Movemos la logística de empresas que necesitan previsibilidad.
            </Text>
          </View>

          <View style={tema.estilo(styles.footerCol)}>
            <Text style={tema.estilo(styles.footerColTitle)}>Producto</Text>
            <Text style={tema.estilo(styles.footerColLink)}>Soluciones</Text>
            <Text style={tema.estilo(styles.footerColLink)}>Cobertura</Text>
            <Text style={tema.estilo(styles.footerColLink)}>Planes</Text>
            <Text style={tema.estilo(styles.footerColLink)}>App móvil</Text>
          </View>

          <View style={tema.estilo(styles.footerCol)}>
            <Text style={tema.estilo(styles.footerColTitle)}>Empresa</Text>
            <Text style={tema.estilo(styles.footerColLink)}>Nosotros</Text>
            <Text style={tema.estilo(styles.footerColLink)}>Trabajá con nosotros</Text>
            <Text style={tema.estilo(styles.footerColLink)}>Prensa</Text>
            <Text style={tema.estilo(styles.footerColLink)}>Contacto</Text>
          </View>

          <View style={tema.estilo(styles.footerCol)}>
            <Text style={tema.estilo(styles.footerColTitle)}>Legal</Text>
            {enlace('Términos y condiciones', 'terminos')}
            {enlace('Política de privacidad', 'privacidad')}
            {enlace('Cookies', 'privacidad')}
            {enlace('Eliminar mi cuenta', 'eliminar-cuenta')}
          </View>
        </View>
      </View>

      <View
        style={tema.estilo([
          styles.footerBottom,
          isMobile && styles.footerPadM,
          { paddingBottom: 26 + insets.bottom },
        ])}
      >
        {/* Botón de arrepentimiento (Res. 424/2020) y enlace a la Ventanilla
            Única Federal de reclamos: tienen que estar a la vista en la
            página de inicio. */}
        <View
          style={tema.estilo([
            styles.footerBottomInner,
            isMobile && styles.column,
            { marginBottom: 16 },
            isMobile && { alignItems: 'flex-start' },
          ])}
        >
          <Text
            accessibilityRole="link"
            onPress={() => onAbrirPagina?.('arrepentimiento')}
            style={tema.estilo([
              styles.footerText,
              { color: '#FFD700', opacity: 1, fontSize: 14, fontWeight: '700', textDecorationLine: 'underline' },
            ])}
          >
            Botón de arrepentimiento
          </Text>
          <Text
            accessibilityRole="link"
            onPress={() => void Linking.openURL(URL_RECLAMOS_CONSUMO).catch(() => {})}
            style={tema.estilo([styles.footerText, { opacity: 0.8, fontSize: 13, textDecorationLine: 'underline' }])}
          >
            Defensa de las y los consumidores. Para reclamos ingrese aquí
          </Text>
        </View>
        <View style={tema.estilo([styles.footerBottomInner, isMobile && styles.column])}>
          <Text style={tema.estilo(styles.footerText)}>
            © 2026 logitrak Systems. Todos los derechos reservados.
          </Text>
          <Text style={tema.estilo(styles.footerText)}>
            Hecho en Argentina
          </Text>
        </View>
      </View>
    </>
  );
}
