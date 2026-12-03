import React, { useCallback, useEffect, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import CampoFormulario from "../components/CampoFormulario";
import Boton from "../components/Boton";
import { useTema } from "../hooks/useTema";
import { DISENO as D } from "../theme/diseno";
import { formatearARS } from "../helpers/formato";
import { cbuValido, cuitValido, formatearCuit, soloDigitos } from "../helpers/datosBancarios";
import {
  guardarCuentaCobro,
  misLiquidaciones,
  obtenerCuentaCobro,
  type EstadoLiquidacion,
  type Liquidacion,
} from "../services/cobrosService";

const ESTADO: Record<EstadoLiquidacion, string> = {
  pendiente: "Por cobrar",
  en_proceso: "Transfiriendo",
  pagada: "Cobrado",
  fallida: "Se reintenta",
};

const fecha = (iso: string) => new Date(iso).toLocaleDateString("es-AR", { day: "2-digit", month: "2-digit" });

type Errores = Partial<Record<"titular" | "cuit" | "cbuCvu", string>>;

export function validarCuenta(d: { titular: string; cuit: string; cbuCvu: string }): Errores {
  const e: Errores = {};
  if (d.titular.trim().length < 3) e.titular = "Ingresá el nombre del titular de la cuenta.";
  if (!cuitValido(d.cuit)) e.cuit = "El CUIT o CUIL no es válido: revisá los 11 números.";
  if (!cbuValido(d.cbuCvu)) e.cbuCvu = "El CBU o CVU no es válido: tiene que tener 22 números.";
  return e;
}

function descripcion(l: Liquidacion, esperaHoras: number): string {
  if (l.estado === "pagada") {
    const cuenta = l.cuenta ? ` a la cuenta ${l.cuenta}` : "";
    return `Transferido el ${fecha(l.pagadoEn ?? l.creadoEn)}${cuenta}`;
  }
  if (l.estado === "fallida") return "La transferencia falló; se vuelve a intentar sola.";
  if (new Date(l.disponibleEn) > new Date()) return `Se transfiere desde el ${fecha(l.disponibleEn)} (${esperaHoras} h después de la entrega)`;
  return "Lista para transferir";
}

/**
 * Cobros del chofer: la cuenta bancaria donde recibe lo que le corresponde
 * por cada viaje (la tarifa menos la comisión) y el detalle de lo cobrado.
 */
export default function CuentaCobroScreen() {
  const tema = useTema();
  const [titular, setTitular] = useState("");
  const [cuit, setCuit] = useState("");
  const [cbuCvu, setCbuCvu] = useState("");
  const [errores, setErrores] = useState<Errores>({});
  const [mensaje, setMensaje] = useState("");
  const [error, setError] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [tieneCuenta, setTieneCuenta] = useState(false);
  const [lista, setLista] = useState<Liquidacion[]>([]);
  const [totales, setTotales] = useState({ porCobrar: 0, cobrado: 0 });
  const [espera, setEspera] = useState(72);

  const cargar = useCallback(() => {
    void obtenerCuentaCobro().then((r) => {
      if (r.exito && r.cuenta) {
        setTitular(r.cuenta.titular);
        setCuit(formatearCuit(r.cuenta.cuit));
        setCbuCvu(r.cuenta.cbuCvu);
        setTieneCuenta(true);
      }
    });
    void misLiquidaciones().then((r) => {
      if (r.exito) {
        setLista(r.liquidaciones);
        setTotales(r.totales);
        setEspera(r.esperaHoras);
      }
    });
  }, []);

  useEffect(cargar, [cargar]);

  const guardar = async () => {
    if (guardando) return;
    const nuevos = validarCuenta({ titular, cuit, cbuCvu });
    setErrores(nuevos);
    setMensaje("");
    setError("");
    if (Object.keys(nuevos).length) return;
    setGuardando(true);
    const r = await guardarCuentaCobro({ titular: titular.trim(), cuit: soloDigitos(cuit), cbuCvu: soloDigitos(cbuCvu) });
    setGuardando(false);
    if (r.exito) {
      setTieneCuenta(true);
      setMensaje(`Guardamos tu ${r.cuenta.tipo}. Los próximos cobros se transfieren a esta cuenta.`);
    } else setError(r.error);
  };

  return (
    <ScrollView contentContainerStyle={s.contenido} keyboardShouldPersistTaps="handled">
      <View style={s.columna}>
        <Text accessibilityRole="header" style={tema.estilo(s.titulo)}>
          Cobros
        </Text>
        <Text style={tema.estilo(s.bajada)}>
          Por cada viaje entregado te corresponde la tarifa menos la comisión de Logitrak. Te lo transferimos a tu cuenta
          {` ${espera} h después de la entrega`}, el plazo que tiene el cliente para reclamar.
        </Text>

        <View style={tema.estilo(s.totales)}>
          <View style={tema.estilo(s.total)}>
            <Text style={tema.estilo(s.totalEtiqueta)}>Por cobrar</Text>
            <Text style={tema.estilo([s.totalValor, { color: D.amarillo }])}>{formatearARS(totales.porCobrar)}</Text>
          </View>
          <View style={tema.estilo(s.total)}>
            <Text style={tema.estilo(s.totalEtiqueta)}>Cobrado</Text>
            <Text style={tema.estilo(s.totalValor)}>{formatearARS(totales.cobrado)}</Text>
          </View>
        </View>

        <Text accessibilityRole="header" style={tema.estilo(s.seccion)}>
          {tieneCuenta ? "Tu cuenta de cobro" : "Cargá tu cuenta de cobro"}
        </Text>
        {!tieneCuenta && lista.length > 0 ? (
          <Text style={tema.estilo(s.aviso)}>Sin una cuenta cargada no podemos transferirte lo que ya ganaste.</Text>
        ) : null}
        <View style={s.formulario}>
          <CampoFormulario
            label="Titular de la cuenta"
            obligatorio
            value={titular}
            onChangeText={setTitular}
            error={errores.titular}
            autoComplete="name"
            placeholder="Como figura en el banco"
          />
          <CampoFormulario
            label="CUIT o CUIL"
            obligatorio
            value={cuit}
            onChangeText={setCuit}
            error={errores.cuit}
            keyboardType="number-pad"
            placeholder="20-12345678-9"
          />
          <CampoFormulario
            label="CBU o CVU"
            obligatorio
            value={cbuCvu}
            onChangeText={setCbuCvu}
            error={errores.cbuCvu}
            keyboardType="number-pad"
            ayuda="Los 22 números. Sirve una cuenta de banco (CBU) o de una billetera virtual (CVU). La cuenta tiene que ser tuya."
            placeholder="22 números"
          />
          {mensaje ? (
            <Text accessibilityLiveRegion="polite" style={tema.estilo(s.ok)}>
              {mensaje}
            </Text>
          ) : null}
          {error ? (
            <Text accessibilityRole="alert" style={tema.estilo(s.error)}>
              {error}
            </Text>
          ) : null}
          <Boton texto={tieneCuenta ? "Actualizar cuenta" : "Guardar cuenta"} ocupado={guardando} onPress={() => void guardar()} />
        </View>

        <Text accessibilityRole="header" style={tema.estilo(s.seccion)}>
          Tus cobros
        </Text>
        {lista.length === 0 ? (
          <Text style={tema.estilo(s.vacio)}>Todavía no tenés viajes entregados.</Text>
        ) : (
          lista.map((l) => (
            <View key={l.codigo} style={tema.estilo(s.fila)}>
              <View style={s.filaArriba}>
                <Text style={tema.estilo(s.filaTitulo)}>{l.envioCodigo ?? l.codigo}</Text>
                <Text style={tema.estilo(s.filaMonto)}>{formatearARS(l.monto)}</Text>
              </View>
              <Text style={tema.estilo(s.filaDetalle)}>
                {ESTADO[l.estado]} · tarifa {formatearARS(l.tarifa)}, comisión {formatearARS(l.comision)}
              </Text>
              <Text style={tema.estilo(s.filaDetalle)}>{descripcion(l, espera)}</Text>
            </View>
          ))
        )}
      </View>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  contenido: { padding: 16, paddingBottom: 40 },
  columna: { width: "100%", maxWidth: 620, alignSelf: "center" },
  titulo: { color: D.texto, fontFamily: D.titulo, fontSize: 26, marginBottom: 6 },
  bajada: { color: D.secundario, fontFamily: D.cuerpo, fontSize: 15, lineHeight: 22, marginBottom: 16 },
  totales: { flexDirection: "row", gap: 12, marginBottom: 8 },
  total: { flex: 1, backgroundColor: D.superficie, borderRadius: 14, padding: 14, gap: 4 },
  totalEtiqueta: { color: D.secundario, fontFamily: D.medio, fontSize: 13 },
  totalValor: { color: D.texto, fontFamily: D.negrita, fontSize: 22 },
  seccion: { color: D.texto, fontFamily: D.titulo, fontSize: 18, marginTop: 22, marginBottom: 10 },
  aviso: { color: D.amarillo, fontFamily: D.medio, fontSize: 14, marginBottom: 10 },
  formulario: { gap: 14 },
  ok: { color: "#8FE3A8", fontFamily: D.medio, fontSize: 14 },
  error: { color: "#FF9E9E", fontFamily: D.medio, fontSize: 14 },
  vacio: { color: D.secundario, fontFamily: D.cuerpo, fontSize: 15 },
  fila: { backgroundColor: D.superficie, borderRadius: 12, padding: 12, gap: 4, marginBottom: 8 },
  filaArriba: { flexDirection: "row", justifyContent: "space-between", gap: 8 },
  filaTitulo: { color: D.texto, fontFamily: D.medio, fontSize: 15 },
  filaMonto: { color: D.amarillo, fontFamily: D.negrita, fontSize: 15 },
  filaDetalle: { color: D.secundario, fontFamily: D.cuerpo, fontSize: 13 },
});
