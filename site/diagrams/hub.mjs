// How a hub works: the sessions, who follows whom, and where a request goes.
import { arrow, box, group, line, ring, words } from './parts.mjs';

const YOU = ['You', 'Tu'];
const MASTER = ['Master session', 'Sessione master'];
const child = (repo) => [`Child · ${repo}`, `Figlia · ${repo}`];
const writesIn = (repo) => [`writes only in ${repo}/`, `scrive solo in ${repo}/`];
const RULES = ['its own rules, already loaded', 'le sue regole, già caricate'];
const start = 'start';
const end = 'end';

const hub = {
  title: ['A hub at a glance', 'Un hub a colpo d’occhio'],
  description: [
    'You talk to the master session and can work directly in a child session. The master starts one child for each repository, each with its own rules and its own write root. A child that needs a change elsewhere asks the master.',
    'Si parla con la sessione master e si può lavorare direttamente in una figlia. Il master avvia una figlia per ogni repository, ciascuna con le sue regole e la sua radice di scrittura. Una figlia a cui serve una modifica altrove la chiede al master.',
  ],
  across: {
    size: [680, 312],
    parts: [
      ring(60, 60), words(60, 38, YOU, { strong: true }),
      arrow([[71, 60], [230, 60]], [150, 50, ['decides, answers', 'decide, risponde']]),
      arrow([[60, 71], [60, 180]], [70, 164, ['works hands-on', 'lavora di persona'], start], { dashed: true }),
      arrow([[340, 90], [340, 180]]), arrow([[340, 128], [196, 128], [196, 180]]),
      arrow([[340, 128], [560, 128], [560, 180]], [352, 118, ['starts each one, sends [master] messages', 'avvia ciascuna, invia messaggi [master]'], start]),
      arrow([[648, 180], [648, 60], [450, 60]], [550, 50, ['asks for a change elsewhere', 'chiede modifiche altrove']], { dashed: true }),
      box([230, 30, 220, 60], MASTER, [['coordinates, keeps the record', 'coordina, tiene il registro']], { main: true }),
      ...['api', 'web', 'docs'].map((repo, i) => box([20 + 220 * i, 180, 200, 76], child(repo), [RULES, writesIn(repo)])),
      words(340, 288, ['They run in parallel and never write to each other: every request goes through the master.', 'Lavorano in parallelo e non si scrivono mai: ogni richiesta passa dal master.']),
    ],
  },
  down: {
    size: [340, 498],
    parts: [
      ring(40, 22), words(60, 27, YOU, { strong: true, anchor: start }),
      arrow([[40, 33], [40, 78]], [52, 62, ['decides, answers', 'decide, risponde'], start]),
      ...[0, 1, 2].map((i) => arrow([[24, 134], [24, 222 + 84 * i], [50, 222 + 84 * i]])),
      words(36, 164, ['starts each one, sends [master] messages', 'avvia ciascuna, invia messaggi [master]'], { anchor: start }),
      line([[290, 390], [318, 390], [318, 222]]), line([[290, 306], [318, 306]]), line([[290, 222], [318, 222]]),
      arrow([[318, 222], [318, 106], [230, 106]], [334, 92, ['asks the master', 'chiede al master'], end], { dashed: true }),
      box([10, 78, 220, 56], MASTER, [['coordinates, keeps the record', 'coordina, tiene il registro']], { main: true }),
      ...['api', 'web', 'docs'].map((repo, i) => box([50, 188 + 84 * i, 240, 68], child(repo), [RULES, writesIn(repo)])),
      words(170, 456, ['They run in parallel, never write to each other:', 'Lavorano in parallelo, non si scrivono mai:']),
      words(170, 474, ['every request goes through the master.', 'ogni richiesta passa dal master.']),
    ],
  },
};
const INSTRUCTIONS = ['[master] instructions', 'istruzioni [master]'];
const REPLIES = 'question · pr · done';
const NOTE = ['What you type in a child’s tab wins', 'Ciò che si scrive in una figlia prevale'];

const masterChild = {
  title: ['Master and children', 'Master e figlie'],
  description: [
    'You decide. The master carries your decisions to its children as instructions and brings their open questions back in one batch. Each child writes only in its own repository and may read anywhere. What you type in a child’s tab wins, and the child tells the master.',
    'La decisione spetta alla persona. Il master porta le decisioni alle figlie come istruzioni e riporta le domande aperte in un solo blocco. Ogni figlia scrive solo nel suo repository e può leggere ovunque. Ciò che si scrive nella scheda di una figlia prevale, e la figlia lo dice al master.',
  ],
  across: {
    size: [680, 390],
    parts: [
      arrow([[300, 50], [300, 110]], [290, 84, ['your decisions', 'le decisioni'], end]),
      arrow([[380, 110], [380, 50]], [390, 84, ['one batch of questions', 'un solo blocco di domande'], start]),
      arrow([[340, 166], [340, 244]], undefined, { both: true }),
      arrow([[340, 206], [120, 206], [120, 244]], [328, 196, INSTRUCTIONS, end]), arrow([[340, 206], [560, 206], [560, 244]], [352, 196, REPLIES, start]),
      box([250, 10, 180, 40], YOU, [], { ink: 2 }),
      box([250, 110, 180, 56], 'Master', [['settles what it can', 'risolve ciò che può']], { main: true }),
      ...['design', 'product', 'web'].map((repo, i) => box([20 + 220 * i, 244, 200, 72], child(repo), [writesIn(repo), ['may read anywhere', 'può leggere ovunque']])),
      box([20, 336, 640, 46], NOTE, [['the child does it inside its task and tells the master', 'la figlia lo esegue entro il suo compito e lo dice al master']], { quiet: true }),
    ],
  },
  down: {
    size: [340, 486],
    parts: [
      arrow([[130, 50], [130, 110]], [120, 84, ['your decisions', 'le decisioni'], end]),
      arrow([[200, 110], [200, 50]], [210, 84, ['questions, in one batch', 'domande, in un blocco'], start]),
      ...[0, 1, 2].map((i) => arrow([[90, 166], [90, 196], [24, 196], [24, 248 + 66 * i], [50, 248 + 66 * i]])),
      line([[290, 380], [316, 380], [316, 248]]), line([[290, 314], [316, 314]]), line([[290, 248], [316, 248]]),
      arrow([[316, 248], [316, 138], [270, 138]], undefined, { dashed: true }),
      words(100, 186, INSTRUCTIONS, { anchor: start }), words(306, 210, REPLIES, { anchor: end }),
      box([70, 10, 200, 40], YOU, [], { ink: 2 }),
      box([70, 110, 200, 56], 'Master', [['settles what it can', 'risolve ciò che può']], { main: true }),
      ...['design', 'product', 'web'].map((repo, i) => box([50, 222 + 66 * i, 240, 52], child(repo), [writesIn(repo)])),
      box([10, 420, 320, 62], NOTE, [['the child does it inside its task', 'la figlia lo esegue entro il suo compito'], ['and tells the master', 'e lo dice al master']], { quiet: true }),
    ],
  },
};

const WEB = child('web');
const API = child('api');
const NEVER_SIDEWAYS = ['Requests go up, never sideways.', 'Le richieste salgono, mai in orizzontale.'];
const LANES = [[80, WEB], [250, 'Master'], [430, API], [600, YOU]];

const outOfScope = {
  title: ['An out-of-scope request', 'Una richiesta fuori dallo scope'],
  description: [
    'The web child needs a change in api and asks the master. The master decides: it passes the request to the api child or starts one, asks you, or does it itself. Then it tells the web child what will happen and records the request. A child never writes to a sibling.',
    'Alla figlia web serve una modifica in api e la chiede al master. Il master decide: gira la richiesta alla figlia api o ne avvia una, chiede alla persona, oppure fa da sé. Poi dice alla figlia web che cosa succederà e registra la richiesta. Una figlia non scrive mai a una sorella.',
  ],
  across: {
    size: [680, 436],
    parts: [
      ...LANES.map(([x]) => line([[x, 46], [x, 400]], { dotted: true })),
      group([146, 180, 520, 128]), words(156, 198, ['one of these', 'una di queste'], { tag: true, anchor: start }),
      arrow([[80, 84], [250, 84]], [165, 76, '[t42 web] out-of-scope']),
      arrow([[250, 214], [430, 214]], [340, 206, ['a follow-up, or a new child', 'un follow-up o una nuova figlia']]),
      arrow([[250, 252], [600, 252]], [442, 244, ['asks you to decide', 'chiede di decidere'], start]),
      words(262, 280, ['or does it itself:', 'o fa da sé:'], { anchor: start }), words(262, 297, ['master-only work, or a read', 'lavoro del master, o lettura'], { anchor: start }),
      arrow([[250, 340], [80, 340]], [165, 332, ['what happens next', 'che cosa succederà']], { dashed: true }),
      ...LANES.map(([x, name]) => box([x - 62, 10, 124, 36], name, [], name === 'Master' ? { main: true } : { ink: 2 })),
      box([160, 104, 180, 56], ['Decides', 'Decide'], [['wanted? whose is it?', 'è voluta? a chi spetta?']]),
      box([160, 360, 180, 36], ['Records the request', 'Registra la richiesta']),
      words(340, 426, NEVER_SIDEWAYS),
    ],
  },
  down: {
    size: [340, 474],
    parts: [
      arrow([[170, 50], [170, 92]], [182, 76, '[t42 web] out-of-scope', start]),
      ...[0, 1, 2].map((i) => arrow([[60, 148], [60, 168], [20, 168], [20, 208 + 60 * i], [50, 208 + 60 * i]])),
      words(72, 173, ['one of these', 'una di queste'], { tag: true, anchor: start }),
      arrow([[190, 354], [190, 388]]),
      box([70, 10, 200, 40], WEB, [], { ink: 2 }),
      box([40, 92, 260, 56], ['The master decides', 'Il master decide'], [['wanted? whose is it?', 'è voluta? a chi spetta?']], { main: true }),
      box([50, 184, 280, 48], API, [['a follow-up, or a new child', 'un follow-up o una nuova figlia']]),
      box([50, 244, 280, 48], YOU, [['when the decision is yours', 'quando la decisione è tua']]),
      box([50, 304, 280, 50], ['The master itself', 'Il master stesso'], [['master-only work, or a read', 'lavoro del master, o una lettura']]),
      box([40, 388, 260, 52], ['The web child is told', 'La figlia web lo viene a sapere'], [['and the request is recorded', 'e la richiesta è registrata']], { ink: 2 }),
      words(170, 464, NEVER_SIDEWAYS),
    ],
  },
};

export const HUB = { 'd1-hub': hub, 'd4-master-child': masterChild, 'd5-out-of-scope': outOfScope };
