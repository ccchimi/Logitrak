import type { NombreIcono } from "../components/Icono";

export const HERO_IMAGE =
  'https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&q=80&w=2000';

export const features = [
  { indice: '01', title: 'Precio desglosado', text: 'Consultá cómo influyen la distancia, el peso y los bultos en tu cotización.' },
  { indice: '02', title: 'Seguimiento', text: 'Revisá el estado del pedido y el recorrido durante el viaje.' },
  { indice: '03', title: 'Entrega con PIN', text: 'El chofer valida el código del receptor y registra una foto de la entrega.' },
];

export const solutions = [
  { indice: '01', title: 'Origen', text: 'Indicá la calle, la altura y la localidad de retiro.' },
  { indice: '02', title: 'Destino', text: 'Ingresá la dirección de entrega para calcular la distancia.' },
  { indice: '03', title: 'Contenido', text: 'Describí qué vas a enviar y si necesita cuidados especiales.' },
  { indice: '04', title: 'Cantidad', text: 'Contá los paquetes que viajan juntos.' },
  { indice: '05', title: 'Peso', text: 'Estimá el peso total de la carga en kilos.' },
  { indice: '06', title: 'Dimensiones', text: 'Medí largo, ancho y alto para estimar el espacio necesario.' },
];

export const steps = [
  { num: '01', title: 'Cotización', text: 'Revisá los datos con Boxy y confirmá el pedido.' },
  { num: '02', title: 'Asignación', text: 'Una vez aprobado el pago, se ofrece el viaje a los choferes.' },
  { num: '03', title: 'Retiro', text: 'Cuando un chofer acepta, podés seguir el avance del envío.' },
  { num: '04', title: 'Entrega', text: 'Compartí el PIN con el chofer solo al recibir el pedido.' },
];

export const trackingSteps = [
  { label: 'Pedido confirmado', time: 'Hoy · 08:14', done: true },
  { label: 'Retirado del depósito', time: 'Hoy · 09:02', done: true },
  { label: 'En camino a destino', time: 'Hoy · 11:30', done: true },
  { label: 'En reparto', time: 'Estimado · 14:00', done: false },
  { label: 'Entregado', time: 'Pendiente', done: false },
];

export const testimonials = [
  {
    quote: 'Pasamos de tener entregas impredecibles a un 97% a tiempo. El rastreo en vivo nos sacó la mitad de los llamados de soporte.',
    author: 'Lucía Fernández', role: 'Ops Manager · NovaRetail', initials: 'LF',
  },
  {
    quote: 'Integramos la API con nuestra tienda en una tarde. Hoy despachamos el triple de pedidos con el mismo equipo.',
    author: 'Martín Suárez', role: 'Founder · PymeExpress', initials: 'MS',
  },
  {
    quote: 'La cadena de frío con registro de temperatura nos abrió clientes que antes no podíamos atender. Cero rechazos.',
    author: 'Carolina Ríos', role: 'Supply Chain · GrupoSur', initials: 'CR',
  },
];

export type Plan = {
  name: 'Free' | 'Plus' | 'Pyme' | 'A medida';
  icon: NombreIcono;
  badge?: string;
  price: string;
  unit?: string;
  description: string;
  items: string[];
  cta: string;
};

export const plans: Plan[] = [
  {
    name: 'Free',
    icon: 'box',
    price: 'Gratis',
    unit: '$0 por mes',
    description: 'Empezá a enviar sin compromisos. Ideal para particulares y emprendedores que están dando sus primeros pasos.',
    items: [
      'Hasta 5 cotizaciones por día.',
      'Acceso a envíos estándar.',
      'Seguimiento de envíos en tiempo real.',
      'Historial de pedidos.',
      'Acceso al asistente virtual Boxy.',
    ],
    cta: 'Empezar gratis',
  },
  {
    name: 'Plus',
    icon: 'flash',
    badge: 'Recomendado',
    price: '$8.999',
    unit: 'por mes',
    description: 'Ahorrá en cada envío y ampliá tus posibilidades. Pensado para quienes realizan envíos frecuentes y buscan optimizar sus costos.',
    items: [
      'Todo lo incluido en Free.',
      'Hasta 15 cotizaciones por día.',
      'Descuentos exclusivos en envíos.',
      'Acceso a promociones especiales.',
    ],
    cta: 'Elegir Plus',
  },
  {
    name: 'Pyme',
    icon: 'truck',
    badge: 'Para empresas',
    price: '$39.999',
    unit: 'por mes',
    description: 'Impulsá el crecimiento de tu negocio con mayor capacidad operativa, atención personalizada y soluciones para productos que requieren cuidados especiales.',
    items: [
      'Todo lo incluido en Plus.',
      'Hasta 110 cotizaciones por día.',
      'Soporte humano en tiempo real.',
      'Acceso a envíos con cadena de frío.',
      'Atención prioritaria ante incidencias.',
    ],
    cta: 'Elegir Pyme',
  },
  {
    name: 'A medida',
    icon: 'chart',
    badge: 'Para grandes volúmenes',
    price: 'A medida',
    description: 'Tu negocio crece y nuestra logística se adapta. Diseñemos juntos una solución personalizada para acompañar el volumen y las necesidades de tu operación.',
    items: [
      'Todo lo incluido en Pyme.',
      'Cotizaciones diarias según tus necesidades.',
      'Tarifas personalizadas por volumen de envíos.',
      'Ejecutivo de cuenta dedicado.',
      'Integración con tiendas online.',
      'Soluciones logísticas personalizadas.',
    ],
    cta: 'Contactar con ventas',
  },
];

export const faqs = [
  { q: '¿Dónde funciona Logitrak?', a: 'Estamos preparando el piloto. Todavía no hay zonas de operación comercial confirmadas.' },
  { q: '¿Puedo corregir la cotización?', a: 'Tocá la respuesta que querés modificar en el chat de Boxy y enviá el dato corregido.' },
  { q: '¿Cómo sigo mi envío?', a: 'Ingresá a tu cuenta y abrí el pedido para consultar su estado.' },
  { q: '¿Qué pasa si nadie acepta el viaje?', a: 'Al vencer la oferta, el sistema cancela el pedido e intenta devolver el pago. Si la devolución sigue pendiente, contactá a soporte con el código del envío.' },
];
