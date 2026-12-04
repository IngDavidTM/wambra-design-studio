const asset = (path) => `${import.meta.env.BASE_URL}${path.replace(/^\//, '')}`;

export const STUDIO_INFO = {
  name: 'WAMBRA Design Studio',
  shortName: 'WAMBRA',
  location: 'Quito, Ecuador',
  coordinates: "0°10'50\"S · 78°28'06\"W",
  altitude: '2,850 m s.n.m.',
  taglineEn: 'We create with our wambra soul.',
  taglineEs: 'Diseño de interiores y laboratorio creativo.',
  introduction:
    'Cada proyecto que diseñamos en WAMBRA Design Studio es una exploración única de ideas, espacios y emociones. Aquí encontrarás una selección de nuestros trabajos, donde el diseño se convierte en una herramienta para transformar lo cotidiano en algo especial. Desde lo conceptual hasta los últimos detalles, cada espacio refleja nuestra forma de ver y vivir el diseño.',
  about:
    'Somos dos arquitectos quiteños que decidimos convertir nuestras ideas en un estudio: así nació WAMBRA Design Studio. Nos mueve el diseño con alma, ese que transforma espacios en lugares que se sienten vivos, cercanos y auténticos. Creemos en los detalles, en lo cotidiano y en crear con el corazón.',
  founders: [
    {
      name: 'Josue Villavicencio',
      role: 'Arquitecto',
      focus: 'Espacialidad, volumetría y dirección arquitectónica',
      image: asset('media/team/josue.webp'),
    },
    {
      name: 'Carol Cajas',
      role: 'Arquitecta y Diseñadora de Interiores',
      focus: 'Interiorismo sensorial, materialidad y atmósfera',
      image: asset('media/team/carol.webp'),
    },
  ],
  foundersDuoImage: asset('media/team/founders-duo.webp'),
  logoCutout: asset('media/brand/wambra-logo-cutout.png'),
  contact: {
    email: 'wambradesignstudio@gmail.com',
    phone: '(+593) 95 862 5515',
    whatsappUrl: 'https://wa.me/593958625515',
    instagramHandle: '@wambradesign',
    instagramUrl: 'https://www.instagram.com/wambradesign/',
    behancePortfolioUrl:
      'https://www.behance.net/gallery/226810663/Portfolio-WAMBRA-Design-Studio',
    behanceProfileUrl: 'https://www.behance.net/wambradesign',
    linktreeUrl: 'https://linktr.ee/wambradesign',
  },
};

export const CATEGORIES = [
  {
    id: 'all',
    code: '00',
    label: 'TODOS',
    fullTitle: 'TODO EL ARCHIVO',
    accent: '#ECCA75',
  },
  {
    id: 'hogar',
    code: '01',
    label: 'HOGAR',
    fullTitle: 'DISEÑO HOGAR',
    subtitle: 'Espacios íntimos, calidez material y narrativa doméstica',
    accent: '#ECCA75',
  },
  {
    id: 'comercial',
    code: '02',
    label: 'COMERCIAL',
    fullTitle: 'DISEÑO COMERCIAL',
    subtitle: 'Arquitectura de encuentro, cultura y entornos corporativos',
    accent: '#D0B264',
  },
  {
    id: 'branding',
    code: '03',
    label: 'BRANDING',
    fullTitle: 'DISEÑO BRANDING',
    subtitle: 'Identidades tangibles con carácter arquitectónico',
    accent: '#FABD09',
  },
];

export const PROJECTS = [
  {
    id: 'cocina-contemporanea',
    index: '01',
    title: 'Cocina Contemporánea',
    category: 'hogar',
    categoryLabel: 'DISEÑO HOGAR',
    location: 'Quito, Ecuador',
    typology: 'Interiorismo Residencial',
    materials: ['Madera Nogal', 'Laca Blanco Mate', 'Piedra Travertino', 'Luz Cálida'],
    description:
      'Inspirada en la funcionalidad y la calidez, esta cocina es el corazón del hogar: práctica, luminosa y con detalles que invitan a compartir y relajarse. La madera como protagonista contrasta con las líneas limpias del mobiliario creando un ambiente contemporáneo, pero con alma.',
    cover: asset('media/projects/cocina-contemporanea/02.webp'),
    images: [
      { src: asset('media/projects/cocina-contemporanea/02.webp'), caption: 'Isla monolítica en madera natural y líneas puras' },
      { src: asset('media/projects/cocina-contemporanea/03.webp'), caption: 'Integración lumínica hacia el jardín exterior' },
      { src: asset('media/projects/cocina-contemporanea/04.webp'), caption: 'Continuidad espacial entre cocina y sala social' },
      { src: asset('media/projects/cocina-contemporanea/01.webp'), caption: 'Detalle vertical de luminaria y barra social' },
    ],
  },
  {
    id: 'cocina-moderna-mediterranea',
    index: '02',
    title: 'Cocina Moderna y Mediterránea',
    category: 'hogar',
    categoryLabel: 'DISEÑO HOGAR',
    location: 'Ecuador',
    typology: 'Cocina & Comedor Diario',
    materials: ['Mosaico Valenciano', 'Bronce Cepillado', 'Roble Claro', 'Azulejo Artesanal'],
    description:
      'Diseño de cocina moderna con toques vintage, donde se combinan los tonos claros y el mosaico valenciano para crear un ambiente luminoso y acogedor. El proyecto integra mobiliario blanco, superficies de madera natural y detalles decorativos que aportan carácter, logrando un espacio funcional que mantiene una estética atemporal y armoniosa.',
    cover: asset('media/projects/cocina-moderna-mediterranea/02.webp'),
    images: [
      { src: asset('media/projects/cocina-moderna-mediterranea/02.webp'), caption: 'Muro focal en mosaico valenciano y grifería dorada' },
      { src: asset('media/projects/cocina-moderna-mediterranea/03.webp'), caption: 'Vista general de preparación y luz natural' },
      { src: asset('media/projects/cocina-moderna-mediterranea/04.webp'), caption: 'Detalle de barra desayunadora y textura cerámica' },
      { src: asset('media/projects/cocina-moderna-mediterranea/01.webp'), caption: 'Encuadre de comedor auxiliar en roble' },
    ],
  },
  {
    id: 'habitacion-mar',
    index: '03',
    title: 'Habitación Mar',
    category: 'hogar',
    categoryLabel: 'DISEÑO HOGAR',
    location: 'Quito, Ecuador',
    typology: 'Remodelación Juvenil',
    materials: ['Celosía de Bambú', 'Terciopelo Rosa Arena', 'Fibras Naturales', 'LED Cálido'],
    description:
      'Remodelación de habitación para una adolescente en Quito, inspirada en el concepto de la costa y el mar. Es versátil, expresiva y funcional. Colores, texturas y mobiliario se combinan para vivir y sentir la calidez de la playa en un espacio flexible que acompaña el crecimiento.',
    cover: asset('media/projects/habitacion-mar/04.webp'),
    images: [
      { src: asset('media/projects/habitacion-mar/04.webp'), caption: 'Cabecera en listones cálidos y acentos orgánicos' },
      { src: asset('media/projects/habitacion-mar/05.webp'), caption: 'Tabique giratorio de TV y biblioteca iluminada' },
      { src: asset('media/projects/habitacion-mar/03.webp'), caption: 'Transición entre zona de descanso y estudio' },
      { src: asset('media/projects/habitacion-mar/02.webp'), caption: 'Escritorio luminoso y puerta corrediza de bambú' },
      { src: asset('media/projects/habitacion-mar/01.webp'), caption: 'Rincón de lectura con inspiración costera' },
    ],
  },
  {
    id: 'casa-refugio',
    index: '04',
    title: 'Casa Refugio',
    category: 'hogar',
    categoryLabel: 'DISEÑO HOGAR',
    location: 'Ecuador',
    typology: 'Arquitectura Residencial & Taller',
    materials: ['Escalera Escultórica Nogal', 'Mármol Damero', 'Papel Tapiz Botánico', 'Hierro Forjado'],
    description:
      'Una casa diseñada como escape y espejo de sus habitantes: él, un amante de los libros; ella, una creadora de mundos textiles. El estilo victoriano es el corazón de este hogar, que se adapta combinando la elegancia clásica y el modernismo. Sus rincones funcionales, llenos de carácter, reflejan las pasiones de quienes la habitan.',
    cover: asset('media/projects/casa-refugio/03.webp'),
    images: [
      { src: asset('media/projects/casa-refugio/03.webp'), caption: 'Escalera helicoidal escultórica hacia el mezzanine' },
      { src: asset('media/projects/casa-refugio/02.webp'), caption: 'Biblioteca monumental en doble altura' },
      { src: asset('media/projects/casa-refugio/01.webp'), caption: 'Atelier textil y salón principal con piso damero' },
    ],
  },
  {
    id: 'cafeteria-casa-cultural',
    index: '05',
    title: 'Cafetería y Casa Cultural',
    category: 'comercial',
    categoryLabel: 'DISEÑO COMERCIAL',
    location: 'Buñol, España',
    typology: 'Rehabilitación Patrimonial & Cultura',
    materials: ['Piedra Original Vista', 'Arcos de Madera', 'Jardín Vertical', 'Cubierta Acristalada'],
    description:
      'Café y casa cultural en Buñol-España con inspiración en la arquitectura local. Remodelamos este edificio municipal para convertirla en un punto de encuentro vibrante: una cafetería y espacio cultural donde conviven historia, arte y comunidad. El estilo ecléctico celebra la mezcla de épocas. La piedra y la madera son protagonistas, dando nueva vida a lo existente sin perder su esencia.',
    cover: asset('media/projects/cafeteria-casa-cultural/02.webp'),
    images: [
      { src: asset('media/projects/cafeteria-casa-cultural/02.webp'), caption: 'Arcos estructurales de madera con exhibición integrada' },
      { src: asset('media/projects/cafeteria-casa-cultural/04.webp'), caption: 'Galería cultural sobre muros históricos de piedra' },
      { src: asset('media/projects/cafeteria-casa-cultural/05.webp'), caption: 'Patio de agua, pérgola y jardines verticales' },
      { src: asset('media/projects/cafeteria-casa-cultural/06.webp'), caption: 'Volumetría exterior e invernadero contemporáneo' },
      { src: asset('media/projects/cafeteria-casa-cultural/03.webp'), caption: 'Perspectiva interior hacia patio verde' },
      { src: asset('media/projects/cafeteria-casa-cultural/01.webp'), caption: 'Detalle de encuentro entre arco y piedra' },
    ],
  },
  {
    id: 'oficinas-agrovitech',
    index: '06',
    title: 'Oficinas Agrovitech',
    category: 'comercial',
    categoryLabel: 'DISEÑO COMERCIAL',
    location: 'Ecuador',
    typology: 'Arquitectura Corporativa',
    materials: ['Madera Vertical', 'Verde Salvia', 'Vidrio Esmerilado', 'Aluminio Negro'],
    description:
      'Remodelación y diseño de oficinas para AGROVITECH, empresa dedicada a la elaboración de productos químicos. El proyecto se enfocó en optimizar los espacios de trabajo, mejorar la funcionalidad y crear un ambiente moderno que refleje la identidad y actividad de la empresa.',
    cover: asset('media/projects/oficinas-agrovitech/03.webp'),
    images: [
      { src: asset('media/projects/oficinas-agrovitech/03.webp'), caption: 'Estaciones colaborativas con luz natural y acentos salvia' },
      { src: asset('media/projects/oficinas-agrovitech/04.webp'), caption: 'Área operativa y mobiliario ergonómico integrado' },
      { src: asset('media/projects/oficinas-agrovitech/02.webp'), caption: 'Recepción corporativa con listonería cálida' },
      { src: asset('media/projects/oficinas-agrovitech/01.webp'), caption: 'Identidad volumétrica en acceso principal' },
    ],
  },
  {
    id: 'branding-rv-electro-industrial',
    index: '07',
    title: 'Diseño de Marca RV — Electro Industrial',
    category: 'branding',
    categoryLabel: 'DISEÑO BRANDING',
    location: 'Ecuador',
    typology: 'Identidad Visual & Sistema Gráfico',
    materials: ['Amarillo Energía #FABD09', 'Negro Industrial #000000', 'Naranja Fuerza #E66122'],
    description:
      'Diseñamos la identidad de una marca dedicada a la distribución de productos electroindustriales, con el objetivo de proyectar confianza, solidez e innovación. La propuesta visual parte del color amarillo como símbolo de energía y dinamismo, complementado con tipografías modernas y un sistema gráfico adaptable. El resultado es una marca con personalidad propia, clara y versátil, capaz de conectar con grandes empresas y clientes del sector.',
    cover: asset('media/projects/branding-rv-electro-industrial/04.webp'),
    images: [
      { src: asset('media/projects/branding-rv-electro-industrial/04.webp'), caption: 'Aplicaciones de marca: papelería, packaging y merchandising' },
      { src: asset('media/projects/branding-rv-electro-industrial/03.webp'), caption: 'Construcción geométrica del monograma R + Rayo + V' },
      { src: asset('media/projects/branding-rv-electro-industrial/02.webp'), caption: 'Sistema cromático: Energía, Industrial y Fuerza' },
      { src: asset('media/projects/branding-rv-electro-industrial/01.webp'), caption: 'Señalética luminosa exterior circular' },
    ],
  },
];

export const LAB_DISCIPLINES = [
  {
    id: 'interiorismo',
    number: '01',
    title: 'Diseño Interior & Hogar',
    formation: 'cantilever',
    summary:
      'Transformamos viviendas en refugios sensoriales donde luz, madera, textura y proporción dialogan con quien los habita.',
    deliverables: ['Conceptualización espacial', 'Mobiliario a medida', 'Diseño lumínico', 'Dirección de obra'],
  },
  {
    id: 'comercial',
    number: '02',
    title: 'Arquitectura Comercial & Cultural',
    formation: 'arches',
    summary:
      'Rehabilitamos edificios y diseñamos cafeterías, oficinas y espacios culturales concebidos para generar comunidad y permanencia.',
    deliverables: ['Rehabilitación patrimonial', 'Espacios corporativos', 'Hospitalidad & cafés', 'Recorrido de usuario'],
  },
  {
    id: 'branding',
    number: '03',
    title: 'Branding & Sistemas Gráficos',
    formation: 'prism',
    summary:
      'Extendemos la lógica tridimensional de la arquitectura hacia marcas memorables, señalética física y universos gráficos.',
    deliverables: ['Construcción de logotipo', 'Paleta y tipografía', 'Señalética espacial', 'Packaging y aplicaciones'],
  },
  {
    id: 'visualizacion',
    number: '04',
    title: 'Visualización 3D & Laboratorio',
    formation: 'axonometric',
    summary:
      'Exploramos atmósferas fotorrealistas y maquetas digitales antes de construir, permitiendo habitar cada proyecto desde el concepto.',
    deliverables: ['Renders arquitectónicos', 'Estudios de luz natural', 'Maquetas digitales', 'Dirección de arte'],
  },
];

export const SCROLL_ACTS = [
  { id: 'hero', code: 'I', label: 'PORTADA', range: [0, 0.14] },
  { id: 'intro', code: 'II', label: 'MANIFIESTO', range: [0.14, 0.27] },
  { id: 'nosotros', code: 'III', label: 'NOSOTROS', range: [0.27, 0.41] },
  { id: 'proyectos', code: 'IV', label: 'PROYECTOS', range: [0.41, 0.78] },
  { id: 'laboratorio', code: 'V', label: 'LABORATORIO', range: [0.78, 0.90] },
  { id: 'contacto', code: 'VI', label: 'CONTACTO', range: [0.90, 1.01] },
];
