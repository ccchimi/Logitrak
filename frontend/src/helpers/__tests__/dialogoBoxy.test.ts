import { camposParaEditar, corregirBultos, opcionesProblema, proponer, resolverAclaracion, resumen, revisarDatos, siguiente } from '../dialogoBoxy';
import { CHAT_STEPS, INITIAL_DATA } from '../pasosSolicitudEnvio';

jest.mock('../../services/cotizacionesService', () => ({ guardarCotizacion: jest.fn() }));

const datos = {
    ...INITIAL_DATA, origen: 'Cabildo 2000, Belgrano', destino: 'Rivadavia 5000, Caballito',
    descripcion: 'una computadora y dos monitores', peso: '8', bultos: '1',
};

test('las zonas sirven para orientar y los datos confirmados se conservan', () => {
    const frase = 'quiero mandar tres cajas de ropa de 5 kg cada una desde Palermo hasta Caballito';
    expect(proponer(frase, 'origen', INITIAL_DATA)).toMatchObject({
        datos: { bultos: '3', peso: '15', descripcion: 'tres cajas de ropa' },
        zonas: { origen: 'Palermo', destino: 'Caballito' }, unitario: 5,
    });
    const previo = { ...datos, descripcion: '' };
    expect(proponer(frase, 'descripcion', previo)?.datos).toEqual({ descripcion: 'tres cajas de ropa' });
    expect(proponer(frase, 'peso', datos)).toBeNull();
});

test('la extracción evita proponer datos imposibles o descripciones prohibidas', () => {
    for (const frase of ['2 cajas de armas', '201 cajas de ropa', 'ropa de 15 toneladas', 'un sobre', 'una caja con un pez']) {
        expect(proponer(frase, 'origen', INITIAL_DATA)).toBeNull();
    }
    expect(proponer('dos cajas de ropa de 4 kg', 'descripcion', INITIAL_DATA)).toMatchObject({ ambiguo: true });
});

test('completa direcciones solo cuando la calle, la altura y la localidad son válidas', () => {
    const resultado = proponer('Ropa desde Cabildo 2000, Belgrano hasta Rivadavia 5000, Caballito', 'origen', INITIAL_DATA);
    expect(resultado?.datos).toMatchObject({ origen: 'Cabildo 2000, Belgrano, CABA', destino: 'Rivadavia 5000, Caballito, CABA' });
});

test('las aclaraciones se aplican a la carga pendiente', () => {
    expect(resolverAclaracion('una caja', 'libros')).toBe('una caja con libros');
    expect(resolverAclaracion('una caja', 'vacía')).toBe('una caja vacía');
    expect(resolverAclaracion('una lámpara', 'sí')).toBe('una lámpara con vidrio');
    expect(resolverAclaracion('una lámpara', 'no')).toBe('una lámpara sin vidrio');
    expect(resolverAclaracion('comida', 'Refrigerado')).toBe('comida Refrigerado');
    expect(resolverAclaracion('cosas', 'zapatos')).toBe('zapatos');
    expect(resolverAclaracion('', 'documentos')).toBe('documentos');
});

test('el resumen y los pasos reflejan también los datos omitidos', () => {
    expect(siguiente(datos, [])).toBe(5);
    expect(siguiente(datos, ['largo', 'ancho', 'alto'])).toBe(CHAT_STEPS.length);
    expect(resumen(datos)).toContain('Electrónica');
    expect(resumen(datos)).toContain('Sin las tres medidas');
    expect(resumen(INITIAL_DATA)).toContain('pendiente');
    expect(resumen({ ...datos, largo: '20', ancho: '30', alto: '50' })).toContain('20 × 30 × 50 cm');
});

test('revisa tanto antes de completar los datos como al confirmar', () => {
    expect(revisarDatos(INITIAL_DATA, false)).toBeUndefined();
    expect(revisarDatos(datos, true)).toBeUndefined();
    expect(revisarDatos({ ...datos, descripcion: 'un perro' }, true)?.codigo).toBe('carga_no_permitida');
    expect(revisarDatos({ ...datos, descripcion: 'una heladera' }, false)?.codigo).toBe('peso_incoherente');
    expect(revisarDatos({ ...datos, descripcion: 'dos cajas de ropa', bultos: '' }, false)).toBeUndefined();
});

test('propone acciones específicas y conserva los objetos separados de los bultos', () => {
    expect(camposParaEditar('cambiar direccion')).toHaveLength(2);
    expect(camposParaEditar('cambiar medidas')).toContain('Cambiar ancho');
    expect(camposParaEditar('editar')).toContain('Cambiar peso');
    expect(corregirBultos('tres cajas de ropa', '1')).toBe('1 caja de ropa');
    expect(corregirBultos('tres libros', '1')).toBe('tres libros');
    expect(opcionesProblema('peso_incoherente', 'una heladera')).toContain('Es una heladera portátil');
    expect(opcionesProblema('dimensiones_incoherentes', 'un sofá')).toContain('Cambiar medidas');
    expect(opcionesProblema('vehiculo_incompatible', 'muebles')).toContain('Hablar con soporte');
});
