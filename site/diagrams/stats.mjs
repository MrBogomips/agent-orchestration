// How the figures are made, and how to see them.
import { arrow, box, line, ring, words } from './parts.mjs';

const start = 'start';
const STEPS = [
  [['1 · Events', '1 · Eventi'], [['starts, reports, prompts,', 'avvii, resoconti, prompt,'], ['writes, errors, as they happen', 'scritture, errori, via via']]],
  [['2 · events.jsonl', '2 · events.jsonl'], [['an append-only log', 'un log in sola aggiunta'], ['in the config folder', 'nella cartella di config']]],
  [['3 · The window closes', '3 · La finestra si chiude'], [['30 minutes after the report,', '30 minuti dopo il resoconto,'], ['or when the session ends', 'o a fine sessione']]],
  [['4 · Outcome', '4 · Esito'], [['success, rework or failure;', 'riuscita, rilavorazione, errore;'], ['cancelled and risky: set aside', 'annullate e rischiose: escluse']]],
  [['5 · Compaction', '5 · Compattazione'], [['class × tier × effort,', 'classe × livello × effort,'], ['for you and for each project;', 'per persona e per progetto;'], ['they halve in weight in 30 days', 'peso dimezzato in 30 giorni']]],
  [['6 · What you see', '6 · Che cosa si vede'], [['right first time, rework,', 'riuscite subito, rilavorazioni,'], ['cost per success', 'costo per successo']], { main: true }],
];
const LIVES = ['It all lives in the Claude Code config folder.', 'Tutto sta nella cartella di configurazione di Claude Code.'];
const NOTHING = ['Nothing is written in your repositories, nothing is sent.', 'Nei repository non si scrive nulla, e nulla viene inviato.'];

const stats = {
  title: ['From events to figures', 'Dagli eventi ai numeri'],
  description: [
    'The mod appends events to events.jsonl in the Claude Code config folder. When a task’s rework window closes its outcome is decided. Compaction folds the outcomes into cells by class, tier and effort, for you and for each project. The usage view and the report show first-pass yield, rework rate and cost per success. Nothing is written in your repositories.',
    'La mod aggiunge gli eventi a events.jsonl nella cartella di configurazione di Claude Code. Quando si chiude la finestra di rilavorazione di un’attività, se ne decide l’esito. La compattazione raccoglie gli esiti in celle per classe, livello ed effort, per persona e per progetto. La vista d’uso e il report mostrano riuscite al primo tentativo, rilavorazioni e costo per successo. Nei repository non si scrive nulla.',
  ],
  across: {
    size: [680, 282],
    parts: [
      arrow([[212, 54], [234, 54]]), arrow([[446, 54], [468, 54]]), arrow([[574, 98], [574, 128]]), arrow([[468, 172], [446, 172]]), arrow([[234, 172], [212, 172]]),
      ...STEPS.map(([title, detail, options], i) => box([i < 3 ? 234 * i : 234 * (5 - i), i < 3 ? 10 : 128, 212, 88], title, detail, options)),
      words(340, 250, LIVES), words(340, 270, NOTHING),
    ],
  },
  down: {
    size: [340, 640],
    parts: [
      ...[0, 1, 2, 3, 4].map((i) => arrow([[170, 80 + 94 * i + (i > 3 ? 18 : 0)], [170, 104 + 94 * i + (i > 3 ? 18 : 0)]])),
      ...STEPS.map(([title, detail, options], i) => box([40, 10 + 94 * i + (i > 4 ? 18 : 0), 260, i === 4 ? 88 : 70], title, detail, options)),
      words(170, 600, LIVES), words(170, 620, NOTHING),
    ],
  },
};

const SEE = [
  [['Install model-router', 'Installare model-router'], ['/plugin install model-router@mrbogomips'], ['/plugin install model-router@mrbogomips']],
  [['Claude Code 2.1.329 or later, mods on', 'Claude Code dalla 2.1.329, mod attive'],
    [['Only the mod records: without it the skills work, but nothing is measured.', 'Solo la mod registra: senza, le skill funzionano ma non si misura nulla.']],
    [['Only the mod records: without it', 'Solo la mod registra: senza,'], ['nothing is measured.', 'non si misura nulla.']]],
  [['Work as usual', 'Lavorare come sempre'], [['Every subagent start counts as a task.', 'Ogni avvio di subagent conta come attività.']], [['Every subagent start counts as a task.', 'Ogni avvio di subagent conta come attività.']]],
  [['Let the window close', 'Lasciar chiudere la finestra'], [['30 minutes after a report, or when the session ends.', '30 minuti dopo un resoconto, o a fine sessione.']], [['30 minutes after a report,', '30 minuti dopo un resoconto,'], ['or when the session ends.', 'o a fine sessione.']]],
  [['Open /model-router', 'Aprire /model-router'], [['or ask for the model-router report', 'o chiedere il report di model-router']], [['or ask for the model-router report', 'o chiedere il report di model-router']]],
];
const steps = (gap, x, detailOf) => [
  line([[20, 20], [20, 20 + gap * 4]]),
  ...SEE.flatMap((step, i) => [ring(20, 20 + gap * i, 9), words(x, 25 + gap * i, [`${i + 1} · ${step[0][0]}`, `${i + 1} · ${step[0][1]}`], { strong: true, anchor: start }), ...detailOf(step).map((text, n) => words(x, 45 + gap * i + 17 * n, text, { anchor: start }))]),
];

const seeStats = {
  title: ['Five steps to see the figures', 'Cinque passi per vedere i numeri'],
  description: [
    'Install model-router; use Claude Code 2.1.329 or later with mods on, because only the mod records; work as usual; let the rework window close, 30 minutes after a subagent reports or when the session ends; then open /model-router or ask for the report. A cell with fewer than five tasks is a weak signal.',
    'Installare model-router; usare Claude Code 2.1.329 o successivo con le mod attive, perché solo la mod registra; lavorare come sempre; lasciar chiudere la finestra di rilavorazione, 30 minuti dopo il resoconto di un subagent o a fine sessione; poi aprire /model-router o chiedere il report. Una cella con meno di cinque attività è un segnale debole.',
  ],
  across: { size: [680, 344], parts: [...steps(62, 48, (step) => step[1]), words(48, 330, ['A cell with fewer than five tasks is a weak signal: read it as a hint.', 'Una cella con meno di cinque attività è un segnale debole: vale come indizio.'], { tag: true, anchor: start })] },
  down: { size: [340, 416], parts: [...steps(76, 42, (step) => step[2]), words(42, 390, ['A cell with fewer than five tasks', 'Una cella con meno di cinque attività'], { tag: true, anchor: start }), words(42, 407, ['is a weak signal: read it as a hint.', 'è un segnale debole: vale come indizio.'], { tag: true, anchor: start })] },
};

export const STATS = { 'd9-stats': stats, 'd10-see-stats': seeStats };
