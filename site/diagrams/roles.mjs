// The four ways of working: who sits where, and what the master carries.
import { arrow, box, group, line, ring, words } from './parts.mjs';

const YOU = ['You', 'Tu'];
const start = 'start';
const child = (repo) => [`Child · ${repo}`, `Figlia · ${repo}`];
const writesIn = (repo) => [`writes only in ${repo}/`, `scrive solo in ${repo}/`];
const strong = { strong: true };

const ALIGNED = ['keeps both sides aligned', 'tiene allineati i due lati'];
const MASTER = ['Master session', 'Sessione master'];

const doubleHat = {
  title: ['One person, two hats', 'Una persona, due ruoli'],
  description: [
    'One person has two hats: as analyst they work hands-on in the specs child, as UI/UX designer they review the prototype through the master, which carries each decision from specs to the prototype child and brings its questions back.',
    'Una persona ha due ruoli: come analista lavora direttamente nella figlia specs, come UI/UX designer revisiona il prototipo tramite il master, che porta ogni decisione da specs alla figlia prototype e ne riporta le domande.',
  ],
  across: {
    size: [680, 340],
    parts: [
      ring(60, 52), words(60, 30, YOU, strong),
      arrow([[71, 52], [280, 52]], [176, 42, ['as designer: reviews', 'come designer: revisiona']]),
      arrow([[60, 63], [60, 220]], [72, 150, ['as analyst: hands-on', 'come analista: di persona'], start]),
      arrow([[240, 256], [330, 256], [330, 80]], [340, 184, ['1 · needs the new field', '1 · serve il nuovo campo'], start]),
      arrow([[440, 80], [440, 130], [530, 130], [530, 220]], [540, 184, '2 · follow-up', start], { hot: true }),
      arrow([[640, 220], [640, 52], [480, 52]], [560, 42, ['3 · asks back', '3 · chiede a sua volta']], { dashed: true }),
      box([280, 24, 200, 56], MASTER, [ALIGNED], { main: true }),
      box([20, 220, 220, 76], child('specs'), [['the analysis', 'l’analisi'], writesIn('specs')]),
      box([440, 220, 220, 76], child('prototype'), [['the UI prototype', 'il prototipo della UI'], writesIn('prototype')]),
      words(340, 328, ['You work in one session; the master carries the other, and asks you when it needs a decision.', 'Si lavora in una sessione; il master porta avanti l’altra e chiede quando serve una decisione.']),
    ],
  },
  down: {
    size: [340, 420],
    parts: [
      ring(40, 40), words(40, 18, YOU, strong),
      arrow([[51, 40], [205, 40], [205, 84]], [64, 32, ['as designer: reviews', 'come designer: revisiona'], start]),
      arrow([[40, 51], [40, 236]], [50, 174, ['as analyst:', 'da analista:'], start]), words(50, 190, ['hands-on', 'di persona'], { anchor: start }),
      arrow([[140, 236], [140, 140]], [148, 192, '1', start]),
      arrow([[220, 140], [220, 236]], [228, 192, '2', start], { hot: true }),
      arrow([[300, 236], [300, 140]], [308, 192, '3', start], { dashed: true }),
      box([96, 84, 234, 56], MASTER, [ALIGNED], { main: true }),
      box([10, 236, 152, 80], child('specs'), [['the analysis', 'l’analisi'], writesIn('specs')]),
      box([178, 236, 152, 80], child('prototype'), [['the UI prototype', 'il prototipo della UI'], ['its own folder only', 'solo la sua cartella']]),
      words(10, 346, ['1 · the prototype needs the new field', '1 · al prototipo serve il nuovo campo'], { anchor: start }),
      words(10, 366, ['2 · a follow-up to the prototype child', '2 · un follow-up alla figlia prototype'], { anchor: start }),
      words(10, 386, ['3 · a question, or a request of its own', '3 · una domanda, o una sua richiesta'], { anchor: start }),
    ],
  },
};

const HATS = [
  ['product', ['you as developer', 'nel ruolo di sviluppatore']],
  ['design', ['you as analyst', 'nel ruolo di analista']],
  ['prototype', ['you as UI/UX designer', 'nel ruolo di UI/UX designer']],
];
const RECORD = ['Children record', 'Registro delle figlie'];
const OUTSIDE = ['kept outside the hub', 'tenuto fuori dall’hub'];
const ROUTES = ['routes the requests', 'smista le richieste'];
const BOTH_WAYS = ['messages both ways', 'messaggi nei due sensi'];

const threeHats = {
  title: ['One person, three hats', 'Una persona, tre ruoli'],
  description: [
    'One person moves between three child sessions: product as developer, design as analyst, prototype as UI/UX designer. Each child exchanges messages with the master, which routes the requests and keeps the children record outside the hub.',
    'Una persona passa fra tre sessioni figlie: product come sviluppatore, design come analista, prototype come UI/UX designer. Ogni figlia scambia messaggi con il master, che smista le richieste e tiene il registro delle figlie fuori dall’hub.',
  ],
  across: {
    size: [680, 344],
    parts: [
      ring(40, 160), words(40, 138, YOU, strong),
      ...HATS.map((_, i) => (i === 1 ? arrow([[51, 160], [140, 160]]) : arrow([[51, 160], [100, 160], [100, 56 + 104 * i], [140, 56 + 104 * i]]))),
      arrow([[380, 56], [425, 56], [425, 144], [470, 144]], undefined, { both: true }), arrow([[380, 160], [470, 160]], undefined, { both: true }),
      arrow([[380, 264], [425, 264], [425, 176], [470, 176]], undefined, { both: true }), words(436, 116, BOTH_WAYS, { anchor: start }),
      arrow([[570, 188], [570, 250]], [580, 224, ['updates it', 'lo aggiorna'], start]),
      ...HATS.map(([repo, as], i) => box([140, 20 + 104 * i, 240, 72], child(repo), [as, writesIn(repo)])),
      box([470, 132, 200, 56], MASTER, [ROUTES], { main: true }),
      box([470, 250, 200, 52], RECORD, [OUTSIDE], { quiet: true }),
      words(340, 334, ['Each hop lands in a session that already has that repository’s rules loaded.', 'Ogni passaggio porta in una sessione che ha già caricato le regole di quel repository.']),
    ],
  },
  down: {
    size: [340, 496],
    parts: [
      ring(30, 22), words(50, 27, YOU, { strong: true, anchor: start }),
      ...HATS.map((_, i) => arrow([[30, 33], [30, 92 + 90 * i], [60, 92 + 90 * i]])),
      arrow([[316, 182], [290, 182]]), arrow([[316, 272], [290, 272]]),
      arrow([[290, 92], [316, 92], [316, 366], [290, 366]], undefined, { both: true }), words(304, 326, BOTH_WAYS, { anchor: 'end' }),
      arrow([[175, 394], [175, 434]], [185, 418, ['updates it', 'lo aggiorna'], start]),
      ...HATS.map(([repo, as], i) => box([60, 56 + 90 * i, 230, 72], child(repo), [as, writesIn(repo)])),
      box([60, 338, 230, 56], MASTER, [ROUTES], { main: true }),
      box([60, 434, 230, 52], RECORD, [OUTSIDE], { quiet: true }),
    ],
  },
};

const RELAYS = ['relays between the pairs', 'fa da tramite fra le coppie'];
const MASTER_AGENT = ['Master agent', 'Agente master'];
const TALK = ['they talk', 'parlano'];
const agent = (name, repo) => [[`Agent ${name}`, `Agente ${name}`], [[`child in ${repo}`, `figlia in ${repo}`]]];
const NEVER = ['never', 'mai'];
const DECISIONS = ['decisions, requests', 'decisioni, richieste'];
const HOST = ['Both attach over SSH to the same tmux or Herdr session.', 'Entrambi si collegano via SSH alla stessa sessione tmux o Herdr.'];

const pair = {
  title: ['Two pairs on one shared host', 'Due coppie su un host condiviso'],
  description: [
    'Builder A, a backend developer, talks directly to Agent A, a child session in api. Builder B, a frontend developer, talks directly to Agent B, a child session in web. The master agent carries decisions and out-of-scope requests between the two agents, which never write to each other.',
    'Builder A, sviluppatore backend, parla direttamente con l’Agente A, una sessione figlia in api. Builder B, sviluppatore frontend, parla direttamente con l’Agente B, una sessione figlia in web. L’agente master porta decisioni e richieste fuori scope fra i due agenti, che non si scrivono mai.',
  ],
  across: {
    size: [680, 316],
    parts: [
      group([10, 124, 302, 144]), group([368, 124, 302, 144]),
      words(24, 254, ['backend · writes only in api/', 'backend · scrive solo in api/'], { tag: true, anchor: start }), words(656, 254, ['frontend · writes only in web/', 'frontend · scrive solo in web/'], { tag: true, anchor: 'end' }),
      arrow([[280, 66], [280, 96], [225, 96], [225, 150]], [214, 88, DECISIONS, 'end'], { both: true }), arrow([[400, 66], [400, 96], [455, 96], [455, 150]], [466, 88, '[master]', start], { both: true }),
      ring(60, 178), words(60, 212, 'Builder A', strong), arrow([[71, 178], [150, 178]], [110, 168, TALK], { both: true }),
      ring(620, 178), words(620, 212, 'Builder B', strong), arrow([[609, 178], [530, 178]], [570, 168, TALK], { both: true }),
      line([[300, 178], [380, 178]], { dotted: true }), words(340, 168, NEVER, { tag: true }),
      box([230, 10, 220, 56], MASTER_AGENT, [RELAYS], { main: true }),
      box([150, 150, 150, 56], ...agent('A', 'api')), box([380, 150, 150, 56], ...agent('B', 'web')),
      words(340, 304, HOST),
    ],
  },
  down: {
    size: [340, 392],
    parts: [
      group([4, 124, 142, 216]), group([194, 124, 142, 216]),
      arrow([[90, 66], [90, 144]], [80, 98, ['decisions', 'decisioni'], 'end'], { both: true }), arrow([[250, 66], [250, 144]], [260, 98, '[master]', start], { both: true }),
      arrow([[75, 200], [75, 262]], [85, 236, TALK, start], { both: true }), arrow([[265, 200], [265, 262]], [275, 236, TALK, start], { both: true }),
      ring(75, 273), ring(265, 273), words(75, 306, 'Builder A', strong), words(265, 306, 'Builder B', strong),
      words(75, 326, 'backend · api/', { tag: true }), words(265, 326, 'frontend · web/', { tag: true }),
      line([[136, 172], [204, 172]], { dotted: true }), words(170, 162, NEVER, { tag: true }),
      box([60, 10, 220, 56], MASTER_AGENT, [RELAYS], { main: true }),
      box([14, 144, 122, 56], ...agent('A', 'api')), box([204, 144, 122, 56], ...agent('B', 'web')),
      words(170, 364, ['Both attach over SSH to the same', 'Entrambi si collegano via SSH alla']), words(170, 382, ['tmux or Herdr session.', 'stessa sessione tmux o Herdr.']),
    ],
  },
};

const TEAM = [
  ['design', [['analyst, architect, designer', 'analista, architetto, designer'], ['requirements, architecture, UI', 'requisiti, architettura, UI']]],
  ['prototype', [['fed through the master', 'alimentata tramite il master'], ['the UI, without mock-ups', 'la UI, senza mockup']]],
  ['product', [['fullstack developer', 'fullstack developer'], ['builds the product', 'costruisce il prodotto']]],
];
const PRINCIPLES = ['+ Principles & Patterns', '+ Principles & Patterns'];
const BOTH_FOLLOW = ['both follow the Design System', 'entrambi seguono il Design System'];
const COORDINATES = ['coordinates the children', 'coordina le figlie'];

const team = {
  title: ['A team in one hub', 'Un team in un solo hub'],
  description: [
    'The product manager drives the master session, which coordinates three child sessions. Analyst, architect and UI/UX designer work in design, which holds the requirements, the architecture and the Design System. The prototype, fed through the master, replaces hand-made mock-ups. The fullstack developer builds the product and reads the prototype and the documentation. Prototype and product both follow the Design System.',
    'Il product manager guida la sessione master, che coordina tre sessioni figlie. Analista, architetto e UI/UX designer lavorano in design, dove stanno requisiti, architettura e Design System. Il prototipo, alimentato tramite il master, sostituisce i mockup fatti a mano. Il fullstack developer costruisce il prodotto e legge prototipo e documentazione. Prototipo e prodotto seguono il Design System.',
  ],
  across: {
    size: [680, 344],
    parts: [
      ring(70, 38), words(70, 72, 'Product manager', strong), arrow([[81, 38], [230, 38]], [156, 28, ['decides', 'decide']]),
      arrow([[340, 66], [340, 136]], undefined, { both: true }), arrow([[340, 100], [104, 100], [104, 136]]), arrow([[340, 100], [576, 100], [576, 136]]),
      arrow([[104, 246], [104, 212]]), arrow([[208, 270], [340, 270], [340, 212]]), arrow([[340, 270], [576, 270], [576, 212]], [352, 262, BOTH_FOLLOW, start]),
      box([230, 10, 220, 56], MASTER, [COORDINATES], { main: true }),
      ...TEAM.map(([repo, detail], i) => box([236 * i, 136, 208, 76], child(repo), detail)),
      box([0, 246, 208, 48], 'Design System', [PRINCIPLES], { quiet: true }),
      words(340, 332, ['The developer reads the prototype and the documentation; a change elsewhere goes through the master.', 'Chi sviluppa legge prototipo e documentazione; una modifica altrove passa dal master.']),
    ],
  },
  down: {
    size: [340, 502],
    parts: [
      ring(40, 22), words(60, 27, 'Product manager', { strong: true, anchor: start }), arrow([[40, 33], [40, 66]], [52, 54, ['decides', 'decide'], start]),
      ...[0, 1, 2].map((i) => arrow([[24, 122], [24, 190 + 92 * i], [50, 190 + 92 * i]])),
      arrow([[270, 460], [316, 460], [316, 282], [290, 282]]), arrow([[316, 374], [290, 374]]),
      box([10, 66, 260, 56], MASTER, [COORDINATES], { main: true }),
      ...TEAM.map(([repo, detail], i) => box([50, 152 + 92 * i, 240, 76], child(repo), detail)),
      box([50, 436, 220, 48], 'Design System', [PRINCIPLES], { quiet: true }),
      words(306, 426, ['both follow it', 'entrambi lo seguono'], { anchor: 'end' }),
    ],
  },
};
export const ROLES = { 'd2-double-hat': doubleHat, 'd3-three-hats': threeHats, 'd12-pair': pair, 'd13-team': team };
