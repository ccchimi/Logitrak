import { analizarCarga, cargaNoPermitida } from '../cargas';
import { extraerSolicitud } from '../extraccionDatos';
import { interpretarRespuesta } from '../conversacion';
import { cotizarSync } from '../tarifas';

const base = { origen: 'Cabildo 2000, Belgrano', destino: 'Rivadavia 5000, Caballito', pesoKg: 4, bultos: 1 };
const condiciones: Record<string, string> = {
    personas: 'una persona|un peruano|una peruana|un argentino|un brasileño|un francés|una francesa|un español|una señora|mi hermano|dos pasajeros|un médico|mi amigo|un grupo de personas|necesito que me lleven|me llevás al aeropuerto|quiero viajar hasta Palermo|necesito trasladar a mi familia|quiero llevar a mi hijo al colegio|mi papá|una mujer|un policía|mi pareja|un chico|un adulto|un bebé|dos nenas|un profesor|mi novia|un conductor|caja con mi hermano|una persona y ropa de bebé|una computadora, un pasajero|una persona con una silla para niños|mi hermano y documentos de mi padre|un niño y un muñeco de bebé|una persona y una camiseta argentina',
    animales: 'una ballena|un delfín|un tiburón|un pez|un perro|un cachorro|un gato|un gatito|una vaca|un caballo|un elefante|un león|un tigre|un cocodrilo|una serpiente|un loro|una tortuga|una araña|un animal|dos animales vivos|un acuario con peces vivos|una jaula con un loro|una pecera con peces|mi caniche|una orca|una víbora|un hurón|una iguana|tres pájaros|un mono|un hámster|un yacaré|una mascota|un conejo|mi perrito|una abeja|una rana|un carpincho|dos delfines|dos gatos|un perro y comida para perro|un arma de juguete y un perro|una ballena de peluche y una ballena|un perro con comida para perro|un gato, su cama y su comida|un juguete + un gato|una figura de león y una tortuga|remera con dibujo de perro y un gato|una cama para perro con un perro|una caja de ropa con un pez',
    armas: 'un arma|dos armas|una pistola|un revólver|un fusil|munición|municiones|balas|explosivos|fuegos artificiales|pirotecnia|una pistola de juguete y un rifle|ropa con una escopeta|pólvora',
    drogas: 'drogas|cocaína|marihuana|estupefacientes|una bolsa de ropa y faso|un porro',
    peligro: 'solventes inflamables|material tóxico|una garrafa|combustible|sustancias corrosivas|productos peligrosos|nafta|ácido|un libro con veneno',
    dinero: 'efectivo|joyas|títulos|dólares|alhajas|billetes|una billetera de cuero con dinero en efectivo',
    ilegal: 'mercadería robada|contrabando|material ilegal|sustancias prohibidas',
};
for (const [motivo, lista] of Object.entries(condiciones)) {
    test.each(lista.split('|'))('bloquea %s por ' + motivo, descripcionCarga => {
        expect(cargaNoPermitida(descripcionCarga)?.motivo).toBe(motivo);
        expect(analizarCarga(descripcionCarga).estado).toBe('prohibido');
        expect(cotizarSync({ ...base, descripcionCarga })).toMatchObject({ exito: false, problemas: [{ codigo: 'carga_no_permitida' }] });
    });
}

const aceptadas = [
    'una caja de ropa para mi hermano|una camiseta argentina|una bandera brasileña|ropa de bebé|remeras|camperas|un par de zapas|valijas|calzado|una mochila|bolsos|un uniforme de médico|una remera con un dibujo de un león',
    'documentos de mi padre|un libro de un escritor argentino|una foto de mi familia|un muñeco de bebé|una silla para niños|una figura de un jugador de fútbol|carpetas|contratos|documentación|libros|un cuaderno|un sobre con documentos',
    'una compu|dos celus|una tele|un celu con su cargador|una notebook y un monitor|una notebook, un teclado y un mouse|cámaras|impresoras|periféricos|una computadora y dos monitores|una consola|un televisor|componentes electrónicos|PC gamer',
    'heladera portátil|una heladerita|un lavarropa|un freezer|un secarropas|microondas|una cocina|aires acondicionados|ventiladores|cafeteras|aspiradora|una mesa con cuatro sillas|un escritorio|un sillón|sillas|una cama|un colchón|un ropero|placares|sofás|estanterías|bibliotecas',
    'café peruano|alimentos secos|productos envasados|bebidas|panadería|una vianda refrigerada|productos congelados|un pescado congelado|carne congelada|comida a temperatura ambiente|comida para perro|alimentos balanceados',
    'herramientas|maderas|cerámicos|sanitarios|repuestos de maquinaria|equipamiento industrial|una bolsa de cemento|vidrios|espejos|vajilla|porcelana|una lámpara con vidrio|obras de arte|instrumentos musicales|decoración',
    'una bicicleta marca Jaguar|monopatines|cubiertas|repuestos de auto|equipamiento deportivo|un auto de juguete|una cama para perro|correas|una jaula vacía|una pecera vacía|una transportadora vacía|juguetes para gatos|una cucha para mi gato',
    'una ballena de peluche|una figura de ballena|una pistola de agua de juguete|un arma de juguete|un peluche|coleccionables|cosmética|higiene personal|productos de limpieza|artículos de oficina|jardinería|una caja vacía|una caja para juguetes|una caja con juguetes|una caja de juguetes|no quiero enviar un perro, quiero enviar su cama|una computadora y una silla|una heladera y un lavarropas|tres cajas de ropa y una bicicleta|dos cajas de libros y una de herramientas',
].flatMap(l => l.split('|'));

test.each(aceptadas)('reconoce %s sin bloquear por el contexto', texto => {
    expect(analizarCarga(texto).apta).toBe(true);
    expect(interpretarRespuesta('descripcion', texto).resultado).toBe('aceptado');
});

test.each(['una cosa', 'una caja', 'un regalo', 'un regalo para mi novia', 'caja de mi hermano', 'caja para mi hermano',
    'caja con productos desconocidos', 'una jaula', 'una pecera', 'no sé', 'qwerty', 'sandalfonio', 'una remera y un cosotron',
    'una lámpara', 'comida', 'una caja de merca comercial', 'medicamentos', 'una vacuna', 'productos químicos', 'una muestra biológica',
    'un automóvil', 'pintura', 'un aerosol', 'una batería', 'carne con ropa', 'helado y un teclado', 'un pescado a temperatura ambiente',
    'un televisor con algo', 'frágil', '', 'x'.repeat(301)])('no cotiza sin resolver %s', descripcionCarga => {
    expect(analizarCarga(descripcionCarga).apta).toBe(false);
    expect(cotizarSync({ ...base, descripcionCarga }).exito).toBe(false);
});

test.each([
    ['eladera', 'heladera'], ['telivisor', 'televisor'], ['lavarrropas', 'lavarropas'], ['computadra', 'computadora'],
    ['valena', 'ballena'], ['perrro', 'perro'], ['bicileta', 'bicicleta'], ['microndas', 'microondas'], ['notbeook', 'notebook'],
])('sugiere %s sin autorizarlo', (entrada, sugerencia) => {
    expect(interpretarRespuesta('descripcion', entrada)).toMatchObject({ resultado: 'confirmar', valorNormalizado: sugerencia });
    expect(cotizarSync({ ...base, descripcionCarga: entrada }).exito).toBe(false);
});

test.each([
    ['heladera', 2, 0, 'peso_incoherente'], ['un sobre con documentos', 300, 0, 'peso_incoherente'],
    ['un colchón de dos plazas', 0.1, 0, 'peso_incoherente'], ['una notebook', 500, 0, 'peso_incoherente'],
    ['un sofá', 20, 10, 'dimensiones_incoherentes'], ['televisor de 65 pulgadas', 12, 20, 'dimensiones_incoherentes'],
    ['una bicicleta', 8, 5, 'dimensiones_incoherentes'], ['ropa', 3, 601, 'dimension_fuera_de_rango'],
    ['ropa', 3, 400, 'vehiculo_incompatible'], ['tres cajas de ropa', 4, 0, 'bultos_invalido'],
    ['ropa de 2 kg', 4, 0, 'peso_incoherente'], ['una caja de ropa de 5 kg cada una', 8, 0, 'peso_incoherente'],
] as const)('revisa %s, %s kg y %s cm', (descripcionCarga, pesoKg, lado, codigo) => {
    const dimensiones = lado ? { largo: lado, ancho: lado, alto: lado } : undefined;
    expect(cotizarSync({ ...base, descripcionCarga, pesoKg, dimensiones })).toMatchObject({ exito: false, problemas: [{ codigo }] });
});

test('distingue objetos y bultos', () => {
    expect(analizarCarga('una mesa con cuatro sillas').objetos.map(o => o.cantidad)).toEqual([1, 4]);
    expect(analizarCarga('una caja con veinte libros').objetos[0].cantidad).toBe(20);
    expect(extraerSolicitud('una caja con veinte libros').bultos).toBe(1);
    expect(extraerSolicitud('tres libros').bultos).toBeUndefined();
});

test.each(['un zorbax de vidrio', 'un cosotron con ropa', 'una cosa de madera', 'cosas de mi hermano', 'tres cajas de un producto desconocido'])('la referencia no basta para identificar %s', descripcionCarga => {
    expect(cotizarSync({ ...base, descripcionCarga }).exito).toBe(false);
});

test('admite medidas atípicas explicadas por una miniatura o por un modelo portátil', () => {
    for (const descripcionCarga of ['heladera portátil', 'miniatura de heladera', 'un automóvil de juguete']) {
        expect(cotizarSync({ ...base, descripcionCarga, pesoKg: 2 }).exito).toBe(true);
    }
});

test('el peso por caja no habilita una descripción incompleta', () => {
    expect(extraerSolicitud('dos cajas de libros y una de herramientas').bultos).toBe(3);
    expect(cotizarSync({ ...base, descripcionCarga: 'dos cajas de 5 kg cada una', pesoKg: 10, bultos: 2 }).exito).toBe(false);
});
