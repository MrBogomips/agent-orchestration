// How model-router chooses: the desk, the grid, the routing of a start and the judge.
import grid from '../../model-router/grid.json' with { type: 'json' };
import { arrow, box, cells, words } from './parts.mjs';

const start = 'start';
const end = 'end';
const LEVELS = grid.effort.levels;
const NO = 'no';
const YES = ['yes', 'sì'];

const DESK = [
  [['A task', 'Un’attività'], [['the agent hands', 'l’agente affida'], ['work to a helper', 'un lavoro']]],
  [['The grid', 'La griglia'], [['picks the model', 'sceglie il modello'], ['and the effort', 'e l’effort']], { main: true }],
  [['The judge', 'Il judge'], [['only when no', 'solo se nessuno'], ['model was given', 'ha dato un modello']]],
  [['The helper', 'L’aiutante'], [['works on', 'lavora su'], ['that model', 'quel modello']]],
  [['The measure', 'La misura'], [['right first time?', 'riuscita subito?'], ['at what cost?', 'a che costo?']]],
];
const SAMPLE = '🔀 haiku ▰▱▱▱ low -> mechanical rename, easy to check';
const ONE_LINE = ['For each start it writes one line:', 'Per ogni avvio scrive una riga:'];
const WHO = ['Model: who does the work', 'Modello: chi fa il lavoro'];
const HOW_HARD = ['Effort: how hard it thinks', 'Effort: quanto a fondo ragiona'];
const NEVER_MAX = ['max is never used', 'max non si usa mai'];
const CHEAPER = ['cheaper, quicker', 'più economico, più rapido'];
const DEARER = ['dearer, deeper', 'più caro, più profondo'];

const desk = {
  title: ['model-router as a dispatch desk', 'model-router come banco di smistamento'],
  description: [
    'For every task handed to a helper, the grid picks a model and an effort, a quick judge decides only when no model was given, the helper works and the outcome is measured. Models go from cheaper and quicker to dearer and deeper; effort goes from low to xhigh.',
    'Per ogni attività affidata a un aiutante la griglia sceglie modello ed effort, un judge veloce decide solo quando nessun modello è stato indicato, l’aiutante lavora e l’esito viene misurato. I modelli vanno dal più economico e rapido al più caro e profondo; l’effort va da low a xhigh.',
  ],
  across: {
    size: [680, 344],
    parts: [
      ...[0, 1, 2, 3].map((i) => arrow([[118 + 140.5 * i, 50], [140.5 * (i + 1), 50]])),
      ...DESK.map(([title, detail, options], i) => box([140.5 * i, 10, 118, 80], title, detail, options)),
      words(340, 122, ONE_LINE), words(340, 144, SAMPLE, { code: true }),
      words(0, 188, WHO, { tag: true, anchor: start }),
      ...grid.priceOrder.map((model, i) => box([175 * i, 198, 155, 36], model, [], { ink: 2 })),
      arrow([[0, 252], [680, 252]]), words(0, 272, CHEAPER, { anchor: start }), words(680, 272, DEARER, { anchor: end }),
      words(0, 306, HOW_HARD, { tag: true, anchor: start }), words(680, 306, NEVER_MAX, { tag: true, anchor: end }),
      ...LEVELS.flatMap((level, i) => [words(175 * i, 334, level, { strong: true, anchor: start }), cells(175 * i + 62, 323, i + 1)]),
    ],
  },
  down: {
    size: [340, 594],
    parts: [
      ...[0, 1, 2, 3].map((i) => arrow([[170, 62 + 70 * i], [170, 80 + 70 * i]])),
      ...DESK.map(([title, [one, two], options], i) => box([20, 10 + 70 * i, 300, 52], title, [[`${one[0]} ${two[0]}`, `${one[1]} ${two[1]}`]], options)),
      words(170, 370, ONE_LINE), words(170, 390, '🔀 haiku ▰▱▱▱ low ->', { code: true }), words(170, 408, 'mechanical rename, easy to check', { code: true }),
      words(0, 442, WHO, { tag: true, anchor: start }),
      ...grid.priceOrder.map((model, i) => box([87 * i, 452, 78, 34], model, [], { ink: 2 })),
      arrow([[0, 500], [340, 500]]), words(0, 518, CHEAPER, { anchor: start }), words(340, 518, DEARER, { anchor: end }),
      words(0, 548, HOW_HARD, { tag: true, anchor: start }), words(340, 548, NEVER_MAX, { tag: true, anchor: end }),
      ...LEVELS.flatMap((level, i) => [words(87 * i, 568, level, { strong: true, anchor: start }), cells(87 * i, 578, i + 1)]),
    ],
  },
};

const MODEL_ASKS = [
  [['Simple, repetitive work?', 'Lavoro semplice e ripetitivo?'], ['easy to check, no judgment', 'facile da verificare'], 'haiku'],
  [['Done fits in one sentence?', 'Il «fatto» sta in una frase?'], ['a clear, specified change', 'modifica chiara e specificata'], 'sonnet'],
  [['Large and open-ended?', 'Ampio e aperto?'], ['judgment and accuracy matter', 'servono giudizio e precisione'], 'fable'],
  [['Everything else', 'Tutto il resto'], ['and whenever in doubt', 'e ogni volta che c’è un dubbio'], 'opus'],
];
const EFFORT_ASKS = [
  [['Simple, or a quick exchange?', 'Semplice, o scambio rapido?'], ['one clear step', 'un solo passo chiaro'], 'low'],
  [['Long, hard and critical?', 'Lungo, difficile, critico?'], ['and unattended: all of them', 'e non presidiato: tutti insieme'], 'xhigh'],
  [['Costly if a mistake slips?', 'Un errore costerebbe caro?'], ['money, a client, a decision', 'soldi, un cliente, una scelta'], 'high'],
  [['None of the above', 'Nessuno dei precedenti'], NEVER_MAX, 'medium'],
];
const asks = (list, x, y) => list.flatMap(([title, detail, answer], i) => [
  box([x, y + 74 * i, 226, 50], title, [detail], { ink: 2 }), arrow([[x + 226, y + 25 + 74 * i], [x + 252, y + 25 + 74 * i]]), box([x + 252, y + 8 + 74 * i, 78, 34], answer),
  ...(i < list.length - 1 ? [arrow([[x + 30, y + 50 + 74 * i], [x + 30, y + 74 + 74 * i]], [x + 40, y + 66 + 74 * i, NO, start])] : []),
]);
const FIRST_FIT = ['Model: the first fit wins', 'Modello: vince il primo che va bene'];
const FIRST_YES = ['Effort: the first yes wins', 'Effort: vince il primo sì'];
const CLASSES = ['Six task classes, each with its usual choice', 'Sei classi di attività, con la scelta abituale'];
const classes = (columns, width, gap, y) => grid.classes.map(({ name, default: { tier, effort } }, i) =>
  box([(width + gap) * (i % columns), y + 58 * Math.floor(i / columns), width, 48], name, [`${tier} · ${effort}`], { quiet: true }));

const gridDiagram = {
  title: ['The grid', 'La griglia'],
  description: [
    'The grid asks its questions in order and stops at the first yes. Model: haiku for simple, repetitive work, sonnet when done fits in one sentence, fable for large open-ended work, opus for everything else and in doubt. Effort: low for a simple task, xhigh for long, hard, critical and unattended work, high when a missed mistake would be costly, medium otherwise, never max. Each of the six task classes has a usual choice.',
    'La griglia pone le domande in ordine e si ferma al primo sì. Modello: haiku per il lavoro semplice e ripetitivo, sonnet quando il «fatto» sta in una frase, fable per il lavoro ampio e aperto, opus per tutto il resto e nel dubbio. Effort: low per un’attività semplice, xhigh per un lavoro lungo, difficile, critico e non presidiato, high quando un errore sfuggito costerebbe caro, medium negli altri casi, mai max. Ognuna delle sei classi di attività ha una scelta abituale.',
  ],
  across: {
    size: [680, 478],
    parts: [
      words(0, 18, FIRST_FIT, { strong: true, anchor: start }), words(350, 18, FIRST_YES, { strong: true, anchor: start }),
      ...asks(MODEL_ASKS, 0, 34), ...asks(EFFORT_ASKS, 350, 34),
      words(0, 352, CLASSES, { strong: true, anchor: start }), ...classes(3, 216, 16, 368),
    ],
  },
  down: {
    size: [340, 886],
    parts: [
      words(0, 18, FIRST_FIT, { strong: true, anchor: start }), ...asks(MODEL_ASKS, 0, 32),
      words(0, 344, FIRST_YES, { strong: true, anchor: start }), ...asks(EFFORT_ASKS, 0, 358),
      words(0, 676, CLASSES, { strong: true, anchor: start }), ...classes(2, 164, 12, 692),
    ],
  },
};

const STARTS = ['A subagent starts', 'Parte un subagent'];
const KEEPS = [
  [['Does the call name a model?', 'La chiamata indica un modello?'], ['or is it a fork, or a resume?', 'o è un fork, o una ripresa?']],
  [['Does its agent fix a model?', 'L’agente fissa un modello?'], ['or come from a plugin, or cannot be read?', 'o viene da un plugin, o è illeggibile?']],
  [['Is routing off?', 'Il routing è spento?'], ['or a model set for all subagents?', 'o c’è un modello per tutti i subagent?']],
];
const KEEP = ['Keep', 'Resta'];
const ASK = ['Ask the judge', 'Si chiede al judge'];
const ONE_CALL = ['one call, 8 seconds at most', 'una chiamata, 8 secondi al massimo'];
const RESULTS = [
  [['Lower the model', 'Modello più basso'], [['confidence 0.6 or more', 'sicurezza 0,6 o più']]],
  [['Raise the model', 'Modello più alto'], [['confidence 0.3 or more', 'sicurezza 0,3 o più']]],
  [['Risky work', 'Lavoro rischioso'], [['risk above 0.7, or a ! tag:', 'rischio sopra 0,7 o tag !:'], ['deep tier, high effort or more', 'livello deep, effort almeno high']]],
];
const OPEN = ['Any error leaves the request unchanged.', 'Qualsiasi errore lascia la richiesta com’era.'];
const WHEN = ['The model is set when it starts, the effort on each of its requests.', 'Il modello si imposta all’avvio, l’effort a ogni sua richiesta.'];

const routing = {
  title: ['What happens when a subagent starts', 'Che cosa succede quando parte un subagent'],
  description: [
    'The router keeps the request as it is when the call carries a model, is a fork or a resume, when the agent fixes its own model, or when routing is off. Otherwise one call to the judge lowers, raises or escalates the model. Any error leaves the request unchanged.',
    'Il router lascia la richiesta com’è quando la chiamata indica un modello, è un fork o una ripresa, quando l’agente fissa il proprio modello, o quando il routing è spento. Altrimenti una chiamata al judge abbassa, alza o porta al livello più affidabile il modello. Qualsiasi errore lascia la richiesta com’era.',
  ],
  across: {
    size: [680, 542],
    parts: [
      arrow([[340, 50], [340, 78]]), ...[0, 1, 2].map((i) => arrow([[340, 128 + 76 * i], [340, 154 + 76 * i]], [350, 145 + 76 * i, NO, start])),
      ...[0, 1, 2].map((i) => arrow([[490, 103 + 76 * i], [560, 103 + 76 * i]], [525, 95 + 76 * i, YES])),
      arrow([[340, 362], [340, 410]]), arrow([[340, 384], [108, 384], [108, 410]]), arrow([[340, 384], [572, 384], [572, 410]]),
      box([220, 10, 240, 40], STARTS, [], { ink: 2 }), ...KEEPS.map(([title, detail], i) => box([190, 78 + 76 * i, 300, 50], title, [detail], { ink: 2 })),
      box([560, 78, 120, 202], KEEP, [['the request goes', 'la richiesta va'], ['on unchanged', 'avanti com’era']]),
      box([210, 306, 260, 56], ASK, [ONE_CALL], { main: true }),
      ...RESULTS.map(([title, detail], i) => box([232 * i, 410, 216, 68], title, detail)),
      words(340, 510, OPEN), words(340, 530, WHEN),
    ],
  },
  down: {
    size: [340, 658],
    parts: [
      arrow([[134, 46], [134, 74]]), ...[0, 1, 2].map((i) => arrow([[134, 124 + 76 * i], [134, 150 + 76 * i]], [144, 141 + 76 * i, NO, start])),
      ...[0, 1, 2].map((i) => arrow([[260, 99 + 76 * i], [288, 99 + 76 * i]], [273, 91 + 76 * i, YES])),
      ...[0, 1, 2].map((i) => arrow([[60, 356], [60, 376], [20, 376], [20, 414 + [0, 56, 122][i]], [48, 414 + [0, 56, 122][i]]])),
      box([24, 8, 220, 38], STARTS, [], { ink: 2 }), ...KEEPS.map(([title, detail], i) => box([8, 74 + 76 * i, 252, 50], title, [detail], { ink: 2 })),
      box([288, 74, 52, 202], KEEP), box([8, 302, 252, 54], ASK, [ONE_CALL], { main: true }),
      ...RESULTS.map(([title, detail], i) => box([48, [390, 446, 502][i], 284, i === 2 ? 68 : 48], title, detail)),
      words(170, 600, OPEN), words(170, 626, ['The model is set when it starts,', 'Il modello si imposta all’avvio,']), words(170, 644, ['the effort on each of its requests.', 'l’effort a ogni sua richiesta.']),
    ],
  },
};

const JUDGE_FLOW = [
  [['1 · Input', '1 · Input'], [['type, description and task,', 'tipo, descrizione e attività,'], ['cut at 4,000 characters,', 'tagliata a 4.000 caratteri,'], ['passed as data', 'passate come dati']]],
  [['2 · Prompt', '2 · Prompt'], [['from grid.json: four tiers,', 'da grid.json: quattro livelli,'], ['four effort questions,', 'quattro domande sull’effort,'], ['six task classes', 'sei classi di attività']]],
  [['3 · One call', '3 · Una chiamata'], [['fast tier, low effort,', 'livello fast, effort low,'], ['300 tokens and', '300 token e'], ['8 seconds at most', '8 secondi al massimo']]],
];
const ANSWER = ['4 · One JSON object', '4 · Un oggetto JSON'];
const JUDGE_RULES = [
  [['5 · The model', '5 · Il modello'], [['lowered from 0.6, raised from 0.3', 'più basso da 0,6, più alto da 0,3'], ['fable from 0.7, for open design only', 'fable da 0,7, solo design aperto'], ['risky, or a ! tag: the deep tier', 'rischio o tag !: livello deep']]],
  [['5 · The effort', '5 · L’effort'], [['low from 0.6, the others from 0.3', 'low da 0,6, gli altri da 0,3'], ['risky work: high at least', 'lavoro rischioso: almeno high'], ['one set on the call stays; never max', 'quello della chiamata resta; mai max']]],
];
const SET = [['6 · Set at agent.spawn', '6 · Va su agent.spawn'], ['6 · Set at each turn.step', '6 · Va su ogni turn.step'], ['7 · Logged', '7 · Registrato']];
const FAILS = ['An error, a timeout or an unreadable answer leaves the start unchanged.', 'Un errore, un timeout o una risposta illeggibile lasciano l’avvio com’era.'];

const judge = {
  title: ['The judge, from input to decision', 'Il judge, dall’input alla decisione'],
  description: [
    'The judge reads the subagent type, its short description and the task as data, with a prompt generated from grid.json, and makes one call to the fast tier at low effort, within 300 tokens and 8 seconds. It answers one JSON object. The model changes only when the answer is confident enough; risky work goes to the deep tier with at least high effort; effort is never max. The decision is logged, and any error leaves the start unchanged.',
    'Il judge legge come dati il tipo di subagent, la breve descrizione e l’attività, con un prompt generato da grid.json, e fa una sola chiamata al livello fast con effort low, entro 300 token e 8 secondi. Risponde con un oggetto JSON. Il modello cambia solo se la risposta è abbastanza sicura; il lavoro rischioso va al livello deep con effort almeno high; l’effort non è mai max. La decisione viene registrata e qualsiasi errore lascia l’avvio com’era.',
  ],
  across: {
    size: [680, 450],
    parts: [
      arrow([[208, 54], [236, 54]]), arrow([[444, 54], [472, 54]]), arrow([[576, 98], [576, 128]]), arrow([[163, 182], [163, 210]]), arrow([[517, 182], [517, 210]]),
      arrow([[104, 298], [104, 328]]), arrow([[420, 298], [420, 312], [340, 312], [340, 328]]), arrow([[576, 298], [576, 328]]),
      ...JUDGE_FLOW.map(([title, detail], i) => box([236 * i, 10, 208, 88], title, detail, { ink: 2 })),
      box([0, 128, 680, 54], ANSWER, ['tier · confidence · effort · effort_confidence · risky · class'], { main: true }),
      ...JUDGE_RULES.map(([title, detail], i) => box([354 * i, 210, 326, 88], title, detail)),
      ...SET.map((title, i) => box([236 * i, 328, 208, 40], title, [], { ink: 2 })),
      words(340, 402, FAILS), words(340, 422, ['Every threshold is an option of the plugin.', 'Ogni soglia è un’opzione del plugin.']),
    ],
  },
  down: {
    size: [340, 846],
    parts: [
      ...[98, 208, 318].map((y) => arrow([[170, y], [170, y + 22]])), arrow([[170, 412], [170, 434]]), arrow([[170, 522], [170, 544]]), arrow([[170, 632], [170, 654]]),
      ...JUDGE_FLOW.map(([title, detail], i) => box([30, 10 + 110 * i, 280, 88], title, detail, { ink: 2 })),
      box([10, 340, 320, 72], ANSWER, ['tier · confidence · effort', 'effort_confidence · risky · class'], { main: true }),
      ...JUDGE_RULES.map(([title, detail], i) => box([30, 434 + 110 * i, 280, 88], title, detail)),
      ...SET.map((title, i) => box([50, 654 + 46 * i, 240, 38], title, [], { ink: 2 })),
      words(170, 814, ['An error, a timeout or an unreadable answer', 'Un errore, un timeout o una risposta']), words(170, 832, ['leaves the start unchanged.', 'illeggibile lasciano l’avvio com’era.']),
    ],
  },
};

export const ROUTER = { 'd6-router-desk': desk, 'd7-grid': gridDiagram, 'd8-routing': routing, 'd11-judge': judge };
