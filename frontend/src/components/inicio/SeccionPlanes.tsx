import React, { useEffect, useRef, useState } from "react";
import { Animated, Platform, Pressable, Text, View } from "react-native";
import { plans, type Plan } from "../../constants/contenidoInicio";
import { useMovimientoReducido } from "../../hooks/useMovimientoReducido";
import { useTema } from "../../hooks/useTema";
import { COLORS, styles } from "../../styles/InicioStyles";
import type { RefView } from "../../types/refs";
import Icono from "../Icono";

type Props = {
  isMobile: boolean;
  sectionRef: React.Ref<RefView>;
  ancho: number;
  escala: number;
  onRegistro: () => void;
};

const separacion = 16;

function TarjetaPlan({ plan, ancho, escala, onRegistro, indice }: Pick<Props, "ancho" | "escala" | "onRegistro"> & {
  plan: Plan;
  indice: number;
}) {
  const tema = useTema();
  const reducido = useMovimientoReducido();
  const [hover, setHover] = useState(false);
  const tarjeta = useRef<RefView>(null);
  const [opacidad] = useState(() => new Animated.Value(1));
  const destacado = plan.name === "Plus";
  const disponible = plan.name === "Free";
  const precio = Math.min(34, (ancho - 44) / (5 * escala));
  const transicion = Platform.OS === "web" && !reducido
    ? { transitionProperty: "background-color, border-color", transitionDuration: "160ms" }
    : undefined;

  useEffect(() => {
    if (reducido || Platform.OS !== "web" || typeof IntersectionObserver === "undefined") return;
    const nodo = tarjeta.current;
    if (!(nodo instanceof Element)) return;
    const observador = new IntersectionObserver(([entrada]) => {
      if (!entrada.isIntersecting) return;
      observador.disconnect();
      Animated.timing(opacidad, {
        toValue: 1,
        duration: 260,
        delay: indice * 55,
        useNativeDriver: false,
      }).start();
    });
    opacidad.setValue(0.65);
    observador.observe(nodo);
    return () => {
      observador.disconnect();
      opacidad.stopAnimation();
      opacidad.setValue(1);
    };
  }, [indice, opacidad, reducido]);

  return (
    <Animated.View
      ref={tarjeta}
      onPointerEnter={() => setHover(true)}
      onPointerLeave={() => setHover(false)}
      style={[
        tema.estilo([styles.planCard, transicion]),
        hover && (tema.claro ? { backgroundColor: tema.colores.campo, borderColor: tema.colores.secundario } : styles.planHover),
        destacado && styles.planCardFeatured,
        { flexBasis: ancho, opacity: opacidad },
      ]}
    >
      <View style={styles.planTop}>
        <Icono nombre={plan.icon} size={26} color={COLORS.accent} />
        {plan.badge && (
          <View style={[tema.estilo(styles.planBadge), destacado && styles.planBadgeFeatured]}>
            <Text style={tema.estilo([styles.planBadgeText, destacado && styles.planInk])}>
              {plan.badge}
            </Text>
          </View>
        )}
      </View>
      <Text accessibilityRole="header" style={tema.estilo(styles.planName)}>{plan.name}</Text>
      <View style={styles.planPriceRow}>
        <Text style={tema.estilo([styles.planPrice, { fontSize: precio }])}>
          {plan.price}
        </Text>
        {plan.unit && <Text style={tema.estilo(styles.planPriceUnit)}>{plan.unit}</Text>}
      </View>
      <Text style={tema.estilo(styles.planDescription)}>{plan.description}</Text>
      <View style={tema.estilo(styles.planDivider)} />
      <View style={styles.planBenefits}>
        {plan.items.map((item) => (
          <View key={item} style={styles.planItem}>
            <Icono nombre="check" size={19} color={COLORS.accent} />
            <Text style={tema.estilo(styles.planItemText)}>{item}</Text>
          </View>
        ))}
      </View>
      {!disponible && <Text style={tema.estilo(styles.planStatus)}>Próximamente</Text>}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={disponible ? plan.cta : `${plan.cta}, próximamente`}
        disabled={!disponible}
        onPress={disponible ? onRegistro : undefined}
        style={({ pressed }) => tema.estilo([
          styles.planBtn,
          disponible && styles.planBtnActive,
          pressed && styles.planBtnPressed,
          transicion,
        ])}
      >
        <Text style={tema.estilo([styles.planBtnText, disponible && styles.planInk])}>{plan.cta}</Text>
      </Pressable>
    </Animated.View>
  );
}

export default function SeccionPlanes({ isMobile, sectionRef, ancho, escala, onRegistro }: Props) {
  const tema = useTema();
  const escalaTexto = Math.max(1, escala);
  const [medida, setMedida] = useState(ancho);
  const disponible = Math.min(medida, ancho);
  const minimo = 280 * escalaTexto;
  let columnas = 1;
  if (disponible >= minimo * 4 + separacion * 3) columnas = 4;
  else if (disponible >= minimo * 2 + separacion) columnas = 2;
  const anchoTarjeta = Math.floor((disponible - separacion * (columnas - 1)) / columnas);

  return (
    <View style={tema.estilo([styles.plans, isMobile && styles.sectionM])} ref={sectionRef}>
      <View style={styles.inner}>
        <View style={styles.plansHead}>
          <Text style={tema.estilo(styles.sectionKickerLight)}>Planes</Text>
          <Text accessibilityRole="header" style={tema.estilo([styles.sectionTitleLight, isMobile && styles.sectionTitleM, styles.plansTitle])}>
            Un plan para cada etapa de tu negocio
          </Text>
          <Text style={tema.estilo(styles.plansIntro)}>
            Desde tu primer envío hasta grandes operaciones logísticas. Elegí el plan que mejor se adapte a tus necesidades y crecé junto a Logitrak.
          </Text>
        </View>
        <View
          style={[styles.plansGrid, { gap: separacion }]}
          onLayout={({ nativeEvent }) => setMedida(nativeEvent.layout.width || ancho)}
        >
          {plans.map((plan, indice) => (
            <TarjetaPlan key={plan.name} plan={plan} indice={indice % columnas}
              ancho={anchoTarjeta} escala={escalaTexto} onRegistro={onRegistro} />
          ))}
        </View>
        <View style={tema.estilo(styles.plansNotes)}>
          <Text style={tema.estilo(styles.planNote)}>
            Cada cotización es una consulta de precio. Las cotizaciones diarias no equivalen a envíos gratuitos.
          </Text>
          <Text style={tema.estilo(styles.planNote)}>
            Los envíos con cadena de frío permiten transportar productos que requieren condiciones específicas de temperatura y están sujetos a disponibilidad operativa.
          </Text>
          <Text style={tema.estilo(styles.planNote)}>
            Precios expresados en pesos argentinos. Los planes no incluyen el costo de los envíos. Los servicios especiales están sujetos a disponibilidad y cobertura.
          </Text>
        </View>
      </View>
    </View>
  );
}
