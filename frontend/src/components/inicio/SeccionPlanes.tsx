import React, { useEffect, useRef, useState } from "react";
import { Animated, Platform, Pressable, StyleSheet, Text, View } from "react-native";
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

type Nombre = Plan["name"];
type PropsGrilla = Pick<Props, "ancho" | "escala"> & (
  | { actual: Nombre; onRegistro?: never }
  | { actual?: never; onRegistro: () => void }
);

function useEntrada(indice: number, reducido: boolean) {
  const tarjeta = useRef<RefView>(null);
  const [opacidad] = useState(() => new Animated.Value(1));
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

  return { tarjeta, opacidad };
}

function MarcoPlan({ ancho, nombre, seleccionar, children }: React.PropsWithChildren<{
  ancho: number;
  nombre: Nombre;
  seleccionar: (nombre: Nombre | null) => void;
}>) {
  const web = Platform.OS === "web";
  const [tocado, tocar] = useState(false);
  return (
    <View
      testID={`plan-${nombre}`}
      style={{ flexBasis: ancho, flexGrow: 1, flexShrink: 1, minWidth: 0, opacity: tocado ? 0.94 : 1 }}
      {...(web && {
        tabIndex: 0 as const,
        onFocus: (evento: { target: unknown }) => {
          if (evento.target instanceof Element && evento.target.matches(":focus-visible")) seleccionar(nombre);
        },
        onBlur: () => seleccionar(null),
        onPointerEnter: (evento: { nativeEvent: { pointerType: string } }) => {
          if (evento.nativeEvent.pointerType === "mouse") seleccionar(nombre);
        },
        onPointerLeave: () => seleccionar(null),
      })}
      onTouchStart={() => { seleccionar(null); tocar(true); }}
      onTouchMove={() => tocar(false)}
      onTouchEnd={() => tocar(false)}
      onTouchCancel={() => tocar(false)}
    >
      {children}
    </View>
  );
}

function transicionPlan(reducido: boolean) {
  return Platform.OS === "web" && !reducido
    ? { transitionProperty: "background-color, border-color, transform, box-shadow, opacity", transitionDuration: "210ms", transitionTimingFunction: "ease-in-out" }
    : undefined;
}

function TarjetaPlan({ plan, ancho, escala, onRegistro, indice, actual, activo, seleccionar }: PropsGrilla & {
  plan: Plan;
  indice: number;
  activo: Nombre | null;
  seleccionar: (nombre: Nombre | null) => void;
}) {
  const tema = useTema();
  const reducido = useMovimientoReducido();
  const { tarjeta, opacidad } = useEntrada(indice, reducido);
  const propio = actual === plan.name;
  const destacado = propio || plan.name === "Plus";
  const disponible = !!onRegistro && plan.name === "Free";
  const etiqueta = propio ? "TU PLAN ACTUAL" : plan.badge;
  const boton = propio ? "Plan actual" : plan.cta;
  const elegido = activo === plan.name;
  const iluminado = propio || disponible;
  const web = Platform.OS === "web";
  const precio = Math.min(34, (ancho - 44) / (5 * escala));
  const transicion = transicionPlan(reducido);

  return (
    <MarcoPlan ancho={ancho} nombre={plan.name} seleccionar={seleccionar}>
      <Animated.View
        ref={tarjeta}
        style={[
          tema.estilo(styles.planCard),
          transicion,
          destacado && styles.planCardFeatured,
          propio && { borderLeftWidth: 5 },
          elegido && {
            borderColor: tema.colores.acento,
            boxShadow: "0 6px 14px rgba(0,0,0,0.18)",
            transform: [{ translateY: reducido ? 0 : -5 }],
          },
          { opacity: opacidad },
        ]}
      >
        <View style={styles.planTop}>
          <Icono nombre={plan.icon} size={26} color={COLORS.accent} />
          {etiqueta && (
            <View style={[tema.estilo(styles.planBadge), destacado && styles.planBadgeFeatured, { flexDirection: "row", alignItems: "center", gap: 4 }]}>
              {propio && <Icono nombre="check" size={16} color={COLORS.black} />}
              <Text style={tema.estilo([{ flexShrink: 1 }, styles.planBadgeText, destacado && styles.planInk])}>
                {etiqueta}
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
        {!iluminado && <Text style={tema.estilo(styles.planStatus)}>Próximamente</Text>}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={iluminado ? boton : `${plan.cta}, próximamente`}
          disabled={!disponible}
          onPress={disponible ? onRegistro : undefined}
          style={({ pressed }) => tema.estilo([
            styles.planBtn,
            iluminado && styles.planBtnActive,
            pressed && styles.planBtnPressed,
            transicion,
          ])}
        >
          <Text style={tema.estilo([styles.planBtnText, iluminado && styles.planInk])}>{boton}</Text>
        </Pressable>
        {web && (
          <View testID={`sombra-${plan.name}`} pointerEvents="none" style={[
            StyleSheet.absoluteFill,
            tema.estilo(transicion),
            { backgroundColor: "#000", opacity: activo && !elegido ? 0.12 : 0 },
          ]} />
        )}
      </Animated.View>
    </MarcoPlan>
  );
}

export default function SeccionPlanes({ isMobile, sectionRef, ancho, escala, onRegistro }: Props) {
  const tema = useTema();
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
        <ComparadorPlanes ancho={ancho} escala={escala} onRegistro={onRegistro} />
      </View>
    </View>
  );
}

export function ComparadorPlanes(props: PropsGrilla) {
  const tema = useTema();
  const { ancho, escala } = props;
  const [activo, setActivo] = useState<Nombre | null>(null);
  const escalaTexto = Math.max(1, escala);
  const [medida, setMedida] = useState(ancho);
  const disponible = Math.min(medida, ancho);
  const minimo = 280 * escalaTexto;
  let columnas = 1;
  if (disponible >= minimo * 4 + separacion * 3) columnas = 4;
  else if (disponible >= minimo * 2 + separacion) columnas = 2;
  const anchoTarjeta = Math.floor((disponible - separacion * (columnas - 1)) / columnas);

  return (
    <>
      <View
        style={[styles.plansGrid, { gap: separacion }]}
        onLayout={({ nativeEvent }) => setMedida(nativeEvent.layout.width || ancho)}
      >
        {plans.map((plan, indice) => (
          <TarjetaPlan {...props} key={plan.name} plan={plan} indice={indice % columnas}
            ancho={anchoTarjeta} escala={escalaTexto} activo={activo} seleccionar={setActivo} />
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
    </>
  );
}
