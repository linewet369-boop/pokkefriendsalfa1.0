// Identidad visual fiel a las láminas de Rostremkran + poderes sacados del mazo oficial
window.ROSTER = [
  {
    id: 'poke',
    name: 'POKE',
    role: 'Capitán · Hada',
    color: '#ff2a85',
    speed: 375,
    reach: 56,
    shotSpeed: 1.06,
    guardDmg: 26,
    powerName: 'POKKEMIRADA',
    powerDesc: 'Pelota curva hipnótica que dobla al final y aturde a Tongas si no llega limpio.',
    statsText: '⚡ VEL ★★★★ · 💥 POT ★★★★ · 🌀 CURVA ★★★★★',
    // Claves visuales del PDF: rapado, rojo/oscuro, placas blancas, hombrera amarilla izquierda
    visual: { skin: '#f1b894', hair: null, suit: '#d62828', dark: '#18223d', accent: '#ffffff', leftPad: '#ffca28' },
    introLine: '¡Basta de chamuyo, Tongas! Entregá el primer fragmento del Corazón y juguemos en la cancha.'
  },
  {
    id: 'cesar',
    name: 'CÉSAR',
    role: '1ra Guitarra · Lucha',
    color: '#00c2cb',
    speed: 350,
    reach: 54,
    shotSpeed: 1.24,
    guardDmg: 44,
    powerName: 'SOLO DESGARRADOR',
    powerDesc: 'Misil recto hipersónico: 2x daño a la Guardia de Tongas. ¡Lo parte al medio!',
    statsText: '⚡ VEL ★★★ · 💥 POT ★★★★★ · 🛡️ ROMPE-GUARDIA ★★★★★',
    // Claves visuales del PDF: pelo castaño corto, barba incipiente, azul profundo/turquesa, luces cian
    visual: { skin: '#f0b896', hair: '#4a2e1d', suit: '#0e4d7a', dark: '#12203d', accent: '#00f3ff', stubble: true },
    introLine: 'Te voy a acomodar las ideas de un raquetazo, Tongas. Prepará el cristal de atrás.'
  },
  {
    id: 'fran',
    name: 'FRAN',
    role: 'Teclados · Psíquico',
    color: '#9b5de5',
    speed: 392,
    reach: 55,
    shotSpeed: 1.0,
    guardDmg: 24,
    powerName: 'VIAJE CHAMÁNICO',
    powerDesc: 'Teletransporta la pelota cruzando la red y ralentiza el tiempo un segundo a tu favor.',
    statsText: '⚡ VEL ★★★★★ · 💥 POT ★★★ · 🔮 TRAMPA ★★★★★',
    // Claves visuales del PDF: piel cian, pelo azul oscuro, vincha blanca + gema roja, traje blanco/oscuro
    visual: { skin: '#00e5ff', hair: '#1d2252', suit: '#eef2f7', dark: '#1c182c', accent: '#2563eb', headband: '#ffffff', gem: '#ef233c' },
    introLine: 'Ya vi tus próximos tres saques en el plano astral. No tenés chance, Tongas.'
  },
  {
    id: 'randy',
    name: 'RANDY',
    role: '2da Guitarra · Planta',
    color: '#2ed573',
    speed: 382,
    reach: 55,
    shotSpeed: 1.12,
    guardDmg: 30,
    powerName: 'CRUZADA DE CABLES',
    powerDesc: 'Tiro eléctrico en ángulo extremo: al chocar el cristal acelera +25% con chispas.',
    statsText: '⚡ VEL ★★★★ · 💥 POT ★★★★ · 🧱 PAREDES ★★★★★',
    // Claves visuales del PDF: gorra hacia atrás gris oscuro, bigote, traje verde oliva y gris con naranja
    visual: { skin: '#eeba97', hair: '#2e2018', suit: '#4f6d4e', dark: '#273032', accent: '#ff7f2a', cap: '#3b424c', mustache: true },
    introLine: '¿Pensás que el vidrio te salva? A este ángulo no llega ni el mejor bot.'
  },
  {
    id: 'brock',
    name: 'BROOCK',
    role: 'Batería · Agua',
    color: '#ffa94d',
    speed: 342,
    reach: 74,
    shotSpeed: 1.08,
    guardDmg: 34,
    powerName: 'SUPER MAGIC DRUM',
    powerDesc: 'Alcance gigante + onda acuática que borra las trampas de Tongas y lo empuja al fondo.',
    statsText: '⚡ VEL ★★★ · 🛡️ ALCANCE ★★★★★ · 🌊 LIMPIA PISTA ★★★★★',
    // Claves visuales del PDF: pelo castaño ondulado, barba poblada, aro, traje beige/marrón/oliva
    visual: { skin: '#eeb892', hair: '#5a3622', suit: '#d8cfb8', dark: '#5b6645', accent: '#e67e22', beard: true, earring: true },
    introLine: '¡Traje el ritmo y la pared de agua! De acá no pasás una sola bocha, Tongas.'
  }
];

window.TONGAS_DATA = {
  id: 'tongas',
  name: 'TONGAS',
  title: 'EL FUNDADOR · SIEMPRE MOTORIZADO',
  color: '#f43f5e',
  visual: { skin: '#e2a57c', hair: '#291a12', suit: '#151b2b', dark: '#0b0f19', accent: '#f8fafc' },
  introLines: [
    '¿Bajan de la Rostremkran con esos trajes espaciales solo para perder un partido de pádel?',
    'Acá en Miami Despedida mando yo. Si quieren el fragmento, van a tener que sacármelo de la raqueta.'
  ],
  tauntBossScore: [
    '¡JA! Nunca a pata, papá. ¡Mirala pasar!',
    '¿Eso fue un intento de devolución? Qué tibio...',
    '¡Solo Spinetiano en tu cara! Probá otra vez.'
  ],
  tauntPlayerScore: [
    'Mmm... linda pared. No te acostumbres.',
    '¡Agh! Te salió de pura suerte.',
    'Bien, bien... ahora voy a dejar de jugar con una mano.'
  ],
  phase2Line: '¡SE TERMINÓ EL CALENTAMIENTO! ¡MODO SIEMPRE MOTORIZADO!',
  winQuote: '“¡A casa! Volvé cuando sepas leer el rebote del vidrio. ¿Otra o te dio miedo?”',
  loseQuote: '“Ok, ok... me rompiste el cristal. Tomá el fragmento, pero quiero revancha YA.”'
};