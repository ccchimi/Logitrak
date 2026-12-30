// ARCHIVO GENERADO por scripts/generar-cotizador.js a partir de
// frontend/src/services/botLogistica. No editar a mano: npm run generar:cotizador

// ../frontend/src/services/botLogistica/conocimiento.ts
var LOCALIDADES = [
  { id: "caba", nombre: "CABA", provincia: "CABA", lat: -34.6037, lng: -58.3816, radioKm: 11, indiceDemanda: 1.1, alias: ["caba", "capital federal", "capital", "ciudad autonoma de buenos aires", "ciudad de buenos aires", "baires", "bs as", "bsas", "buenos aires"] },
  { id: "la-plata", nombre: "La Plata", provincia: "Buenos Aires", lat: -34.9215, lng: -57.9545, radioKm: 8, indiceDemanda: 1.02, alias: ["la plata"] },
  { id: "mar-del-plata", nombre: "Mar del Plata", provincia: "Buenos Aires", lat: -38.0055, lng: -57.5426, radioKm: 9, indiceDemanda: 1.04, alias: ["mar del plata", "mardel", "mdq"] },
  { id: "bahia-blanca", nombre: "Bah\xEDa Blanca", provincia: "Buenos Aires", lat: -38.7183, lng: -62.2663, radioKm: 7, indiceDemanda: 1, alias: ["bahia blanca", "bahia"] },
  { id: "tandil", nombre: "Tandil", provincia: "Buenos Aires", lat: -37.3217, lng: -59.1332, radioKm: 5, indiceDemanda: 0.98, alias: ["tandil"] },
  { id: "junin", nombre: "Jun\xEDn", provincia: "Buenos Aires", lat: -34.5939, lng: -60.9466, radioKm: 5, indiceDemanda: 0.97, alias: ["junin"] },
  { id: "pergamino", nombre: "Pergamino", provincia: "Buenos Aires", lat: -33.8896, lng: -60.5733, radioKm: 5, indiceDemanda: 0.97, alias: ["pergamino"] },
  { id: "lujan", nombre: "Luj\xE1n", provincia: "Buenos Aires", lat: -34.5703, lng: -59.105, radioKm: 5, indiceDemanda: 0.98, alias: ["lujan"] },
  { id: "quilmes", nombre: "Quilmes", provincia: "Buenos Aires", lat: -34.7203, lng: -58.2546, radioKm: 6, indiceDemanda: 1.05, alias: ["quilmes"] },
  { id: "avellaneda", nombre: "Avellaneda", provincia: "Buenos Aires", lat: -34.6627, lng: -58.3656, radioKm: 5, indiceDemanda: 1.06, alias: ["avellaneda"] },
  { id: "lanus", nombre: "Lan\xFAs", provincia: "Buenos Aires", lat: -34.7033, lng: -58.3956, radioKm: 5, indiceDemanda: 1.05, alias: ["lanus"] },
  { id: "lomas-de-zamora", nombre: "Lomas de Zamora", provincia: "Buenos Aires", lat: -34.76, lng: -58.4, radioKm: 5, indiceDemanda: 1.04, alias: ["lomas de zamora", "lomas"] },
  { id: "moron", nombre: "Mor\xF3n", provincia: "Buenos Aires", lat: -34.6534, lng: -58.6198, radioKm: 5, indiceDemanda: 1.03, alias: ["moron"] },
  { id: "san-isidro", nombre: "San Isidro", provincia: "Buenos Aires", lat: -34.4708, lng: -58.5128, radioKm: 5, indiceDemanda: 1.05, alias: ["san isidro"] },
  { id: "vicente-lopez", nombre: "Vicente L\xF3pez", provincia: "Buenos Aires", lat: -34.5266, lng: -58.4796, radioKm: 4, indiceDemanda: 1.06, alias: ["vicente lopez", "vte lopez"] },
  { id: "tigre", nombre: "Tigre", provincia: "Buenos Aires", lat: -34.426, lng: -58.5797, radioKm: 6, indiceDemanda: 1.03, alias: ["tigre"] },
  { id: "pilar", nombre: "Pilar", provincia: "Buenos Aires", lat: -34.4587, lng: -58.9142, radioKm: 7, indiceDemanda: 1.02, alias: ["pilar"] },
  { id: "rosario", nombre: "Rosario", provincia: "Santa Fe", lat: -32.9468, lng: -60.6393, radioKm: 9, indiceDemanda: 1.06, alias: ["rosario"] },
  { id: "santa-fe", nombre: "Santa Fe", provincia: "Santa Fe", lat: -31.6333, lng: -60.7, radioKm: 7, indiceDemanda: 1, alias: ["santa fe", "santa fe capital"] },
  { id: "cordoba", nombre: "C\xF3rdoba", provincia: "C\xF3rdoba", lat: -31.4201, lng: -64.1888, radioKm: 10, indiceDemanda: 1.06, alias: ["cordoba", "cordoba capital"] },
  { id: "rio-cuarto", nombre: "R\xEDo Cuarto", provincia: "C\xF3rdoba", lat: -33.1232, lng: -64.3493, radioKm: 5, indiceDemanda: 0.98, alias: ["rio cuarto"] },
  { id: "villa-maria", nombre: "Villa Mar\xEDa", provincia: "C\xF3rdoba", lat: -32.4075, lng: -63.2406, radioKm: 4, indiceDemanda: 0.97, alias: ["villa maria"] },
  { id: "mendoza", nombre: "Mendoza", provincia: "Mendoza", lat: -32.8895, lng: -68.8458, radioKm: 8, indiceDemanda: 1.04, alias: ["mendoza", "mendoza capital"] },
  { id: "san-juan", nombre: "San Juan", provincia: "San Juan", lat: -31.5375, lng: -68.5364, radioKm: 6, indiceDemanda: 0.99, alias: ["san juan"] },
  { id: "san-luis", nombre: "San Luis", provincia: "San Luis", lat: -33.3017, lng: -66.3378, radioKm: 5, indiceDemanda: 0.97, alias: ["san luis"] },
  { id: "tucuman", nombre: "San Miguel de Tucum\xE1n", provincia: "Tucum\xE1n", lat: -26.8083, lng: -65.2176, radioKm: 7, indiceDemanda: 1.02, alias: ["tucuman", "san miguel de tucuman"] },
  { id: "salta", nombre: "Salta", provincia: "Salta", lat: -24.7821, lng: -65.4232, radioKm: 7, indiceDemanda: 1, alias: ["salta", "salta capital"] },
  { id: "jujuy", nombre: "San Salvador de Jujuy", provincia: "Jujuy", lat: -24.1858, lng: -65.2995, radioKm: 5, indiceDemanda: 0.98, alias: ["jujuy", "san salvador de jujuy"] },
  { id: "santiago", nombre: "Santiago del Estero", provincia: "Santiago del Estero", lat: -27.7834, lng: -64.2642, radioKm: 5, indiceDemanda: 0.96, alias: ["santiago del estero"] },
  { id: "catamarca", nombre: "San Fernando del Valle de Catamarca", provincia: "Catamarca", lat: -28.4696, lng: -65.7852, radioKm: 4, indiceDemanda: 0.95, alias: ["catamarca"] },
  { id: "la-rioja", nombre: "La Rioja", provincia: "La Rioja", lat: -29.4135, lng: -66.8565, radioKm: 4, indiceDemanda: 0.95, alias: ["la rioja"] },
  { id: "parana", nombre: "Paran\xE1", provincia: "Entre R\xEDos", lat: -31.7333, lng: -60.5333, radioKm: 5, indiceDemanda: 0.98, alias: ["parana"] },
  { id: "corrientes", nombre: "Corrientes", provincia: "Corrientes", lat: -27.4692, lng: -58.8306, radioKm: 5, indiceDemanda: 0.97, alias: ["corrientes", "corrientes capital"] },
  { id: "resistencia", nombre: "Resistencia", provincia: "Chaco", lat: -27.4514, lng: -58.9867, radioKm: 5, indiceDemanda: 0.96, alias: ["resistencia"] },
  { id: "posadas", nombre: "Posadas", provincia: "Misiones", lat: -27.3621, lng: -55.9007, radioKm: 5, indiceDemanda: 0.97, alias: ["posadas"] },
  { id: "formosa", nombre: "Formosa", provincia: "Formosa", lat: -26.1849, lng: -58.1731, radioKm: 4, indiceDemanda: 0.95, alias: ["formosa"] },
  { id: "neuquen", nombre: "Neuqu\xE9n", provincia: "Neuqu\xE9n", lat: -38.9516, lng: -68.0591, radioKm: 6, indiceDemanda: 1.05, alias: ["neuquen", "neuquen capital"] },
  { id: "bariloche", nombre: "San Carlos de Bariloche", provincia: "R\xEDo Negro", lat: -41.1335, lng: -71.3103, radioKm: 5, indiceDemanda: 1.08, alias: ["bariloche", "san carlos de bariloche"] },
  { id: "viedma", nombre: "Viedma", provincia: "R\xEDo Negro", lat: -40.8135, lng: -62.9967, radioKm: 4, indiceDemanda: 1, alias: ["viedma"] },
  { id: "santa-rosa", nombre: "Santa Rosa", provincia: "La Pampa", lat: -36.6167, lng: -64.2833, radioKm: 4, indiceDemanda: 0.97, alias: ["santa rosa"] },
  { id: "trelew", nombre: "Trelew", provincia: "Chubut", lat: -43.2531, lng: -65.309, radioKm: 4, indiceDemanda: 1.04, alias: ["trelew"] },
  { id: "comodoro", nombre: "Comodoro Rivadavia", provincia: "Chubut", lat: -45.8641, lng: -67.4966, radioKm: 5, indiceDemanda: 1.08, alias: ["comodoro rivadavia", "comodoro"] },
  { id: "rio-gallegos", nombre: "R\xEDo Gallegos", provincia: "Santa Cruz", lat: -51.623, lng: -69.2168, radioKm: 4, indiceDemanda: 1.1, alias: ["rio gallegos"] },
  { id: "ushuaia", nombre: "Ushuaia", provincia: "Tierra del Fuego", lat: -54.8019, lng: -68.303, radioKm: 4, indiceDemanda: 1.12, alias: ["ushuaia"] }
];
var barriosDe = (localidadId, nombres) => nombres.map((nombre) => ({ nombre, localidadId }));
var BARRIOS = [
  ...barriosDe("caba", [
    "Agronom\xEDa",
    "Almagro",
    "Balvanera",
    "Barracas",
    "Belgrano",
    "Boedo",
    "Caballito",
    "Chacarita",
    "Coghlan",
    "Colegiales",
    "Constituci\xF3n",
    "Flores",
    "Floresta",
    "La Boca",
    "La Paternal",
    "Liniers",
    "Mataderos",
    "Monte Castro",
    "Monserrat",
    "Nueva Pompeya",
    "N\xFA\xF1ez",
    "Palermo",
    "Parque Avellaneda",
    "Parque Chacabuco",
    "Parque Chas",
    "Parque Patricios",
    "Puerto Madero",
    "Recoleta",
    "Retiro",
    "Saavedra",
    "San Crist\xF3bal",
    "San Nicol\xE1s",
    "San Telmo",
    "V\xE9lez Sarsfield",
    "Versalles",
    "Villa Crespo",
    "Villa del Parque",
    "Villa Devoto",
    "Villa General Mitre",
    "Villa Lugano",
    "Villa Luro",
    "Villa Ort\xFAzar",
    "Villa Pueyrred\xF3n",
    "Villa Real",
    "Villa Riachuelo",
    "Villa Santa Rita",
    "Villa Soldati",
    "Villa Urquiza"
  ]),
  { nombre: "Microcentro", localidadId: "caba" },
  { nombre: "Once", localidadId: "caba" },
  { nombre: "Barrio Norte", localidadId: "caba" },
  { nombre: "Palermo Soho", localidadId: "caba" },
  { nombre: "Palermo Hollywood", localidadId: "caba" },
  { nombre: "Montserrat", localidadId: "caba" },
  { nombre: "Pompeya", localidadId: "caba" },
  { nombre: "Boca", localidadId: "caba" },
  ...barriosDe("lomas-de-zamora", ["Banfield", "Temperley", "Turdera", "Llavallol", "Villa Fiorito"]),
  ...barriosDe("lanus", ["Lan\xFAs Este", "Lan\xFAs Oeste", "Remedios de Escalada", "Valent\xEDn Alsina", "Monte Chingolo"]),
  ...barriosDe("avellaneda", ["Wilde", "Sarand\xED", "Dock Sud", "Gerli", "Villa Dom\xEDnico", "Pi\xF1eyro"]),
  ...barriosDe("quilmes", ["Bernal", "Ezpeleta", "Don Bosco", "Quilmes Oeste", "San Francisco Solano"]),
  ...barriosDe("moron", ["Castelar", "Haedo", "El Palomar", "Villa Sarmiento"]),
  ...barriosDe("san-isidro", ["Mart\xEDnez", "Acassuso", "Beccar", "Boulogne", "Villa Adelina"]),
  ...barriosDe("vicente-lopez", ["Olivos", "Florida", "Munro", "La Lucila", "Carapachay", "Villa Martelli"]),
  ...barriosDe("tigre", ["Don Torcuato", "General Pacheco", "Benav\xEDdez", "Nordelta", "El Talar", "Rinc\xF3n de Milberg"]),
  ...barriosDe("pilar", ["Del Viso", "Presidente Derqui", "Villa Rosa"]),
  ...barriosDe("la-plata", ["City Bell", "Gonnet", "Tolosa", "Los Hornos", "Villa Elisa", "Ringuelet"]),
  ...barriosDe("cordoba", ["Nueva C\xF3rdoba", "Cerro de las Rosas", "Alberdi", "General Paz"]),
  ...barriosDe("rosario", ["Fisherton", "Echesortu", "Pichincha"])
];
var TIPOS_VIA = [
  "avenida",
  "av",
  "avda",
  "calle",
  "ruta",
  "rn",
  "rp",
  "camino",
  "pasaje",
  "pje",
  "diagonal",
  "diag",
  "boulevard",
  "bulevar",
  "bv",
  "autopista",
  "au",
  "peatonal",
  "costanera"
];
var CATEGORIAS_CARGA = [
  {
    id: "documentos",
    etiqueta: "Documentaci\xF3n",
    indicadores: ["documento", "sobre", "papeles", "carpeta", "contrato", "escritura", "expediente", "titulo", "factura", "tramite"],
    recargoPct: 0,
    requisitos: ["Entrega bajo firma del receptor"],
    capacidadRequerida: null,
    perfilTipico: { pesoKg: [0.2, 2], bultos: [1, 2] }
  },
  {
    id: "electronica",
    etiqueta: "Electr\xF3nica",
    indicadores: ["tv", "televisor", "notebook", "computadora", "pc", "monitor", "consola", "celular", "tablet", "impresora", "repuesto electronico", "electronica", "parlante", "camara"],
    recargoPct: 8,
    requisitos: ["Embalaje antiest\xE1tico recomendado", "Manipuleo vertical, sin apilar"],
    capacidadRequerida: null,
    perfilTipico: { pesoKg: [2, 25], bultos: [1, 3] }
  },
  {
    id: "fragil",
    etiqueta: "Carga fr\xE1gil",
    indicadores: ["vidrio", "cristal", "porcelana", "espejo", "cuadro", "ceramica", "botella", "vajilla", "fragil", "copas", "jarron"],
    recargoPct: 12,
    requisitos: ["Embalaje reforzado obligatorio", "Traslado con sujeci\xF3n independiente"],
    capacidadRequerida: null,
    perfilTipico: { pesoKg: [3, 30], bultos: [1, 4] }
  },
  {
    id: "refrigerado",
    etiqueta: "Cadena de fr\xEDo",
    indicadores: ["refrigerado", "congelado", "frio", "perecedero", "lacteo", "carne", "pescado", "helado", "fresco"],
    recargoPct: 18,
    requisitos: ["Cadena de fr\xEDo activa de punta a punta", "Registro de temperatura al retirar y entregar"],
    capacidadRequerida: "cadena_frio",
    perfilTipico: { pesoKg: [5, 60], bultos: [1, 6] }
  },
  {
    id: "medicinal",
    etiqueta: "Insumos m\xE9dicos",
    indicadores: ["medicamento", "medicinal", "insumo medico", "insumos medicos", "farmacia", "vacuna", "ortopedia", "quirurgico", "laboratorio"],
    recargoPct: 15,
    requisitos: ["Prioridad de entrega sanitaria", "Cadena de custodia documentada"],
    capacidadRequerida: "cadena_frio",
    perfilTipico: { pesoKg: [1, 15], bultos: [1, 3] }
  },
  {
    id: "alimentos",
    etiqueta: "Alimentos",
    indicadores: ["comida", "gastronomico", "pizza", "vianda", "catering", "panaderia", "almacen", "bebida", "alimento", "verdura", "fruta"],
    recargoPct: 5,
    requisitos: ["Transporte separado de productos no alimenticios"],
    capacidadRequerida: null,
    perfilTipico: { pesoKg: [2, 25], bultos: [1, 5] }
  },
  {
    id: "peligroso",
    etiqueta: "Mercanc\xEDa regulada",
    indicadores: ["pintura", "solvente", "quimico", "bateria", "combustible", "gas", "aerosol", "inflamable", "corrosivo", "garrafa"],
    recargoPct: 30,
    requisitos: ["Documentaci\xF3n de mercanc\xEDa peligrosa", "Veh\xEDculo habilitado y ventilado", "Prohibido consolidar con otras cargas"],
    capacidadRequerida: "mercancia_peligrosa",
    perfilTipico: { pesoKg: [5, 80], bultos: [1, 6] }
  },
  {
    id: "voluminoso",
    etiqueta: "Carga voluminosa",
    indicadores: ["mueble", "sillon", "sofa", "colchon", "ropero", "placard", "mudanza", "escritorio", "mesa", "heladera", "lavarropas", "cocina", "freezer", "aire acondicionado", "bicicleta"],
    recargoPct: 10,
    requisitos: ["Se requiere ayudante de carga y descarga", "Verificar accesos y ascensor en destino"],
    capacidadRequerida: "carga_voluminosa",
    perfilTipico: { pesoKg: [25, 220], bultos: [1, 8] }
  },
  {
    id: "indumentaria",
    etiqueta: "Indumentaria y textil",
    indicadores: ["ropa", "indumentaria", "calzado", "zapatillas", "textil", "tela", "prendas", "lote mayorista"],
    recargoPct: 0,
    requisitos: ["Proteger de humedad"],
    capacidadRequerida: null,
    perfilTipico: { pesoKg: [5, 60], bultos: [2, 12] }
  },
  {
    id: "general",
    etiqueta: "Carga general",
    indicadores: [],
    recargoPct: 0,
    requisitos: [],
    capacidadRequerida: null,
    perfilTipico: { pesoKg: [2, 40], bultos: [1, 5] }
  }
];
var MINIMOS_ARS = {
  moto: 0,
  utilitario: 0,
  furgon: 0,
  camion: 0
};
var FLOTA = [
  {
    id: "moto",
    nombre: "Motomensajer\xEDa",
    maxKg: 6,
    maxBultos: 2,
    maxVolumenDm3: 45,
    tarifaBase: 1900,
    porKg: 130,
    porBulto: 160,
    porKm: 95,
    velocidadMediaKmH: 32,
    capacidades: []
  },
  {
    id: "utilitario",
    nombre: "Utilitario liviano",
    maxKg: 350,
    maxBultos: 15,
    maxVolumenDm3: 2500,
    tarifaBase: 4300,
    porKg: 85,
    porBulto: 120,
    porKm: 140,
    velocidadMediaKmH: 38,
    capacidades: ["cadena_frio"]
  },
  {
    id: "furgon",
    nombre: "Furg\xF3n mediano",
    maxKg: 1500,
    maxBultos: 40,
    maxVolumenDm3: 9e3,
    tarifaBase: 7800,
    porKg: 70,
    porBulto: 100,
    porKm: 185,
    velocidadMediaKmH: 42,
    capacidades: ["cadena_frio", "carga_voluminosa"]
  },
  {
    id: "camion",
    nombre: "Cami\xF3n de carga pesada",
    maxKg: 12e3,
    maxBultos: 200,
    maxVolumenDm3: 45e3,
    tarifaBase: 14500,
    porKg: 55,
    porBulto: 85,
    porKm: 260,
    velocidadMediaKmH: 58,
    capacidades: ["cadena_frio", "carga_voluminosa", "mercancia_peligrosa"]
  }
];
var CONFIG_OPERATIVA = {
  divisorVolumetrico: 5e3,
  redondeoARS: 50,
  factorRuta: 1.25,
  distanciaUrbanaPorDefectoKm: 8,
  peajeCada50KmARS: 950,
  umbralInterurbanoKm: 50,
  seguroPctValorDeclarado: 0.012,
  comisionChofer: 0.78,
  validezCotizacionMin: 15,
  limites: {
    pesoMinKg: 0.05,
    pesoMaxKg: 12e3,
    bultosMax: 200,
    dimensionMaxCm: 600,
    alturaCalleMax: 3e4
  },
  franjasHorarias: [
    { desde: 7, hasta: 10, nombre: "pico matutino", multiplicador: 1.12 },
    { desde: 17, hasta: 20, nombre: "pico vespertino", multiplicador: 1.15 },
    { desde: 22, hasta: 24, nombre: "nocturno", multiplicador: 1.25 },
    { desde: 0, hasta: 6, nombre: "nocturno", multiplicador: 1.25 }
  ],
  multiplicadorPorDia: [1.18, 1, 1, 1, 1, 1.05, 1.08]
};

// ../frontend/src/services/botLogistica/nlp.ts
function normalizar(texto) {
  return texto.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, " ").trim();
}
function tokenizar(texto) {
  return normalizar(texto).split(/[^a-z0-9ñ]+/).filter(Boolean);
}
function levenshtein(a, b) {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  let fila = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const nueva = [i];
    for (let j = 1; j <= b.length; j++) {
      const costo = a[i - 1] === b[j - 1] ? 0 : 1;
      nueva[j] = Math.min(nueva[j - 1] + 1, fila[j] + 1, fila[j - 1] + costo);
    }
    fila = nueva;
  }
  return fila[b.length];
}
function similitud(a, b) {
  const na = normalizar(a);
  const nb = normalizar(b);
  const max = Math.max(na.length, nb.length);
  if (max === 0) return 1;
  return 1 - levenshtein(na, nb) / max;
}
var NUMEROS_EN_PALABRAS = {
  cero: 0,
  medio: 0.5,
  media: 0.5,
  un: 1,
  uno: 1,
  una: 1,
  dos: 2,
  tres: 3,
  cuatro: 4,
  cinco: 5,
  seis: 6,
  siete: 7,
  ocho: 8,
  nueve: 9,
  diez: 10,
  once: 11,
  doce: 12,
  docena: 12,
  trece: 13,
  catorce: 14,
  quince: 15,
  dieciseis: 16,
  diecisiete: 17,
  dieciocho: 18,
  diecinueve: 19,
  veinte: 20,
  veinticinco: 25,
  treinta: 30,
  cuarenta: 40,
  cincuenta: 50,
  sesenta: 60,
  setenta: 70,
  ochenta: 80,
  noventa: 90,
  cien: 100,
  doscientos: 200,
  quinientos: 500,
  mil: 1e3
};
var UNIDADES = {
  peso: {
    kg: 1,
    kilo: 1,
    kilos: 1,
    kilogramo: 1,
    kilogramos: 1,
    kgs: 1,
    g: 1e-3,
    gr: 1e-3,
    grs: 1e-3,
    gramo: 1e-3,
    gramos: 1e-3,
    t: 1e3,
    tn: 1e3,
    tonelada: 1e3,
    toneladas: 1e3
  },
  longitud: {
    cm: 1,
    centimetro: 1,
    centimetros: 1,
    m: 100,
    mt: 100,
    mts: 100,
    metro: 100,
    metros: 100,
    mm: 0.1,
    milimetro: 0.1,
    milimetros: 0.1
  }
};
function extraerNumero(texto, dominio) {
  const limpio = normalizar(texto).replace(/(\d)\s*,\s*(\d)/g, "$1.$2");
  const conDigitos = limpio.match(/-?\d+(?:\.\d+)?/);
  let valor = conDigitos ? parseFloat(conDigitos[0]) : null;
  if (valor === null) {
    const tokens = limpio.split(/[^a-z0-9ñ.]+/).filter(Boolean);
    let acumulado = 0;
    let encontrado = false;
    for (const token of tokens) {
      if (token in NUMEROS_EN_PALABRAS) {
        acumulado += NUMEROS_EN_PALABRAS[token];
        encontrado = true;
      }
    }
    if (encontrado) valor = acumulado;
  }
  if (valor === null || !isFinite(valor)) return null;
  let unidadDetectada = null;
  if (dominio) {
    const tabla = UNIDADES[dominio];
    for (const token of limpio.split(/[^a-z]+/).filter(Boolean)) {
      if (token in tabla) {
        valor *= tabla[token];
        unidadDetectada = token;
        break;
      }
    }
  }
  return { valor, unidadDetectada };
}
var SECUENCIAS_TECLADO = [
  "qwert",
  "werty",
  "asdf",
  "sdfg",
  "dfgh",
  "zxcv",
  "xcvb",
  "hjkl",
  "12345",
  "23456",
  "98765",
  "qazwsx",
  "poiuy",
  "mnbvc"
];
var PLACEHOLDERS = [
  "test",
  "prueba",
  "ejemplo",
  "asd",
  "asdasd",
  "qwerty",
  "nose",
  "no se",
  "cualquiera",
  "cualquier cosa",
  "nada",
  "ninguna",
  "xxx",
  "aaa",
  "abc",
  "lorem ipsum",
  "direccion",
  "calle falsa"
];
function esTextoDePrueba(texto) {
  const n = normalizar(texto).replace(/\d+/g, "").trim();
  return PLACEHOLDERS.some((p) => n === p || p.length > 3 && n.includes(p));
}
function esTextoIlegible(texto) {
  const n = normalizar(texto);
  const letras = n.replace(/[^a-zñ]/g, "");
  if (letras.length === 0) return true;
  if (/([a-zñ])\1{3,}/.test(n)) return true;
  if (SECUENCIAS_TECLADO.some((s) => n.includes(s))) return true;
  const palabras = n.split(/[^a-zñ]+/).filter((p) => p.length >= 4);
  if (palabras.length === 0) return false;
  let sospechosas = 0;
  for (const palabra of palabras) {
    const vocales = (palabra.match(/[aeiou]/g) || []).length;
    const ratioVocales = vocales / palabra.length;
    const consonantesSeguidas = /[^aeiou]{5,}/.test(palabra);
    if (ratioVocales < 0.22 || consonantesSeguidas) sospechosas++;
  }
  return sospechosas / palabras.length > 0.5;
}

// ../frontend/src/services/botLogistica/catalogoMercancias.ts
var indice = /* @__PURE__ */ new Map();
var candidatos = /* @__PURE__ */ new Map();
function indexarVariantes(palabra) {
  if (palabra.length < 5 || palabra.length > 24 || palabra.includes(" ")) return;
  const grupo = candidatos.get(palabra.length) ?? /* @__PURE__ */ new Set();
  grupo.add(palabra);
  candidatos.set(palabra.length, grupo);
}
function variantes(palabra) {
  if (palabra.includes(" ")) return [palabra];
  if (palabra.endsWith("z")) return [palabra, palabra.slice(0, -1) + "ces"];
  const plural = palabra + (/[aeiou]$/.test(palabra) ? "s" : "es");
  return [palabra, plural];
}
function familia(categoria, lista, kg, ladoCm) {
  const palabras = lista.split("|");
  for (const palabra of palabras) {
    const ficha = { nombre: kg ? palabras[0] : palabra, categoria, kg, ladoCm };
    indexarVariantes(palabra);
    for (const variante of variantes(palabra)) indice.set(variante, ficha);
  }
}
for (const { id, indicadores } of CATEGORIAS_CARGA) {
  for (const indicador of indicadores) familia(id, indicador);
}
familia("documentos", "documento|documentacion|papel|cuaderno|papeleria|libro|revista|apunte|certificado|fotocopia|manual");
familia("documentos", "sobre|sobrecito", [0.01, 20]);
familia("electronica", "celular|celu|celus|telefono|telefonito|smartphone|iphone|movil");
familia("electronica", "computadora|computador|compu|ordenador|pc|cpu|torre");
familia("electronica", "notebook|laptop|netbook|macbook", [0.2, 30], 15);
familia("electronica", "televisor|tele|tv|smart tv|smarttv|televisores", [0.3, 180]);
familia("electronica", "monitor|pantalla|display");
familia("electronica", "periferico|teclado|mouse|raton optico|cargador|cable|auricular|router|modem|disco rigido|placa|componente electronico|componentes electronicos|accesorios tecnologicos|pendrive|joystick|playstation|xbox|drone");
familia("voluminoso", "heladera|heladerita|refrigerador|nevera", [12, 500], 40);
familia("voluminoso", "lavarropas|lavarropa|lavadora|secarropa|secarropas|lavavajillas", [8, 350], 35);
familia("voluminoso", "aire acondicionado|aires acondicionados|split|electrodomestico");
familia("general", "microondas|tostadora|ventilador|cafetera|aspiradora|pava|licuadora|plancha|batidora");
familia("voluminoso", "sillon|silloncito|sofa", [3, 600], 45);
familia("voluminoso", "colchon|sommier|somier", [1, 300], 60);
familia("voluminoso", "mueble|cama|cuna|placar|placard|placares|placards|estanteria|biblioteca|armario|comoda|rack|mesa|mesita|escritorio");
familia("general", "silla|banqueta|sillita|cochecito|carrito");
familia("indumentaria", "ropa|prenda|remera|camiseta|camisa|campera|pantalon|jean|vestido|buzo|uniforme|zapatilla|zapa|zapato|bota|bolso|cartera|valija|mochila|sabana|manta|toalla|media|bandera|billetera|accesorio");
familia("alimentos", "cafe|te en hebras|yerba|arroz|fideo|harina|azucar|galletita|pan|bebida|gaseosa|jugo|conserva|snack|alimentos secos|productos envasados|chocolate|vino");
familia("refrigerado", "refrigerada|congelada|perecedera|fresca|en frio|cadena de frio");
familia("refrigerado", "pescado|helado|carne|yogur|queso|lacteo|pollo congelado|productos frescos|productos perecederos|productos refrigerados|productos congelados");
familia("general", "herramienta|taladro|martillo|destornillador|tornillo|materiales de construccion|cemento|madera|tabla|ladrillo|sanitario|repuesto|autoparte|maquinaria|maquina|equipamiento industrial|insumos de oficina|articulos de oficina|utiles|lapiz|birome|resma");
familia("fragil", "vajilla|copa|vaso|taza|plato|ceramico|lampara|obra de arte|obras de arte|instrumento musical|instrumentos musicales|guitarra|violin|piano|florero|adorno|decoracion|pecera|acuario");
familia("voluminoso", "bicicleta|bici|bicis|bici de carrera", [1, 120], 40);
familia("general", "monopatin|cubierta|neumatico|rueda|casco|pelota|raqueta|equipamiento deportivo|articulos deportivos|pesas|patin|patineta");
familia("general", "balanceado|cucha|correa|comedero|rascador|jaula|transportadora|alimento balanceado|alimentos balanceados|alimento para mascotas");
familia("general", "pistola de agua|vehiculos de juguete|automovil de juguete|moto de juguete|autito|cajon vacio|juguetito|juguetes de madera|munequita");
familia("general", "juguete|peluchito|peluche|muneco|muneca|figura|foto|fotografia|dibujo|estatua|escultura|miniatura|maqueta|coleccionable|rompecabezas|juego|cartas");
familia("general", "cosmetico|cosmetica|maquillaje|higiene personal|jabon|panal|shampoo|toallita|detergente|productos de limpieza|escoba|trapo|jardineria|maceta|pala|regadera|manguera|semilla|planta|caja vacia|cajas vacias|cajita vacia|caja para juguetes|pallet vacio");
familia("refrigerado", "comida congelada|alimentos congelados|alimentos refrigerados|comida refrigerada");
familia("general", "jaulas vacias|transportadoras vacias|paquete vacio|cajas para juguetes|paquetes vacios");
familia("general", "heladera portatil|conservadora|heladerita portatil|lampara sin vidrio|lampara de plastico|cama para perro|cama para gato|cama para mascotas|auto de juguete|vehiculo de juguete");
function buscarFamilia(tokens, posicion) {
  for (let largo = Math.min(3, tokens.length - posicion); largo > 0; largo--) {
    const nombre = tokens.slice(posicion, posicion + largo).join(" ");
    const ficha = indice.get(nombre);
    if (ficha) return { ficha, largo, nombre };
  }
  return null;
}
function comienzoSimilar(otra, token) {
  return otra[0] === token[0] || otra.slice(1) === token;
}
var frecuentes = /* @__PURE__ */ new Map([["valena", "ballena"], ["lavarrropas", "lavarropas"], ["microndas", "microondas"]]);
function sugerirPalabra(token) {
  if (token.length < 5 || token.length > 24 || indice.has(token)) return;
  if (frecuentes.has(token)) return frecuentes.get(token);
  const opciones = /* @__PURE__ */ new Set();
  for (let n = token.length - 1; n <= token.length + 1; n++) {
    for (const otra of candidatos.get(n) ?? []) {
      if (!comienzoSimilar(otra, token)) continue;
      if (levenshtein(token, otra) === 1) opciones.add(otra);
    }
  }
  for (let i = 1; i < token.length; i++) {
    const permutada = token.slice(0, i - 1) + token[i] + token[i - 1] + token.slice(i + 1);
    if (candidatos.get(token.length)?.has(permutada)) opciones.add(permutada);
  }
  if (opciones.size === 1) return [...opciones][0];
}

// ../frontend/src/services/botLogistica/extraccionDatos.ts
var UNIDAD = /\b(?:kgs?|kilos?|kilogramos?|gramos?|grs?|g|tn|toneladas?)\b/gi;
function pesosEn(texto) {
  const compacto = texto.replace(/(\d)([a-z])/gi, "$1 $2");
  const pesos = [];
  const descripcion = compacto.replace(UNIDAD, (unidad, posicion) => {
    const previo = compacto.slice(0, posicion).trimEnd().split(" ").pop() ?? "";
    const numero = extraerNumero(previo + " " + unidad, "peso");
    if (!numero || !numero.unidadDetectada) return unidad;
    pesos.push(numero.valor);
    return "|";
  }).replace(/\S{1,24} \|/g, "|");
  return { pesos, descripcion };
}
var PAQUETE = /\b(\d+|[a-z]+) (?:caja|bulto|paquete|pallet|bolsa)s?\b/g;
function cantidadDe(palabra) {
  return extraerNumero(palabra)?.valor;
}
function pesoAmbiguo(frase, pesos, unitario, total, varios, bultos) {
  const anidados = /\b(?:caja|bulto|paquete)s? con (?:\d+|dos|tres|cuatro|cinco|veinte) \w+s\b/.test(frase);
  if (unitario && (anidados || !bultos || total)) return true;
  return pesos.length > 1 || !unitario && !total && (varios || (bultos ?? 0) > 1);
}
function contarPaquetes(frase) {
  const partes = frase.split(/, | y | \+ /);
  const paquetes = [];
  for (const parte of partes) {
    const cantidad = [...parte.matchAll(PAQUETE)].map((m) => cantidadDe(m[1])).find((n) => n !== void 0);
    if (cantidad !== void 0) {
      paquetes.push(cantidad);
      continue;
    }
    const elipsis = parte.match(/^(\d+|[a-z]+) de \w+/);
    if (!elipsis || !paquetes.length) return;
    const adicionales = cantidadDe(elipsis[1]);
    if (!adicionales) return;
    paquetes.push(adicionales);
  }
  return paquetes.reduce((a, b) => a + b, 0);
}
function datosFisicos(texto) {
  const frase = normalizar(texto);
  const bultos = contarPaquetes(frase);
  const { pesos, descripcion } = pesosEn(frase);
  const unitario = /\bcada (?:un[oa]|caja|paquete|bulto|pieza)\b/.test(frase);
  const total = /\b(?:en total|peso total|en conjunto)\b/.test(frase);
  const varios = /\b(?:[2-9]|\d{2,}|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|veinte) \w+s\b/.test(descripcion);
  const ambiguo = pesoAmbiguo(frase, pesos, unitario, total, varios, bultos);
  const factor = unitario ? bultos : 1;
  const peso = pesos.length === 1 && !ambiguo ? pesos[0] * (factor ?? 1) : void 0;
  return { bultos, peso, unitario: unitario && !ambiguo ? pesos[0] : void 0, ambiguo: ambiguo && pesos.length > 0, pesos };
}

// ../frontend/src/services/botLogistica/restricciones.ts
var mensajes = {
  personas: "En Logitrak transportamos objetos y mercader\xEDa, no personas. \xBFQu\xE9 producto quer\xE9s enviar?",
  animales: "No transportamos animales vivos. Si es un juguete o un accesorio, contame cu\xE1l.",
  armas: "No transportamos armas, municiones, explosivos ni pirotecnia. \xBFQuer\xE9s cambiar la carga?",
  drogas: "No transportamos drogas ni sustancias prohibidas. \xBFQu\xE9 otro producto quer\xE9s enviar?",
  dinero: "No transportamos efectivo, t\xEDtulos ni joyas. \xBFQu\xE9 otro objeto quer\xE9s enviar?",
  peligro: "Los t\xE9rminos excluyen materiales inflamables, t\xF3xicos o peligrosos. Cambi\xE1 la descripci\xF3n para continuar.",
  ilegal: "No podemos transportar mercader\xEDa robada, ilegal o de contrabando."
};
var gentilicios = /* @__PURE__ */ new Set();
var motivos = /* @__PURE__ */ new Map();
function registrar(motivo, lista, gentilicio = false) {
  for (const base of lista.split(" ")) {
    for (const palabra of base.endsWith("@") ? [base.slice(0, -1) + "o", base.slice(0, -1) + "a"] : [base]) {
      indexarVariantes(palabra);
      for (const forma of variantes(palabra)) {
        motivos.set(forma, motivo);
        if (gentilicio) gentilicios.add(forma);
      }
    }
  }
}
registrar("personas", "persona pasajer@ gente acompanante hombre mujer senor senora adult@ bebe nin@ nene nena chic@ pib@ muchach@ adolescente chabon flac@ menor familiar familia pareja amig@ hij@ herman@ prim@ sobrin@ ti@ madre padre mama papa abuel@ niet@ novi@ espos@ marid@ vecin@ suegr@ colega companer@");
registrar("personas", "medic@ doctor doctora enfermer@ profesor profesora docente maestr@ abogad@ actor actriz policia plomero electricista mecanic@ chofer chofera conductor conductora trabajador trabajadora emplead@ jugador jugadora escritora escritor cociner@ ingenier@ tecnico pasajera");
registrar("personas", "peruan@ argentin@ brasilen@ brasiler@ frances francesa chilen@ bolivian@ paraguay@ uruguay@ colombian@ venezolan@ ecuatorian@ mexican@ espanol espanola american@ estadounidense canadiense cuban@ dominican@ italian@ aleman alemana ingles inglesa japones japonesa chin@ corean@ rus@ portugues portuguesa australian@ african@ indi@ porten@ cordobes cordobesa", true);
registrar("animales", "animal mascota bicho cria perro perra perrito perrita perrazo cachorro cachorra caniche firulais gato gata gatito gatita michi michis conejo conejito cobayo hamster huron raton rata chinchilla tortuga pez peces pececito loro lorito pajaro pajarito ave canario cotorra paloma gallina gallo pollito pato ganso aguila buho pinguino");
registrar("animales", "ballena ballenita delfin tiburon orca foca pulpo medusa caballito caballo yegua potrillo pony vaca toro ternero oveja cabra cerdo chancho burro llama alpaca elefante leon leona tigre jaguar puma oso mono gorila jirafa cebra zorro lobo carpincho ciervo rinoceronte canguro");
registrar("animales", "reptil cocodrilo yacare serpiente vibora cobra boa iguana lagarto lagartija camaleon rana sapo anfibio insecto arana tarantula alacran mariposa abeja hormiga grillo");
registrar("armas", "arma pistola revolver fusil rifle escopeta metralleta municion bala cartucho explosivo dinamita polvora granada pirotecnia cohete petardo");
registrar("drogas", "droga marihuana cannabis porro cocaina estupefaciente faso heroina narcotico");
registrar("dinero", "dinero efectivo billete dolar titulo joya alhaja");
registrar("peligro", "inflamable combustible nafta gasolina gasoil garrafa explosiva toxic@ peligros@ corrosiv@ radiactiv@ venen@ venenos@ acido");
registrar("ilegal", "robado robada contrabando ilegal prohibid@");
function partesDeCarga(descripcion) {
  return normalizar(descripcion).replace(/(\d),(\d)/g, "$1.$2").replace(/([a-z])\./g, "$1,").split(/[,;+/&\n]|\b(?:y|e|mas|junto a|ademas de|pero|sino|tambien)\b/).map((parte) => parte.trim()).filter(Boolean).filter((parte) => !/^no (?:quiero |necesito )?(?:enviar|mandar|llevar|envio|mando) (?:un |una |mi )?\w+$/.test(parte));
}
var destinatario = /\bpara (?:mi |mis |su |sus |el |la |un |una |los |las )?$/;
var representacion = /\b(?:figura|muneco|peluche|juguete|foto|fotografia|estatua|dibujo|imagen|escultura|maqueta|miniatura)s? (?:de |del |con forma de )(?:un |una |mi |la |el )?$/;
var nacionalidad = /\b(?:cafe|camiseta|bandera|libro|yerba|escritor|jugador|remera|vino|producto|uniforme|marca)s? $/;
function esReferencia(motivo, antes, despues) {
  if (motivo === "personas") {
    return destinatario.test(antes) || representacion.test(antes) || /\bde (?:mi |mis |su )$/.test(antes) || /\blibro de (?:un |una )$/.test(antes) || /\b(?:ropa|uniforme|juguetes?|cochecito|carrito|silla|cuna|libros?|utiles|panales|camiseta|documentos) de $/.test(antes);
  }
  if (motivo !== "animales" && motivo !== "armas") return false;
  if (representacion.test(antes) || /^(?:de (?:juguete|peluche)|en miniatura)\b/.test(despues)) return true;
  if (motivo === "armas") return /^de (?:agua|airsoft de juguete)\b/.test(despues);
  return destinatario.test(antes) || antes.endsWith("marca ") || /\b(?:comida|alimento|balanceado|cucha|cama|juguete|correa|arena|accesorio|jaula vacia|pecera vacia)s? de $/.test(antes);
}
function detectar(parte) {
  if (/\b(?:llevarme|llevame|llevarnos|trasladarme|trasladarnos|viajar|me (?:llevas|llevan|lleva|lleven|trasladen))\b/.test(parte)) return "personas";
  if (/\bfuegos? artificiales?\b/.test(parte)) return "armas";
  if (/\b(?:titulos? valores?|valores? negociables?|plata en efectivo)\b/.test(parte)) return "dinero";
  const tokens = tokenizar(parte);
  for (const [i, token] of tokens.entries()) {
    const motivo = motivos.get(token);
    if (!motivo) continue;
    const antes = tokens.slice(0, i).join(" ") + " ";
    const despues = tokens.slice(i + 1).join(" ");
    if (gentilicios.has(token) && nacionalidad.test(antes)) continue;
    if (token === "chicos" && antes.endsWith("paquetes ")) continue;
    if (!esReferencia(motivo, antes, despues)) return motivo;
  }
}
function terminoRestringido(token) {
  return motivos.has(token);
}
function cargaNoPermitida(descripcion) {
  for (const parte of partesDeCarga(descripcion)) {
    const motivo = detectar(parte);
    if (motivo) return { motivo, mensaje: mensajes[motivo] };
  }
  return null;
}

// ../frontend/src/services/botLogistica/cargas.ts
var aclarar = (mensaje, opciones) => ({ estado: "aclaracion", mensaje, opciones });
var revision = (mensaje) => ({ estado: "revision", mensaje, opciones: ["Hablar con soporte", "Cambiar descripci\xF3n"] });
var generica = "\xBFQu\xE9 objeto quer\xE9s enviar? Contame qu\xE9 es y de qu\xE9 material est\xE1 hecho.";
var temperaturas = ["Temperatura ambiente", "Refrigerado", "Congelado", "No estoy seguro"];
var frio = /\b(?:refrigerad|congelad|cadena de frio|pereceder|fresc|helado|pescado|carne|lacteo|yogur|queso)/;
var envase = /\b((?:caja|paquete|bulto|pallet|bolsa|regalo|jaula|pecera|acuario|transportadora)s?)\b/;
var ignorar = new Set([
  "a al el la lo los las de del mi mis su sus un una unos unas en con para es son se que me par cada uno",
  "quiero necesito mandar enviar llevar transportar tengo enviarle gustaria quisiera debo traslado envio trasladar transporto",
  "pesa pesan kg kilos total aproximadamente aprox encomienda pequeno pequena grande muy nuevo nueva usados usadas usada usado",
  "cajita producto productos material algun"
].join(" ").split(" "));
function identificar(parte) {
  const tokens = tokenizar(parte);
  const objetos = [];
  for (let i = 0; i < tokens.length; i++) {
    const hallazgo = buscarFamilia(tokens, i);
    if (!hallazgo) continue;
    const { ficha, nombre, largo } = hallazgo;
    const cantidad = cantidadDe(tokens[i - 1] ?? "") ?? 1;
    objetos.push({ nombre, cantidad, ficha });
    i += largo - 1;
  }
  if (objetos.some((o) => o.nombre === "miniatura") && !parte.includes(" con ")) {
    return objetos.filter((o) => o.nombre === "miniatura");
  }
  return objetos;
}
function condiciones(parte) {
  if (/\b(?:(?:medicament|medicin|farmac|vacuna|biologic|muestra|quirurgic)\w*|insumos? medicos?|sangre|laboratorio|autorizacion especial)\b/.test(parte)) {
    return revision("Consult\xE1 con soporte las condiciones de transporte y las autorizaciones sanitarias antes de cotizar.");
  }
  if (/\b(?:(?:pintura|solvente|bateria|plaguicida|perfume)s?|quimic\w*|gas|aerosol(?:es)?|lavandina|valores|joyeria)\b/.test(parte)) {
    return revision("Necesitamos revisar la composici\xF3n, los riesgos y la documentaci\xF3n con soporte antes de cotizar.");
  }
  if (/\b(?:auto|automovil|vehiculo|moto)s?\b/.test(parte) && !/\b(?:de juguete|miniatura|repuestos?|accesorios?|maqueta)\b/.test(parte)) {
    return revision("\xBFEs un veh\xEDculo real o una miniatura? Para un veh\xEDculo real consult\xE1 con soporte.");
  }
  if (/\blamparas?\b/.test(parte) && !/\b(?:vidrio|cristal|fragil|plastico|metal)\b/.test(parte)) {
    return aclarar("\xBFLa l\xE1mpara tiene partes de vidrio o necesita protecci\xF3n especial?", ["Con vidrio", "Sin vidrio"]);
  }
  if (/\b(?:comida|alimentos?|viandas?|pizza|catering|verduras?|frutas?|productos frescos|perecederos?)\b/.test(parte) && !/\b(?:(?:envasad|sec|balancead|refrigerad|congelad)[oa]s?|para (?:perro|gato|mascota)s?|ambiente)\b/.test(parte)) {
    return aclarar("\xBFPuede viajar a temperatura ambiente o necesita fr\xEDo?", temperaturas);
  }
  if (frio.test(parte) && /\b(?:ambiente|sin frio)\b/.test(parte)) return revision("Las condiciones de temperatura se contradicen. Consult\xE1 con soporte.");
}
function desconocido(parte, descripcion) {
  const contenedor = parte.match(envase)?.[1];
  const tokens = tokenizar(parte).filter((t) => !ignorar.has(t) && !terminoRestringido(t) && !envase.test(t) && !cantidadDe(t));
  for (const token of tokens.slice(0, 4)) {
    const propuesta = sugerirPalabra(token);
    if (!propuesta) continue;
    const sugerencia = normalizar(descripcion).replace(new RegExp("\\b" + token + "\\b"), propuesta);
    return { estado: "confirmacion", sugerencia, mensaje: "\xBFQuisiste decir \xAB" + sugerencia + "\xBB?", opciones: ["S\xED, exactamente", "No, es otra cosa", "Corregir descripci\xF3n"] };
  }
  if (contenedor?.startsWith("regalo")) return aclarar("\xBFQu\xE9 contiene el regalo? No hace falta que me digas para qui\xE9n es.");
  if (contenedor) return aclarar("\xBFQu\xE9 contiene " + (contenedor === "caja" ? "la caja" : "el paquete o regalo") + "? Si est\xE1 vac\xEDo, avisame.");
  return aclarar(generica);
}
function soloAtributos(objetos) {
  return objetos.every((o) => /^(?:fragil|frio|refrigerad[oa]s?|congelad[oa]s?|cadena de frio|fresc[oa]s?)$/.test(o.nombre));
}
function objetoDudoso(parte, descripcion) {
  const tokens = tokenizar(parte);
  for (const [i, token] of tokens.entries()) {
    if (buscarFamilia(tokens, i)) return;
    if (ignorar.has(token) || envase.test(token) || cantidadDe(token) !== void 0) continue;
    if (terminoRestringido(token) || /^(?:vacia|sin|no|mi|quiero|son|desde|unico|necesitaria|traer|tipo)$/.test(token)) return;
    if (["de", "del", "con", "para"].includes(tokens[i + 1])) return desconocido(token, descripcion);
  }
}
function evaluarParte(parte, descripcion, objetos) {
  const especial = condiciones(parte);
  if (especial) return especial;
  if (/\b(?:desconocid[oa]s?|no se que|cosas? varias?|merca|varios|sin identificar)\b/.test(parte)) {
    return aclarar("Necesito identificar el contenido. \xBFQu\xE9 productos espec\xEDficos quer\xE9s enviar?");
  }
  if (!objetos.length) return desconocido(parte, descripcion);
  if (soloAtributos(objetos)) return aclarar(generica);
  const pendiente = objetoDudoso(parte, descripcion);
  if (pendiente) return pendiente;
  if (/\b(?:jaula|pecera|acuario|transportadora)s?\b/.test(parte) && !/\bvaci[oa]s?\b/.test(parte)) {
    return aclarar("\xBFEst\xE1 vac\xEDa o incluye alg\xFAn contenido?", ["Vac\xEDa", "Cambiar descripci\xF3n"]);
  }
  if (/\b(?:con|de) (?:un |una )?(?:cosa|algo|objeto|productos?)\b/.test(parte) && !/\bproductos? (?:de limpieza|envasados|frescos|refrigerados|congelados|perecederos)\b/.test(parte)) return aclarar(generica);
  const agregado = parte.split(/\bcon\b/).slice(1);
  for (const extra of agregado) {
    if (!identificar(extra).length && !/\b(?:forma de|tapa|ruedas|embalaje|proteccion)\b/.test(extra)) return desconocido(extra, descripcion);
  }
}
function decidir(descripcion, partes, grupos) {
  if (!partes.length || descripcion.length > 300) return aclarar("Describ\xED la carga en hasta 300 caracteres.");
  const prohibida = cargaNoPermitida(descripcion);
  if (prohibida) return { estado: "prohibido", mensaje: prohibida.mensaje };
  if (esTextoIlegible(descripcion) || /\b(?:algo|cosa|cosas|objetos?) de\b/.test(normalizar(descripcion))) return aclarar(generica);
  const dudas = partes.map((p, i) => evaluarParte(p, descripcion, grupos[i])).filter((d) => !!d);
  if (dudas.length) return dudas.find((d) => d.estado === "revision") ?? dudas[0];
  const categorias = grupos.flat().map((o) => o.ficha.categoria);
  const comida = (c) => c === "alimentos" || c === "refrigerado";
  if (categorias.some(comida) && (grupos.some((g) => !g.some((o) => comida(o.ficha.categoria))) || categorias.some((c) => !comida(c) && c !== "fragil"))) {
    return revision("Los alimentos deben viajar separados de otros productos. Divid\xED el env\xEDo o consult\xE1 con soporte.");
  }
  if (categorias.some((c) => ["peligroso", "medicinal"].includes(c))) return revision("El protocolo necesita revisi\xF3n de soporte.");
  const especial = categorias.some((c) => ["fragil", "refrigerado", "voluminoso"].includes(c));
  return { estado: especial ? "restringido" : "permitido", mensaje: "" };
}
function categoriaPrincipal(categorias, objetos) {
  const obligatoria = categorias.find((c) => c.capacidadRequerida);
  if (obligatoria) return obligatoria;
  const evidencias = (categoria) => objetos.filter((o) => o.ficha.categoria === categoria.id).length;
  const general = CATEGORIAS_CARGA.find((c) => c.id === "general");
  return categorias.reduce((mejor, c) => evidencias(c) > evidencias(mejor) ? c : mejor, categorias[0] ?? general);
}
function perfilDe(descripcion, objetos, decision) {
  const presentes = new Set(objetos.map((o) => o.ficha.categoria));
  const categorias = CATEGORIAS_CARGA.filter((c) => presentes.has(c.id));
  const principal = categoriaPrincipal(categorias, objetos);
  const base = descripcion ? 40 : 20;
  const puntaje = objetos.length && decision.estado !== "aclaracion" ? 92 : base;
  const nivel = puntaje >= 75 ? "alta" : "baja";
  return {
    descripcion: descripcion || "Carga sin descripci\xF3n",
    categoria: principal.id,
    etiqueta: principal.etiqueta,
    recargoPct: principal.recargoPct,
    requisitos: [...new Set(categorias.flatMap((c) => c.requisitos))],
    capacidadRequerida: principal.capacidadRequerida,
    puntaje: decision.estado === "confirmacion" ? 60 : puntaje,
    confianza: decision.estado === "confirmacion" ? "media" : nivel
  };
}
function analizarCarga(texto) {
  const descripcion = typeof texto === "string" ? texto.trim() : "";
  const partes = descripcion.length <= 300 ? partesDeCarga(descripcion) : [];
  const grupos = partes.map(identificar);
  const objetos = grupos.flat();
  const decision = decidir(descripcion, partes, grupos);
  const perfil = perfilDe(descripcion, objetos, decision);
  const apta = decision.estado === "permitido" || decision.estado === "restringido";
  return { ...decision, apta, objetos, perfil, lenguaje: apta ? 95 : Math.min(60, perfil.puntaje) };
}

// ../frontend/src/services/botLogistica/coherencia.ts
function problema(codigo, mensaje) {
  return { codigo, mensaje, severidad: "critica" };
}
function medidas(dimensiones) {
  const lados = [dimensiones?.largo, dimensiones?.ancho, dimensiones?.alto].filter((v) => v !== void 0);
  const max = CONFIG_OPERATIVA.limites.dimensionMaxCm;
  if (lados.some((v) => !Number.isFinite(v) || v < 0.1 || v > max)) {
    return problema("dimension_fuera_de_rango", "Revis\xE1 las medidas. Cada lado debe ser positivo y de hasta " + max + " cm.");
  }
  return lados;
}
function medidasAtipicas(objetos, texto, lados) {
  const pulgadas = texto.match(/\b(\d{2,3}) *(?:pulgadas?|["″])/);
  const diagonal = pulgadas && objetos.some((o) => o.ficha.nombre === "televisor") ? Number(pulgadas[1]) * 2.54 : 0;
  const ladoDeclarado = texto.match(/\b(?:caja|bicicleta|bici) de (\d+) cm\b/);
  const lado = ladoDeclarado ? Number(ladoDeclarado[1]) : Math.max(...lados);
  if (ladoDeclarado || lados.length === 3) {
    const corto = objetos.some((o) => o.ficha.ladoCm && lado < o.ficha.ladoCm);
    if (corto || diagonal > Math.sqrt(3) * lado) {
      return problema("dimensiones_incoherentes", "Las medidas parecen peque\xF1as para esa carga. Revis\xE1 los lados o aclarame si es una miniatura.");
    }
  }
}
function pesoAtipico(objetos, peso) {
  const minimo = objetos.reduce((suma, o) => suma + (o.ficha.kg?.[0] ?? 0) * o.cantidad, 0);
  const referencia = objetos.find((o) => o.ficha.kg);
  if (!referencia?.ficha.kg) return;
  const maximo = referencia.ficha.kg[1] * referencia.cantidad;
  const solo = objetos.every((o) => o === referencia || o.ficha.categoria === "documentos");
  if (peso < minimo || solo && peso > maximo) {
    const detalle = referencia.ficha.nombre === "heladera" ? " \xBFEs port\xE1til o una miniatura?" : " \xBFQuer\xE9s corregir el peso o la descripci\xF3n?";
    return problema("peso_incoherente", "El peso parece at\xEDpico para " + referencia.nombre + "." + detalle);
  }
}
function contrastar(texto, peso, bultos) {
  const datos = datosFisicos(texto);
  if (datos.bultos !== void 0 && datos.bultos !== bultos) {
    return problema("bultos_invalido", "La cantidad de paquetes de la descripci\xF3n no coincide con los bultos. Revis\xE1 ambos datos.");
  }
  if (datos.ambiguo || datos.peso !== void 0 && Math.abs(datos.peso - peso) > 5e-3) {
    return problema("peso_incoherente", "Revis\xE1 el peso unitario y el total. Indic\xE1 el peso total por separado.");
  }
}
var codigos = {
  prohibido: "carga_no_permitida",
  revision: "carga_restringida",
  aclaracion: "carga_requiere_aclaracion",
  confirmacion: "carga_requiere_aclaracion"
};
function validarCarga(solicitud) {
  const { pesoKg, bultos, dimensiones, descripcionCarga } = solicitud;
  const lados = medidas(dimensiones);
  if (!Array.isArray(lados)) return lados;
  const analisis = analizarCarga(descripcionCarga ?? "");
  const { estado, mensaje, perfil, objetos } = analisis;
  if (estado !== "permitido" && estado !== "restringido") return problema(codigos[estado], mensaje);
  const texto = normalizar(perfil.descripcion);
  const contradiccion = contrastar(texto, pesoKg, bultos);
  if (contradiccion) return contradiccion;
  const fisica = pesoAtipico(objetos, pesoKg) ?? medidasAtipicas(objetos, texto, lados);
  if (fisica) return fisica;
  return { perfil, lenguaje: analisis.lenguaje, fisica: lados.length === 3 ? 95 : 85 };
}

// ../frontend/src/services/botLogistica/direcciones.ts
var CONECTORES = /* @__PURE__ */ new Set(["de", "del", "la", "el", "los", "las", "y", "e", "al"]);
function capitalizar(texto) {
  return texto.split(" ").filter(Boolean).map(
    (palabra, i) => CONECTORES.has(palabra) && i > 0 ? palabra : palabra.charAt(0).toUpperCase() + palabra.slice(1)
  ).join(" ");
}
var CANDIDATOS = [
  ...LOCALIDADES.flatMap((localidad) => localidad.alias.map((alias) => ({ alias, localidad, barrio: null }))),
  ...BARRIOS.flatMap((barrio) => {
    const localidad = LOCALIDADES.find((l) => l.id === barrio.localidadId);
    if (!localidad) return [];
    return [normalizar(barrio.nombre), ...barrio.alias ?? []].map((alias) => ({
      alias,
      localidad,
      barrio: barrio.nombre
    }));
  })
];
function segmentosDeLocalidad(texto) {
  const n = normalizar(texto);
  const partes = n.split(",").map((s) => s.trim());
  let tramos;
  if (partes.length > 1) {
    tramos = partes.slice(1);
  } else {
    const palabras = n.split(" ");
    const iAltura = palabras.findIndex((p, i) => i > 0 && /^\d{1,5}$/.test(p));
    tramos = iAltura >= 0 ? [palabras.slice(iAltura + 1).join(" ")] : [];
  }
  return tramos.map((t) => t.split(" ").filter((p) => p && !/\d/.test(p)).join(" ").replace(/[.;:]+$/g, "").trim()).filter((t) => t.length >= 3 && !/^(piso|dpto|depto|departamento|cp)\b/.test(t));
}
function contienePalabras(tramo, alias) {
  return ` ${tramo} `.includes(` ${alias} `);
}
function resolverLocalidad(texto) {
  const tramos = segmentosDeLocalidad(texto);
  for (const tramo of tramos) {
    const coincidencias = CANDIDATOS.filter((c) => contienePalabras(tramo, c.alias));
    if (coincidencias.length) {
      const elegido = coincidencias.reduce((a, b) => b.alias.length > a.alias.length ? b : a);
      return { localidad: elegido.localidad, corregida: false, barrio: elegido.barrio };
    }
  }
  let mejor = null;
  for (const tramo of tramos.filter((t) => t.length >= 4)) {
    for (const candidato of CANDIDATOS) {
      const s = similitud(tramo, candidato.alias);
      if (s >= 0.78 && (!mejor || s > mejor.puntaje)) mejor = { ...candidato, puntaje: s };
    }
  }
  return mejor ? { localidad: mejor.localidad, corregida: true, barrio: mejor.barrio } : null;
}
function extraerComponentes(texto) {
  const n = normalizar(texto);
  const cpa = n.match(/\b[a-z]\d{4}[a-z]{3}\b/);
  const cpPrefijo = n.match(/\bc\.?p\.?\s*:?\s*(\d{4})\b/);
  const codigoPostal = cpa ? cpa[0].toUpperCase() : cpPrefijo ? cpPrefijo[1] : null;
  const piso = n.match(/\b(?:piso\s*\d+|\d+\s*[°º]\s*(?:piso)?|dpto\.?\s*[a-z0-9]|depto\.?\s*[a-z0-9]|departamento\s*[a-z0-9])\b/);
  const pisoDepto = piso ? piso[0] : null;
  const palabras = texto.split(",")[0].split(/\s+/).filter(Boolean).filter((p) => !codigoPostal || normalizar(p) !== normalizar(codigoPostal));
  let tipoVia = null;
  let nombreVia = null;
  let altura = null;
  let indiceAltura = -1;
  const inicio = TIPOS_VIA.includes(normalizar(palabras[0] ?? "").replace(".", "")) ? 2 : 1;
  for (let i = inicio; i < palabras.length; i++) {
    const hayViaPrevia = palabras.slice(0, i).some((p) => /[a-zñáéíóú]/i.test(p));
    if (hayViaPrevia && /^\d{1,5}$/.test(palabras[i])) {
      indiceAltura = i;
      altura = parseInt(palabras[i], 10);
      break;
    }
  }
  const palabrasVia = (indiceAltura >= 0 ? palabras.slice(0, indiceAltura) : palabras).filter(
    (p) => /[a-zñáéíóú0-9]/i.test(p)
  );
  const primera = palabrasVia[0] ? normalizar(palabrasVia[0]).replace(/\./g, "") : null;
  if (primera && TIPOS_VIA.includes(primera)) {
    tipoVia = primera;
    nombreVia = palabrasVia.slice(1).join(" ") || null;
  } else if (palabrasVia.length > 0) {
    nombreVia = palabrasVia.join(" ");
  }
  return { tipoVia, nombreVia, altura, pisoDepto, codigoPostal };
}
function nivelDesdePuntaje(puntaje) {
  if (puntaje >= 75) return "alta";
  if (puntaje >= 50) return "media";
  return "baja";
}
function construirNormalizada(componentes, localidad, barrio, textoOriginal) {
  if (!componentes.nombreVia) return textoOriginal.trim();
  const ABREVIATURAS = {
    av: "Av.",
    avda: "Av.",
    avenida: "Av.",
    bv: "Bv.",
    bulevar: "Bv.",
    boulevard: "Bv.",
    diag: "Diag.",
    pje: "Pje.",
    au: "Au.",
    rn: "RN",
    rp: "RP"
  };
  const tipo = componentes.tipoVia ? ABREVIATURAS[componentes.tipoVia] ?? capitalizar(componentes.tipoVia) : "";
  const partes = [];
  const via = `${tipo} ${capitalizar(componentes.nombreVia)}`.trim();
  partes.push(componentes.altura ? `${via} ${componentes.altura}` : via);
  if (componentes.pisoDepto) partes.push(capitalizar(componentes.pisoDepto));
  if (barrio) partes.push(barrio);
  if (localidad) {
    partes.push(localidad.nombre);
    if (localidad.provincia !== localidad.nombre) partes.push(localidad.provincia);
  }
  return partes.join(", ");
}
function analizarDireccion(textoOriginal) {
  const problemas = [];
  const texto = textoOriginal.trim();
  const base = {
    textoOriginal,
    textoNormalizado: texto,
    componentes: { tipoVia: null, nombreVia: null, altura: null, pisoDepto: null, codigoPostal: null },
    localidad: null,
    localidadCorregida: false,
    barrio: null,
    problemas
  };
  const invalida = (extra) => ({
    ...base,
    ...extra,
    veredicto: "invalida",
    puntaje: 0,
    confianza: "baja",
    problemas
  });
  if (!texto) {
    problemas.push({
      codigo: "direccion_vacia",
      severidad: "critica",
      mensaje: "No recib\xED ninguna direcci\xF3n.",
      sugerencia: 'Indic\xE1 calle, altura y localidad. Ej: "Av. Corrientes 1300, CABA".'
    });
    return invalida();
  }
  if (texto.length < 6) {
    problemas.push({
      codigo: "direccion_corta",
      severidad: "critica",
      mensaje: "La direcci\xF3n es demasiado corta para ser real.",
      sugerencia: 'Necesito al menos calle y altura. Ej: "Mitre 450, Quilmes".'
    });
    return invalida();
  }
  if (esTextoDePrueba(texto)) {
    problemas.push({
      codigo: "texto_de_prueba",
      severidad: "critica",
      mensaje: "Eso parece un texto de prueba, no una direcci\xF3n real.",
      sugerencia: "Escrib\xED la direcci\xF3n verdadera de retiro o entrega."
    });
    return invalida();
  }
  if (esTextoIlegible(texto)) {
    problemas.push({
      codigo: "texto_ilegible",
      severidad: "critica",
      mensaje: "No puedo reconocer una direcci\xF3n en ese texto.",
      sugerencia: "Revis\xE1 que est\xE9 bien escrita, con calle, altura y localidad."
    });
    return invalida();
  }
  const componentes = extraerComponentes(texto);
  const resolucion = resolverLocalidad(texto);
  const localidad = resolucion?.localidad ?? null;
  const localidadCorregida = resolucion?.corregida ?? false;
  const barrio = resolucion?.barrio ?? null;
  let puntaje = 0;
  const numerada = componentes.tipoVia && /^\d{1,4}$/.test(componentes.nombreVia ?? "");
  if (numerada || componentes.nombreVia && componentes.nombreVia.length >= 3 && /[aeiouáéíóú]/i.test(componentes.nombreVia)) {
    puntaje += 35;
  } else {
    problemas.push({
      codigo: "sin_nombre_de_via",
      severidad: "critica",
      mensaje: "No identifico el nombre de la calle o avenida.",
      sugerencia: 'Empez\xE1 por la calle. Ej: "Av. Santa Fe 3200".'
    });
  }
  if (componentes.altura !== null) {
    if (componentes.altura > 0 && componentes.altura <= CONFIG_OPERATIVA.limites.alturaCalleMax) {
      puntaje += 25;
    } else {
      problemas.push({
        codigo: "altura_implausible",
        severidad: "advertencia",
        mensaje: `La altura ${componentes.altura} no parece existir en una calle real.`,
        sugerencia: "Verific\xE1 el n\xFAmero de puerta."
      });
      puntaje += 5;
    }
  } else {
    problemas.push({
      codigo: "sin_altura",
      severidad: "advertencia",
      mensaje: "Falta la altura (n\xFAmero de puerta).",
      sugerencia: "Agreg\xE1 el n\xFAmero para que el chofer llegue sin demoras."
    });
  }
  if (localidad) {
    puntaje += localidadCorregida ? 15 : 25;
    if (localidadCorregida) {
      problemas.push({
        codigo: "localidad_corregida",
        severidad: "info",
        mensaje: `Interpret\xE9 la localidad como ${localidad.nombre} (${localidad.provincia}).`
      });
    }
  } else {
    const escrito = segmentosDeLocalidad(texto)[0];
    problemas.push(
      escrito ? {
        codigo: "localidad_desconocida",
        severidad: "advertencia",
        mensaje: `No reconozco "${capitalizar(escrito)}" como una ciudad o localidad de nuestra cobertura.`,
        sugerencia: 'Si es un barrio, agreg\xE1 la ciudad al final. Ej: "Cabildo 2000, Belgrano, CABA" o "Mitre 450, Bernal, Quilmes".'
      } : {
        codigo: "localidad_desconocida",
        severidad: "advertencia",
        mensaje: "Falta la ciudad o localidad.",
        sugerencia: 'Agregala despu\xE9s de una coma. Ej: "Av. Corrientes 1300, CABA" o "Bv. Oro\xF1o 1200, Rosario".'
      }
    );
  }
  if (componentes.tipoVia) puntaje += 10;
  if (componentes.codigoPostal) puntaje += 5;
  puntaje = Math.min(100, puntaje);
  let veredicto;
  if (puntaje >= 75 && localidad) veredicto = "verificada";
  else if (puntaje >= 55) veredicto = "plausible";
  else if (puntaje >= 35) veredicto = "dudosa";
  else veredicto = "invalida";
  return {
    ...base,
    textoNormalizado: construirNormalizada(componentes, localidad, barrio, texto),
    componentes,
    localidad,
    localidadCorregida,
    barrio,
    veredicto,
    puntaje,
    confianza: nivelDesdePuntaje(puntaje),
    problemas
  };
}
function esMismaDireccion(a, b) {
  if (a.componentes.nombreVia && b.componentes.nombreVia && a.componentes.altura !== null && b.componentes.altura !== null) {
    const mismaVia = similitud(a.componentes.nombreVia, b.componentes.nombreVia) >= 0.85;
    const mismaLocalidad = !a.localidad || !b.localidad || a.localidad.id === b.localidad.id;
    return mismaVia && a.componentes.altura === b.componentes.altura && mismaLocalidad;
  }
  return similitud(a.textoNormalizado, b.textoNormalizado) >= 0.92;
}
function distanciaHaversineKm(a, b) {
  const R = 6371;
  const rad = (g) => g * Math.PI / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
function estimarDistancia(origen, destino) {
  const { factorRuta, distanciaUrbanaPorDefectoKm } = CONFIG_OPERATIVA;
  if (origen.localidad && destino.localidad) {
    if (origen.localidad.id === destino.localidad.id) {
      const km2 = Math.max(2, origen.localidad.radioKm * 0.7);
      return {
        km: Math.round(km2 * 10) / 10,
        estimada: true,
        detalle: `tramo urbano dentro de ${origen.localidad.nombre}`
      };
    }
    const km = distanciaHaversineKm(origen.localidad, destino.localidad) * factorRuta;
    return {
      km: Math.round(km * 10) / 10,
      estimada: false,
      detalle: `${origen.localidad.nombre} \u2192 ${destino.localidad.nombre} por red vial estimada`
    };
  }
  return {
    km: distanciaUrbanaPorDefectoKm,
    estimada: true,
    detalle: "tramo urbano asumido por falta de localidad verificable"
  };
}

// ../frontend/src/services/botLogistica/tarifas.ts
function nivelDesdePuntaje2(puntaje) {
  if (puntaje >= 75) return "alta";
  if (puntaje >= 50) return "media";
  return "baja";
}
function generarId(prefijo) {
  const azar = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `${prefijo}-${Date.now().toString(36).toUpperCase()}-${azar}`;
}
function calcularFactoresContexto(fecha, origen, destino) {
  const hora = fecha.getHours();
  const franja = CONFIG_OPERATIVA.franjasHorarias.find((f) => hora >= f.desde && hora < f.hasta);
  const multiplicadorHorario = franja?.multiplicador ?? 1;
  const multiplicadorDia = CONFIG_OPERATIVA.multiplicadorPorDia[fecha.getDay()] ?? 1;
  const demandas = [origen.localidad?.indiceDemanda, destino.localidad?.indiceDemanda].filter(
    (d) => typeof d === "number"
  );
  const multiplicadorDemanda = demandas.length ? demandas.reduce((a, b) => a + b, 0) / demandas.length : 1;
  const etiquetas = [];
  if (franja) etiquetas.push(`franja ${franja.nombre}`);
  const dia = fecha.getDay();
  if (dia === 0) etiquetas.push("operativa de domingo");
  else if (dia === 6) etiquetas.push("operativa de s\xE1bado");
  else if (dia === 5) etiquetas.push("viernes de alta rotaci\xF3n");
  if (multiplicadorDemanda > 1.02) etiquetas.push("plaza de alta demanda");
  if (multiplicadorDemanda < 0.98) etiquetas.push("plaza de baja demanda");
  return {
    descripcionFranja: etiquetas.length ? etiquetas.join(" + ") : "horario valle",
    multiplicadorHorario,
    multiplicadorDia,
    multiplicadorDemanda
  };
}
function seleccionarVehiculo(pesoFacturableKg, bultos, volumenDm3, carga, distanciaKm, precioFinal) {
  const candidatos2 = FLOTA.filter((v) => {
    if (pesoFacturableKg > v.maxKg || bultos > v.maxBultos || volumenDm3 > v.maxVolumenDm3) {
      return false;
    }
    if (carga.capacidadRequerida && !v.capacidades.includes(carga.capacidadRequerida)) {
      return false;
    }
    return true;
  });
  if (candidatos2.length === 0) return null;
  let mejor = null;
  for (const vehiculo of candidatos2) {
    const costo = precioFinal?.(vehiculo) ?? vehiculo.tarifaBase + Math.ceil(pesoFacturableKg) * vehiculo.porKg + bultos * vehiculo.porBulto + distanciaKm * vehiculo.porKm;
    if (!mejor || costo < mejor.costoEstimado) {
      const razones = [`cubre ${Math.ceil(pesoFacturableKg)} kg facturables y ${bultos} bulto(s)`];
      if (carga.capacidadRequerida === "cadena_frio") razones.push("equipado con cadena de fr\xEDo");
      if (carga.capacidadRequerida === "carga_voluminosa") razones.push("apto carga voluminosa");
      if (carga.capacidadRequerida === "mercancia_peligrosa") razones.push("habilitado para mercanc\xEDa regulada");
      razones.push("es la unidad de menor costo para este tramo");
      mejor = { vehiculo, motivo: razones.join(", "), costoEstimado: costo };
    }
  }
  return mejor;
}
function formatearHora(fecha) {
  const h = fecha.getHours().toString().padStart(2, "0");
  const m = fecha.getMinutes().toString().padStart(2, "0");
  return `${h}:${m}`;
}
function estimarTiempos(fecha, distanciaKm, vehiculo, factores) {
  const congestion = Math.max(factores.multiplicadorHorario, 1);
  const etaRetiroMin = Math.min(40, Math.round((10 + distanciaKm * 0.12) * congestion));
  const tiempoViajeMin = Math.round((distanciaKm / vehiculo.velocidadMediaKmH * 60 + 8) * congestion);
  const llegada = new Date(fecha.getTime() + (etaRetiroMin + tiempoViajeMin) * 6e4);
  const cierreVentana = new Date(llegada.getTime() + 30 * 6e4);
  const diasDespues = Math.floor((llegada.getTime() - fecha.getTime()) / 864e5);
  let ventanaEntrega;
  if (tiempoViajeMin >= 1440) {
    ventanaEntrega = `Entrega estimada en ${Math.round(tiempoViajeMin / 1440)} d\xEDa(s) (~${formatearHora(llegada)} h)`;
  } else if (diasDespues >= 1 || llegada.getDate() !== fecha.getDate()) {
    ventanaEntrega = `Ma\xF1ana, ${formatearHora(llegada)} \u2013 ${formatearHora(cierreVentana)} h`;
  } else {
    ventanaEntrega = `Hoy, ${formatearHora(llegada)} \u2013 ${formatearHora(cierreVentana)} h`;
  }
  return { etaRetiroMin, tiempoViajeMin, ventanaEntrega };
}
var BONIFICACION_SLA_PCT = 10;
var MARGEN_RETIRO_URBANO_MIN = 5;
var MARGEN_RETIRO_INTERURBANO_MIN = 10;
function plazoRetiroMin(distanciaKm, etaRetiroMin) {
  const margen = distanciaKm > CONFIG_OPERATIVA.umbralInterurbanoKm ? MARGEN_RETIRO_INTERURBANO_MIN : MARGEN_RETIRO_URBANO_MIN;
  return Math.round(etaRetiroMin) + margen;
}
var MAX_DISTANCIA_POR_CALLE_KM = 5e3;
function distanciaPorCalle(km) {
  if (typeof km !== "number" || !Number.isFinite(km) || km <= 0 || km > MAX_DISTANCIA_POR_CALLE_KM) return null;
  return { km: Math.round(km * 10) / 10, estimada: false, detalle: "por calle, seg\xFAn Google Maps" };
}
function distanciaPorCallePlausible(estimadaKm, calleKm) {
  if (!Number.isFinite(estimadaKm) || !Number.isFinite(calleKm) || calleKm <= 0) return false;
  const { umbralInterurbanoKm } = CONFIG_OPERATIVA;
  if (estimadaKm > umbralInterurbanoKm) return calleKm >= estimadaKm * 0.5 && calleKm <= estimadaKm * 2;
  return calleKm <= umbralInterurbanoKm * 2;
}
function redondear(monto) {
  const { redondeoARS } = CONFIG_OPERATIVA;
  return Math.round(monto / redondeoARS) * redondeoARS;
}
function precioDeViaje(vehiculo, pesoFacturableKg, bultos, distancia, carga, valorDeclarado, factores, minimos) {
  const desglose = [];
  desglose.push({ concepto: `Cargo base \u2014 ${vehiculo.nombre}`, monto: vehiculo.tarifaBase, tipo: "base" });
  desglose.push({
    concepto: `Flete por peso facturable (${Math.ceil(pesoFacturableKg)} kg)`,
    monto: Math.ceil(pesoFacturableKg) * vehiculo.porKg,
    tipo: "variable"
  });
  desglose.push({
    concepto: `Manipuleo de ${bultos} bulto(s)`,
    monto: bultos * vehiculo.porBulto,
    tipo: "variable"
  });
  desglose.push({
    concepto: `Recorrido ${distancia.km} km${distancia.estimada ? " (estimado)" : ""}`,
    monto: Math.round(distancia.km * vehiculo.porKm),
    tipo: "variable"
  });
  if (distancia.km > CONFIG_OPERATIVA.umbralInterurbanoKm) {
    desglose.push({
      concepto: "Peajes y gastos de ruta estimados",
      monto: Math.ceil(distancia.km / 50) * CONFIG_OPERATIVA.peajeCada50KmARS,
      tipo: "recargo"
    });
  }
  const subtotal = desglose.reduce((acc, l) => acc + l.monto, 0);
  if (carga.recargoPct > 0) {
    desglose.push({
      concepto: `Manejo especial \u2014 ${carga.etiqueta} (+${carga.recargoPct}%)`,
      monto: Math.round(subtotal * carga.recargoPct / 100),
      tipo: "recargo"
    });
  }
  if (valorDeclarado && valorDeclarado > 0) {
    desglose.push({
      concepto: "Seguro de mercader\xEDa (valor declarado)",
      monto: Math.round(valorDeclarado * CONFIG_OPERATIVA.seguroPctValorDeclarado),
      tipo: "recargo"
    });
  }
  const subtotalConRecargos = desglose.reduce((acc, l) => acc + l.monto, 0);
  const multiplicadorTotal = factores.multiplicadorHorario * factores.multiplicadorDia * factores.multiplicadorDemanda;
  const ajusteDinamico = Math.round(subtotalConRecargos * (multiplicadorTotal - 1));
  if (ajusteDinamico !== 0) {
    desglose.push({
      concepto: `Ajuste din\xE1mico (${factores.descripcionFranja})`,
      monto: ajusteDinamico,
      tipo: ajusteDinamico > 0 ? "recargo" : "descuento"
    });
  }
  const total = subtotalConRecargos + ajusteDinamico;
  const minimo = minimos[vehiculo.id];
  if (!Number.isSafeInteger(minimo) || minimo < 0 || minimo % CONFIG_OPERATIVA.redondeoARS !== 0) {
    throw new Error("M\xEDnimo inv\xE1lido para " + vehiculo.id);
  }
  if (redondear(total) < minimo) {
    desglose.push({ concepto: "Ajuste por tarifa m\xEDnima", monto: minimo - total, tipo: "recargo" });
    return { precio: minimo, desglose };
  }
  return { precio: redondear(total), desglose };
}
function cotizarSync(solicitud, minimos = MINIMOS_ARS) {
  const fecha = solicitud.fecha ?? /* @__PURE__ */ new Date();
  const { limites } = CONFIG_OPERATIVA;
  const problemas = [];
  const origen = analizarDireccion(solicitud.origen);
  const destino = analizarDireccion(solicitud.destino);
  if (origen.veredicto === "invalida") {
    problemas.push(...origen.problemas.filter((p) => p.severidad === "critica"));
  }
  if (destino.veredicto === "invalida") {
    problemas.push(...destino.problemas.filter((p) => p.severidad === "critica"));
  }
  if (problemas.length > 0) {
    return {
      exito: false,
      motivo: "Necesito direcciones reales de retiro y entrega para cotizar.",
      problemas
    };
  }
  const sinCiudad = [origen, destino].filter((d) => !d.localidad);
  if (sinCiudad.length > 0) {
    return {
      exito: false,
      motivo: "Necesito la ciudad o localidad de retiro y de entrega para calcular la distancia.",
      problemas: sinCiudad.map((d) => ({
        ...d.problemas.find((p) => p.codigo === "localidad_desconocida") ?? {
          codigo: "localidad_desconocida",
          mensaje: "Falta la ciudad o localidad."
        },
        severidad: "critica"
      }))
    };
  }
  const incompletas = [origen, destino].flatMap((d) => d.problemas.filter(
    (p) => ["sin_nombre_de_via", "sin_altura", "altura_implausible"].includes(p.codigo)
  ));
  if (incompletas.length) return { exito: false, motivo: "Complet\xE1 calle y altura en ambas direcciones.", problemas: incompletas };
  if (esMismaDireccion(origen, destino)) {
    return {
      exito: false,
      motivo: "El punto de retiro y el de entrega son el mismo lugar.",
      problemas: [
        {
          codigo: "origen_igual_destino",
          severidad: "critica",
          mensaje: "Origen y destino coinciden.",
          sugerencia: "Revis\xE1 una de las dos direcciones."
        }
      ]
    };
  }
  if (!Number.isFinite(solicitud.pesoKg) || solicitud.pesoKg < limites.pesoMinKg) {
    return {
      exito: false,
      motivo: "El peso informado no es v\xE1lido.",
      problemas: [
        {
          codigo: "peso_invalido",
          severidad: "critica",
          mensaje: `Necesito un peso real en kg (m\xEDnimo ${limites.pesoMinKg} kg).`
        }
      ]
    };
  }
  if (solicitud.pesoKg > limites.pesoMaxKg) {
    return {
      exito: false,
      motivo: `El env\xEDo supera la capacidad m\xE1xima de la flota (${limites.pesoMaxKg} kg).`,
      problemas: [
        {
          codigo: "peso_fuera_de_rango",
          severidad: "critica",
          mensaje: "Carga fuera del rango operable.",
          sugerencia: "Para cargas industriales, contact\xE1 al \xE1rea comercial."
        }
      ]
    };
  }
  const { bultos } = solicitud;
  if (!Number.isInteger(bultos) || bultos < 1) {
    const mensaje = "Indic\xE1 una cantidad entera y positiva de bultos.";
    return { exito: false, motivo: mensaje, problemas: [{ codigo: "bultos_invalido", severidad: "critica", mensaje }] };
  }
  if (bultos > limites.bultosMax) {
    return {
      exito: false,
      motivo: `Operamos hasta ${limites.bultosMax} bultos por viaje.`,
      problemas: [
        {
          codigo: "bultos_fuera_de_rango",
          severidad: "critica",
          mensaje: "Cantidad de bultos fuera de rango."
        }
      ]
    };
  }
  const validacion = validarCarga(solicitud);
  if ("codigo" in validacion) return { exito: false, motivo: validacion.mensaje, problemas: [validacion] };
  const carga = validacion.perfil;
  const dim = solicitud.dimensiones;
  const volumenUnitarioCm3 = dim?.largo && dim?.ancho && dim?.alto ? dim.largo * dim.ancho * dim.alto : 0;
  const volumenTotalDm3 = volumenUnitarioCm3 * bultos / 1e3;
  const pesoRealKg = solicitud.pesoKg;
  const pesoVolumetricoKg = volumenUnitarioCm3 * bultos / CONFIG_OPERATIVA.divisorVolumetrico;
  const pesoFacturableKg = Math.max(pesoRealKg, pesoVolumetricoKg);
  const distancia = distanciaPorCalle(solicitud.distanciaPorCalleKm) ?? estimarDistancia(origen, destino);
  const factores = calcularFactoresContexto(fecha, origen, destino);
  const calcularPrecio = (vehiculo2) => precioDeViaje(
    vehiculo2,
    pesoFacturableKg,
    bultos,
    distancia,
    carga,
    solicitud.valorDeclarado,
    factores,
    minimos
  );
  const seleccion = seleccionarVehiculo(
    pesoFacturableKg,
    bultos,
    volumenTotalDm3,
    carga,
    distancia.km,
    (v) => calcularPrecio(v).precio
  );
  if (!seleccion) {
    return {
      exito: false,
      motivo: "Ninguna unidad de la flota puede tomar esta carga con los requisitos indicados.",
      problemas: [
        {
          codigo: "vehiculo_incompatible",
          severidad: "critica",
          mensaje: "La combinaci\xF3n de peso, volumen y tipo de carga excede la flota disponible.",
          sugerencia: "Divid\xED el env\xEDo en m\xE1s de un viaje o consult\xE1 al \xE1rea comercial."
        }
      ]
    };
  }
  const { vehiculo } = seleccion;
  const { precio, desglose } = calcularPrecio(vehiculo);
  const tiempos = estimarTiempos(fecha, distancia.km, vehiculo, factores);
  const estimacion = Math.round(
    origen.puntaje * 0.32 + destino.puntaje * 0.32 + carga.puntaje * 0.2 + (distancia.estimada ? 45 : 95) * 0.16
  );
  const indicadores = {
    lenguaje: validacion.lenguaje,
    carga: carga.puntaje,
    direcciones: Math.min(origen.puntaje, destino.puntaje),
    fisica: validacion.fisica,
    cotizacion: estimacion
  };
  const puntajeConfianza = Math.min(...Object.values(indicadores));
  const advertencias = [];
  for (const analisis of [origen, destino]) {
    for (const p of analisis.problemas) {
      if (p.severidad === "advertencia") {
        const lado = analisis === origen ? "Origen" : "Destino";
        advertencias.push(`${lado}: ${p.mensaje}`);
      }
    }
  }
  const explicacion = `Asign\xE9 ${vehiculo.nombre} porque ${seleccion.motivo}. Calcul\xE9 ${distancia.km} km (${distancia.detalle}) con ${Math.ceil(pesoFacturableKg)} kg facturables${pesoVolumetricoKg > pesoRealKg ? " \u2014domin\xF3 el peso volum\xE9trico\u2014" : ""} y apliqu\xE9 el ajuste de contexto por ${factores.descripcionFranja}.`;
  const plazo = plazoRetiroMin(distancia.km, tiempos.etaRetiroMin);
  const sla = distancia.km > CONFIG_OPERATIVA.umbralInterurbanoKm ? `Retiro en menos de ${plazo} min desde el pago o bonificamos el ${BONIFICACION_SLA_PCT}% del flete. Con seguimiento satelital de punta a punta.` : `Chofer en el punto de retiro en menos de ${plazo} min desde el pago o bonificamos el ${BONIFICACION_SLA_PCT}% del flete.`;
  const cotizacion = {
    id: generarId("COT"),
    emitidaEn: fecha.toISOString(),
    validezMin: CONFIG_OPERATIVA.validezCotizacionMin,
    moneda: "ARS",
    precio,
    desglose,
    vehiculo: { id: vehiculo.id, nombre: vehiculo.nombre, motivo: seleccion.motivo },
    distanciaKm: distancia.km,
    distanciaEstimada: distancia.estimada,
    pesoRealKg,
    pesoVolumetricoKg: Math.round(pesoVolumetricoKg * 10) / 10,
    pesoFacturableKg: Math.round(pesoFacturableKg * 10) / 10,
    carga,
    origen,
    destino,
    factores,
    tiempos,
    confianza: nivelDesdePuntaje2(puntajeConfianza),
    puntajeConfianza,
    indicadores,
    advertencias,
    explicacion,
    sla
  };
  return { exito: true, cotizacion };
}
function cotizarEnvio(solicitud) {
  return Promise.resolve(cotizarSync(solicitud));
}
export {
  BONIFICACION_SLA_PCT,
  MARGEN_RETIRO_INTERURBANO_MIN,
  MARGEN_RETIRO_URBANO_MIN,
  MAX_DISTANCIA_POR_CALLE_KM,
  calcularFactoresContexto,
  cotizarEnvio,
  cotizarSync,
  distanciaPorCallePlausible,
  estimarTiempos,
  plazoRetiroMin,
  seleccionarVehiculo
};
