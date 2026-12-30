import { useTema } from "../hooks/useTema";
import React, { useEffect, useRef, useState } from "react";
import {
  Image,
  Pressable,
  ScrollView,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from "react-native";
import type { DimensionValue } from "react-native";
import { StatusBar } from "expo-status-bar";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { COLORS, styles } from "../styles/InicioStyles";
import {
  features,
  solutions,
  steps,
} from "../constants/contenidoInicio";
import Desplegable from "../components/Desplegable";
import { useMovimientoReducido } from "../hooks/useMovimientoReducido";
import PieInicio from "../components/inicio/PieInicio";
import SeccionFaq from "../components/inicio/SeccionFaq";
import type { RefScrollView, RefView } from "../types/refs";
import { avisarPortadaLista } from "../hooks/useFuentesApp";
import type { PaginaPublica } from "../helpers/paginasPublicas";

type SectionKey = "services" | "solutions" | "how" | "coverage";

type InicioProps = {
  onGoLogin: () => void;
  onGoRegistro: () => void;
  onAbrirPagina?: (pagina: PaginaPublica) => void;
};

export default function Inicio({ onGoLogin, onGoRegistro, onAbrirPagina }: InicioProps) {
  const tema = useTema();
  const reducido = useMovimientoReducido();
  const { width, height, fontScale } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  const isMobile = width < 900 * Math.max(1, fontScale);
  const enMovil = <T,>(estilo: T) => isMobile ? estilo : undefined;
  const columnasEscritorio = width < 1100 ? 2 : 3;
  const cardColumns = isMobile ? 1 : columnasEscritorio;
  const contentWidth = Math.min(width - (isMobile ? 40 : 96), 1180);
  const solWidth: DimensionValue =
    (contentWidth - 20 * (cardColumns - 1)) / cardColumns;

  const navH = Math.max(isMobile ? 64 : 70, Math.ceil(38 * fontScale)) + insets.top;

  const [loginHover, setLoginHover] = useState(false);
  const [menuAbierto, setMenuAbierto] = useState(false);

  const sectionRefs = useRef<Partial<Record<SectionKey, RefView | null>>>({});
  const scrollRef = useRef<RefScrollView | null>(null);
  // Ya se ve la portada: las fuentes se pueden pedir en un rato (RNF02).
  useEffect(avisarPortadaLista, []);
  const irArriba = () => {
    setMenuAbierto(false);
    scrollRef.current?.scrollTo({ y: 0, animated: !reducido });
  };

  const irASeccion = (section: SectionKey) => {
    setMenuAbierto(false);
    const content = scrollRef.current?.getInnerViewNode();
    if (!content) return;
    sectionRefs.current[section]?.measureLayout(content, (_x, y) => {
      scrollRef.current?.scrollTo({ y: Math.max(y, 0), animated: !reducido });
    });
  };

  const irAlLogin = () => {
    setMenuAbierto(false);
    onGoLogin();
  };

  return (
    <View style={tema.estilo(styles.root)}>
      <StatusBar style={tema.claro ? "dark" : "light"} />

      <View
        style={tema.estilo([
          styles.nav,
          { minHeight: navH, paddingTop: insets.top },
          enMovil(styles.navM),
        ])}
      >
        <TouchableOpacity accessibilityRole="button" onPress={irArriba}>
          <Text style={tema.estilo(styles.logo)}>
            logitrak<Text style={tema.estilo(styles.logoDot)}>.</Text>
          </Text>
        </TouchableOpacity>

        {!isMobile ? (
          <View style={tema.estilo(styles.navLinks)}>
            <TouchableOpacity accessibilityRole="button" onPress={irArriba}>
              <Text style={tema.estilo(styles.navLink)}>Inicio</Text>
            </TouchableOpacity>

            <TouchableOpacity accessibilityRole="button" onPress={() => irASeccion("solutions")}>
              <Text style={tema.estilo(styles.navLink)}>Soluciones</Text>
            </TouchableOpacity>

            <TouchableOpacity accessibilityRole="button" onPress={() => irASeccion("coverage")}>
              <Text style={tema.estilo(styles.navLink)}>Cobertura</Text>
            </TouchableOpacity>

            <Pressable accessibilityRole="button"
              onPress={irAlLogin}
              onHoverIn={() => setLoginHover(true)}
              onHoverOut={() => setLoginHover(false)}
              style={tema.estilo([styles.navCta, loginHover && !reducido && styles.navCtaHover])}
            >
              <Text
                style={tema.estilo([
                  styles.navCtaText,
                  loginHover && styles.navCtaTextHover,
                ])}
              >
                Login | Registro
              </Text>
            </Pressable>
          </View>
        ) : (
          <TouchableOpacity
            style={tema.estilo(styles.menuBtn)}
            onPress={() => setMenuAbierto((prev) => !prev)}
            accessibilityRole="button"
            aria-expanded={menuAbierto}
            accessibilityState={{ expanded: menuAbierto }}
            accessibilityLabel={menuAbierto ? "Cerrar menú" : "Abrir menú"}
          >
            <Text style={tema.estilo(styles.menuBtnText)}>{menuAbierto ? "✕" : "☰"}</Text>
          </TouchableOpacity>
        )}
      </View>

      <Desplegable
        visible={isMobile && menuAbierto}
        style={tema.estilo([styles.menuPanel, { top: navH, maxHeight: Math.max(0, height - navH - insets.bottom) }])}
      >
        <ScrollView keyboardShouldPersistTaps="handled">
          <TouchableOpacity accessibilityRole="button" style={tema.estilo(styles.menuLink)} onPress={irArriba}>
            <Text style={tema.estilo(styles.menuLinkText)}>Inicio</Text>
          </TouchableOpacity>

          <TouchableOpacity accessibilityRole="button"
            style={tema.estilo(styles.menuLink)}
            onPress={() => irASeccion("services")}
          >
            <Text style={tema.estilo(styles.menuLinkText)}>Por qué elegirnos</Text>
          </TouchableOpacity>

          <TouchableOpacity accessibilityRole="button"
            style={tema.estilo(styles.menuLink)}
            onPress={() => irASeccion("solutions")}
          >
            <Text style={tema.estilo(styles.menuLinkText)}>Soluciones</Text>
          </TouchableOpacity>

          <TouchableOpacity accessibilityRole="button"
            style={tema.estilo(styles.menuLink)}
            onPress={() => irASeccion("how")}
          >
            <Text style={tema.estilo(styles.menuLinkText)}>El proceso</Text>
          </TouchableOpacity>

          <TouchableOpacity accessibilityRole="button"
            style={tema.estilo(styles.menuLink)}
            onPress={() => irASeccion("coverage")}
          >
            <Text style={tema.estilo(styles.menuLinkText)}>Cobertura</Text>
          </TouchableOpacity>

          <TouchableOpacity accessibilityRole="button" style={tema.estilo(styles.menuCta)} onPress={irAlLogin}>
            <Text style={tema.estilo(styles.menuCtaText)}>Login | Registro</Text>
          </TouchableOpacity>
        </ScrollView>
      </Desplegable>

      <ScrollView
        ref={scrollRef}
        style={tema.estilo(styles.scroll)}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.hero, { minHeight: height - navH, backgroundColor: COLORS.black }]}>
          <Image
            // En el celular, solo el recorte vertical que se ve (97 KiB en vez de 244): es lo
            // primero que se ve y lo que más tardaba en llegar (RNF02).
            source={
              isMobile
                ? require("../../assets/hero-warehouse-movil.webp")
                : require("../../assets/hero-warehouse.webp")
            }
            resizeMode="cover"
            style={styles.heroImagen}
            accessible={false}
          />
          <View style={styles.heroOverlay} />

          <View
            style={tema.estilo([
              styles.heroContent,
              enMovil(styles.heroContentM),
            ])}
          >
            <View style={tema.estilo(styles.inner)}>
              <Text style={styles.heroKicker}>Versión de demostración</Text>

              <Text style={[styles.heroTitle, enMovil(styles.heroTitleM)]}>
                Cotizá{"\n"}tu <Text style={styles.accentText}>envío.</Text>
              </Text>

              <Text
                style={[
                  styles.heroParagraph,
                  enMovil(styles.heroParagraphM),
                ]}
              >
                Contale a Boxy qué necesitás enviar y adónde. Revisá el precio
                estimado antes de confirmar.
              </Text>

              <TouchableOpacity accessibilityRole="button"
                style={tema.estilo([styles.heroButton, enMovil(styles.heroButtonM)])}
                onPress={irAlLogin}
              >
                <Text style={tema.estilo(styles.heroButtonText)}>Empezar ahora</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        <View
          style={tema.estilo([styles.features, enMovil(styles.sectionM)])}
          ref={node => { sectionRefs.current.services = node; }}
        >
          <View style={tema.estilo(styles.inner)}>
            <View style={tema.estilo(styles.sectionHead)}>
              <Text style={tema.estilo(styles.sectionKickerDark)}>Por qué elegirnos</Text>
              <Text
                style={tema.estilo([
                  styles.sectionTitleDark,
                  enMovil(styles.sectionTitleM),
                ])}
              >
                Logística diseñada para moverse
              </Text>
            </View>

            <View style={tema.estilo([styles.featuresGrid, enMovil(styles.column)])}>
              {features.map((item, index) => (
                <View
                  key={item.title}
                  style={tema.estilo([
                    styles.featCard,
                    enMovil(styles.fullWidthM),
                    !isMobile &&
                      index !== features.length - 1 &&
                      styles.cardDivider,
                    enMovil(styles.cardMobileMargin),
                  ])}
                >
                  <View style={tema.estilo(styles.featIcon)}>
                    <Text style={tema.estilo(styles.featIconText)}>{item.indice}</Text>
                  </View>
                  <Text style={tema.estilo(styles.featTitle)}>{item.title}</Text>
                  <Text style={tema.estilo(styles.featText)}>{item.text}</Text>
                </View>
              ))}
            </View>
          </View>
        </View>

        <View
          style={tema.estilo([styles.solutions, enMovil(styles.sectionM)])}
          ref={node => { sectionRefs.current.solutions = node; }}
        >
          <View style={tema.estilo(styles.inner)}>
            <View style={tema.estilo(styles.sectionHead)}>
              <Text style={tema.estilo(styles.sectionKickerDark)}>Soluciones</Text>
              <Text
                style={tema.estilo([
                  styles.sectionTitleDark,
                  enMovil(styles.sectionTitleM),
                ])}
              >
                Qué datos necesita Boxy
              </Text>
              <Text style={tema.estilo(styles.sectionIntro)}>
                Tené estos datos a mano para calcular el envío.
              </Text>
            </View>

            <View style={tema.estilo(styles.solGrid)}>
              {solutions.map((item) => (
                <View
                  key={item.title}
                  style={tema.estilo([styles.solCard, { width: "100%", maxWidth: solWidth }])}
                >
                  <View style={tema.estilo(styles.solIcon)}>
                    <Text style={tema.estilo(styles.solIconText)}>{item.indice}</Text>
                  </View>
                  <Text style={tema.estilo(styles.solTitle)}>{item.title}</Text>
                  <Text style={tema.estilo(styles.solText)}>{item.text}</Text>
                </View>
              ))}
            </View>
          </View>
        </View>

        <View
          style={tema.estilo([styles.how, enMovil(styles.sectionM)])}
          ref={node => { sectionRefs.current.how = node; }}
        >
          <View style={tema.estilo(styles.inner)}>
            <Text style={tema.estilo(styles.sectionKickerLight)}>El Proceso</Text>
            <Text
              style={tema.estilo([
                styles.sectionTitleLight,
                enMovil(styles.sectionTitleM),
              ])}
            >
              Del pedido a la entrega
            </Text>

            <View style={tema.estilo([styles.steps, enMovil(styles.column)])}>
              {steps.map((item) => (
                <View
                  key={item.num}
                  style={tema.estilo([styles.step, enMovil(styles.stepM)])}
                >
                  <Text style={tema.estilo([styles.stepNum, enMovil(styles.stepNumM)])}>
                    {item.num}
                  </Text>
                  <Text style={tema.estilo(styles.stepTitle)}>{item.title}</Text>
                  <Text style={tema.estilo(styles.stepText)}>{item.text}</Text>
                </View>
              ))}
            </View>
          </View>
        </View>

        <View
          style={tema.estilo([styles.coverage, enMovil(styles.sectionM)])}
          ref={node => { sectionRefs.current.coverage = node; }}
        >
          <View
            style={tema.estilo([
              styles.inner,
              styles.coverageInner,
              enMovil(styles.column),
              enMovil(styles.stackGapM),
            ])}
          >
            <View style={tema.estilo([styles.coverageLeft, enMovil(styles.fullWidthM)])}>
              <Text style={tema.estilo(styles.sectionKickerLight)}>Cobertura</Text>
              <Text
                style={tema.estilo([
                  styles.sectionTitleLight,
                  enMovil(styles.sectionTitleM),
                ])}
              >
                Estamos preparando el piloto
              </Text>
              <Text style={tema.estilo(styles.coverageParagraph)}>
                La zona y los horarios todavía están por confirmar.
                Una cotización de prueba no reserva un vehículo.
              </Text>
            </View>
          </View>
        </View>

        <SeccionFaq isMobile={isMobile} />

        <View style={tema.estilo([styles.ctaBand, enMovil(styles.ctaBandM)])}>
          <Text style={tema.estilo([styles.ctaTitle, enMovil(styles.ctaTitleM)])}>
            ¿Listo para mover tu logística?
          </Text>
          <Text style={tema.estilo(styles.ctaText)}>
            Creá una cuenta para probar el cotizador.
          </Text>
          <TouchableOpacity accessibilityRole="button" style={tema.estilo(styles.ctaButton)} onPress={onGoRegistro}>
            <Text style={tema.estilo(styles.ctaButtonText)}>Crear cuenta</Text>
          </TouchableOpacity>
        </View>

        <PieInicio isMobile={isMobile} onAbrirPagina={onAbrirPagina} />
      </ScrollView>
    </View>
  );
}
