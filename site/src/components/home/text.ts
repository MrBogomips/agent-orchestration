// The words of the home, in both languages: written in each, not translated from one into the other.
// A string whose name ends in "Html" holds markup; "{…}" is filled by the page.

export type Lang = "en" | "it";

export const BASE = "/agent-orchestration/";
/** The address of a page of the site in a language: `urlOf("it", "session-hub/#messages")`. */
export const urlOf = (lang: Lang, path: string): string => `${BASE}${lang === "it" ? "it/" : ""}${path}`;

export const fill = (text: string, values: Readonly<Record<string, string | number>>): string =>
  text.replace(/\{(\w+)\}/g, (whole, name: string) => String(values[name] ?? whole));

const EN = {
  opening: {
    headline: ["Decide once.", "Spend where it counts."],
    leadHtml: `When a job spans several repositories, <a href="#where">session-hub</a> gives each one a session of its own and brings every question back to one place. <a href="#level">model-router</a> gives each task the model and the effort it needs, then measures whether the choice worked.`,
    install: "Install",
    start: "Quickstart",
    meta: "Claude Code plugins, together or on their own",
    job: "One job, three repositories: rename customer to account. Every session has its pull request ready and asks the same question.",
    ask: "Merge?",
    ways: { label: "Who carries the answer", hub: "With session-hub", hand: "By hand" },
    approve: "Approve",
    again: "Once more",
    answers: "Answers to give",
    said: {
      hub: "With session-hub, one answer: the master carries it to every session, in your words, and each one merges its own pull request.",
      hand: "By hand, three identical questions and three answers. And every session runs on the model it was opened with.",
    },
    scene: "One line leaves you, passes the master and splits into three lanes, one for each repository: api, web and docs. Each session has a model and an effort of its own. The three lanes come back together into one line.",
    you: "You",
    master: "master",
    masterNote: "asks you once",
    work: { api: "the column and its data", web: "forms and labels", docs: "the word, page by page" },
    end: "merged",
  },
  where: {
    title: "Every question goes up, none goes astray",
    text: "Each session starts inside its own repository, with that repository’s rules, skills and agents. It changes files only there and talks to the master alone. The master settles what it can, passes on what belongs to another session and brings you the rest in one batch.",
    choose: "Press a message of the web session to see where it goes.",
    scene: "The web session writes to the master, above it. The master can write to you, to the record and to the other sessions. No line joins two sessions directly.",
    you: "You",
    master: "master",
    record: "record",
    never: "never directly",
    messages: {
      question: { says: "Rename the header of the export too?", then: "The master settles it when it can. Otherwise you find it with the open questions of the other sessions, and answer once." },
      "out-of-scope": { says: "The list needs account_name, and api does not return it.", then: "The web session leaves api alone. The master passes the request to the session that works there." },
      pr: { says: "Forms and labels, pull request 12.", then: "The address goes on the record. A message is never an approval: that comes from you." },
      done: { says: "Merged, all checks green.", then: "The record closes the session. The panel shows who is still at work." },
      abandoned: { says: "The form library is frozen until January.", then: "The reason goes on the record, and the master tells you." },
    },
  },
  frame: {
    title: "You always know who is doing what",
    text: "The master keeps a record of the sessions it started. The panel beside the chat reads it with the live status, the model, the effort and the last message of each one.",
    panel: "The children panel of session-hub, as text",
    caption: "Drawn by the plugin’s own code, with the data of the example.",
    facts: [
      { title: "A boundary in writing", html: `Every session receives its task, the one folder it may change and whom it answers to. It gets them again after a compaction. The boundary is a written rule, <a href="{limits}">not a lock</a>.` },
      { title: "The door stays open", html: "You can step into any session and work there. What you type wins, inside its task, and the session tells the master." },
      { title: "No report gets lost", html: "Messages still reach a master that changed its name. One that cannot be delivered waits in an outbox, and the master reads it at the next start of work." },
      { title: "It opens where you work", html: `Side by side in Herdr or tmux, as workspaces in Orca, in the desktop app or in the background: <a href="{hub}">the environments</a>.` },
    ],
  },
  level: {
    title: "Not every task needs the biggest model",
    text: "Left alone, a subagent runs on the model of the session that starts it, whatever it has to do. model-router reads the task first. It goes down only when it is sure, up at the first doubt, and sends risky work to the deep tier.",
    task: "The task",
    tasks: {
      "read-search": "Find every use of customer",
      "read-analyze": "Explain how the export builds its rows",
      "edit-mechanical": "Rename the label on forty pages",
      "edit-specified": "Add a test for GET /accounts",
      "review-debug": "Find out why the export drops rows",
      "design-open": "Design how old and new names live together",
      risky: "Drop the old column in production",
    },
    risky: "marked as risky",
    session: "Model of the session that starts the subagent",
    confidence: "How sure the judge is",
    ticks: { down: "goes down from {n}", up: "goes up from {n}" },
    dear: "costs more",
    judge: "judge",
    scene: "Four levels, from the cheapest model to the dearest: haiku, sonnet, opus, fable. The line comes in on the level of the session, meets the judge and goes on at the level the task needs.",
    printed: "The subagent that starts, with the line shown under the call",
    said: {
      down: "The session runs on {from}. The subagent goes down to {to}, a cheaper model, with {effort} effort.",
      up: "The session runs on {from}. The subagent goes up to {to}, a stronger model, with {effort} effort.",
      same: "The session runs on {from}. The subagent stays on {to}, with {effort} effort.",
    },
    note: "The judge’s answer is an example. What happens to it is not: this page runs the plugin’s own rules, version {version}.",
    facts: [
      { title: "A grid you can read", html: `Four models, four efforts, six kinds of task on one page. It works even without the automatic routing, and <a href="{setup}">each project can record its exceptions</a>.` },
      { title: "Your word comes first", html: "A model you name stays. So does the one an agent’s definition fixes." },
      { title: "When in doubt, hands off", html: "If the judge fails, takes over 8 seconds or gives an unreadable answer, the start goes on as it was." },
    ],
  },
  measure: {
    title: "Then it checks whether it chose well",
    text: "There is no form to fill in. For thirty minutes after a report, the plugin watches what happens to that work: if someone has to redo it, the first attempt did not count.",
    choose: "The work comes back. What happens next?",
    events: {
      stands: { name: "Nothing, it stands", outcome: "Right first time" },
      fix: { name: "You ask for a correction", outcome: "Rework" },
      edit: { name: "The session rewrites the file", outcome: "Rework" },
      stop: { name: "It came back with an error", outcome: "Failure" },
    },
    scene: "The line leaves the subagent’s report and runs for thirty minutes to the outcome. When the work is redone the line turns back on itself before it goes on.",
    report: "report",
    closes: "30 minutes later",
    figures: { fpy: "right first time", rework: "redone", cost: "for each task that worked" },
    sample: "This task, counted with nineteen others: sample data.",
    verdictTitle: "Even about itself, it does not guess",
    verdictHtml: `The Savings view compares each task with what it would have cost on the session’s own model. It says “pays off” or “costs more” only from 100 tasks on; before that, “not proven”. <a href="{savings}">How the verdict is reached</a>`,
  },
  ways: {
    title: "Alone with three hats, or a whole team",
    text: "The same line holds from one person to a product team. Four scenarios, with their repositories, roles and boundaries.",
    list: [
      { path: "scenarios/#double-hat", title: "Two hats", text: "You write the analysis while another session builds the prototype from it." },
      { path: "scenarios/#three-hats", title: "Developer, analyst, designer", text: "One person leads three sessions and steps in where judgment is needed." },
      { path: "scenarios/#pair", title: "Two pairs", text: "Two colleagues, each with an agent, and a master that carries what one needs from the other." },
      { path: "scenarios/#team", title: "The product team", text: "The product manager decides in the master; analysis, prototype and product move side by side." },
    ],
  },
  start: {
    title: "Take one, or both",
    text: "Each plugin installs and works without the other. The marketplace is added once.",
    market: "First, the marketplace",
    then: "Then one, or both",
    plugins: {
      "session-hub": { gives: "One place to decide, a session for each repository.", say: "In the folder that holds the repositories, say", sentence: "set up session-hub for this hub", with: "With model-router, every new session gets the model for its task. Without it, it takes the master’s.", docs: "session-hub in full" },
      "model-router": { gives: "The right model for each task, and the proof.", say: "Work as usual, then look at the figures", sentence: "/model-router", with: "It works in any project, with a hub or without.", docs: "model-router in full" },
    },
    leaves: [
      { title: "Your repositories stay clean", text: "Records and measures live in the Claude Code configuration folder. Nothing is written in a repository, except the section you approve during setup." },
      { title: "The figures stay with you", text: "No telemetry. The one call added is the judge’s, through your own session and at its cost." },
    ],
    needsHtml: `Claude Code 2.1.329 or later with mods on, and Node, on macOS or Linux. Without mods the skills still work: <a href="{requirements}">what changes</a>.`,
    quickstart: "Follow the quickstart",
  },
};

export type HomeText = typeof EN;

const IT: HomeText = {
  opening: {
    headline: ["Più repository insieme,", "con il modello giusto"],
    leadHtml: `Quando un lavoro riguarda più repository, <a href="#where">session-hub</a> apre una sessione per ciascuno e raccoglie tutte le domande in un unico punto. <a href="#level">model-router</a> assegna a ogni attività il modello e l’effort adatti, poi verifica se la scelta ha funzionato.`,
    install: "Installa",
    start: "Guida rapida",
    meta: "Plugin per Claude Code, usabili insieme o separatamente",
    job: "Un intervento su tre repository (api, web e docs) per rinominare «customer» in «account». Ogni sessione ha la pull request pronta e fa la stessa domanda.",
    ask: "Unire?",
    ways: { label: "Come rispondere", hub: "Con session-hub", hand: "A mano" },
    approve: "Approva",
    again: "Ripeti",
    answers: "Risposte da dare",
    said: {
      hub: "Con session-hub basta una sola risposta: il master la trasmette a ogni sessione con le stesse parole, e ciascuna unisce la propria pull request.",
      hand: "A mano occorre rispondere tre volte alla stessa domanda, e ogni sessione continua a usare il modello con cui è stata avviata.",
    },
    scene: "Una linea parte da chi decide, passa dal master e si divide in tre corsie, una per repository: api, web e docs. Ogni sessione mostra il proprio modello e il proprio effort. Alla fine le tre corsie si riuniscono in una linea sola.",
    you: "Tu",
    master: "master",
    masterNote: "chiede una volta",
    work: { api: "colonna e dati", web: "moduli ed etichette", docs: "occorrenze nelle pagine" },
    end: "unite",
  },
  where: {
    title: "Tutte le domande passano dal master",
    text: "Ogni sessione si avvia nel proprio repository, con le relative regole, skill e agenti. Modifica i file solo lì e comunica soltanto con il master. Il master risolve ciò che può, inoltra alle altre sessioni quanto è di loro competenza e raggruppa il resto in un’unica richiesta.",
    choose: "Selezionare un messaggio della sessione web per vedere a chi arriva.",
    scene: "La sessione web invia messaggi al master, posto in alto. Il master può comunicare con chi decide, aggiornare il registro e scrivere alle altre sessioni. Nessuna linea collega direttamente due sessioni fra loro.",
    you: "Tu",
    master: "master",
    record: "registro",
    never: "mai direttamente",
    messages: {
      question: { says: "Va rinominata anche l’intestazione dell’export?", then: "Se può, il master risponde da solo. Altrimenti unisce la domanda a quelle delle altre sessioni, così basta una sola risposta." },
      "out-of-scope": { says: "L’elenco richiede account_name, che api non restituisce.", then: "La sessione web non tocca api: il master inoltra la richiesta alla sessione che ci lavora." },
      pr: { says: "Moduli ed etichette, pull request 12.", then: "L’indirizzo viene salvato nel registro. Un messaggio di una sessione non vale mai come approvazione: approva solo la persona." },
      done: { says: "Unita, controlli superati.", then: "La sessione viene segnata come chiusa nel registro. Il pannello mostra quelle ancora attive." },
      abandoned: { says: "La libreria dei moduli è bloccata fino a gennaio.", then: "Il motivo viene salvato nel registro e il master lo segnala." },
    },
  },
  frame: {
    title: "Lo stato delle sessioni a colpo d’occhio",
    text: "Il master tiene un registro di tutte le sessioni avviate. Il pannello accanto alla chat mostra stato, modello, effort e ultimo messaggio di ciascuna.",
    panel: "Il pannello delle sessioni figlie di session-hub, in forma di testo",
    caption: "Generato dal codice del plugin con i dati dell’esempio.",
    facts: [
      { title: "Ambito definito nel prompt", html: `Ogni sessione riceve il compito, l’unica cartella che può modificare e il nome di chi la guida, e li riceve di nuovo dopo una compattazione. Il limite è una regola scritta nel prompt, <a href="{limits}">non un blocco tecnico</a>.` },
      { title: "Accesso diretto a ogni sessione", html: "Si può entrare in qualsiasi sessione e lavorare di persona. Le istruzioni date lì hanno la precedenza, nei limiti del compito, e la sessione avvisa il master." },
      { title: "Nessun messaggio perso", html: "I messaggi raggiungono il master anche se ha cambiato nome. Quelli non consegnati restano in coda di uscita e il master li legge appena riprende il lavoro." },
      { title: "Negli ambienti già in uso", html: `Le sessioni si aprono affiancate in Herdr o tmux, come workspace in Orca, nell’app desktop o in background: <a href="{hub}">tutti gli ambienti</a>.` },
    ],
  },
  level: {
    title: "Non tutto richiede il modello più grande",
    text: "Di default, un subagent usa lo stesso modello della sessione che lo avvia, qualunque sia il compito. model-router analizza prima l’attività: scende a un modello più economico solo con sicurezza alta, sale a uno più potente già con sicurezza bassa e assegna i lavori rischiosi al livello più affidabile.",
    task: "Attività",
    tasks: {
      "read-search": "Trovare tutte le occorrenze di customer",
      "read-analyze": "Spiegare come l’export genera le righe",
      "edit-mechanical": "Rinominare l’etichetta in quaranta pagine",
      "edit-specified": "Aggiungere un test per GET /accounts",
      "review-debug": "Capire perché l’export perde righe",
      "design-open": "Progettare la convivenza fra nomi vecchi e nuovi",
      risky: "Eliminare la vecchia colonna in produzione",
    },
    risky: "segnata come rischiosa",
    session: "Modello della sessione che avvia il subagent",
    confidence: "Sicurezza del judge",
    ticks: { down: "scende da {n}", up: "sale da {n}" },
    dear: "costa di più",
    judge: "judge",
    scene: "Quattro livelli, dal modello più economico al più costoso: haiku, sonnet, opus, fable. La linea entra al livello della sessione, passa dal judge e prosegue sul livello adatto all’attività.",
    printed: "Il subagent avviato, con la riga che compare sotto la chiamata",
    said: {
      down: "La sessione usa {from}. Il subagent scende a {to}, un modello più economico, con effort {effort}.",
      up: "La sessione usa {from}. Il subagent sale a {to}, un modello più potente, con effort {effort}.",
      same: "La sessione usa {from}. Il subagent resta su {to}, con effort {effort}.",
    },
    note: "La risposta del judge è un esempio, ma la scelta del livello è reale: questa pagina esegue le regole del plugin, versione {version}.",
    facts: [
      { title: "Tutte le regole in una pagina", html: `Quattro modelli, quattro livelli di effort e sei tipi di attività raccolti in una sola pagina. Funziona anche senza routing automatico e <a href="{setup}">ogni progetto può definire le proprie eccezioni</a>.` },
      { title: "Priorità alla scelta esplicita", html: "Se un modello viene indicato esplicitamente, rimane invariato; lo stesso vale per il modello fissato nella definizione di un agente." },
      { title: "In caso di errore, nessuna modifica", html: "Se il judge va in errore, supera gli 8 secondi o restituisce una risposta illeggibile, l’avvio prosegue senza modifiche." },
    ],
  },
  measure: {
    title: "Verifica se il modello scelto ha funzionato",
    text: "Non c’è nulla da compilare. Per trenta minuti dopo ogni resoconto il plugin osserva l’esito del lavoro consegnato: se bisogna rifarlo, non conta come successo al primo tentativo.",
    choose: "Una volta consegnato il lavoro, che cosa succede?",
    events: {
      stands: { name: "Nessuna modifica, va bene così", outcome: "Successo al primo tentativo" },
      fix: { name: "Arriva una richiesta di correzione", outcome: "Rilavorazione" },
      edit: { name: "La sessione riscrive il file", outcome: "Rilavorazione" },
      stop: { name: "Termina con un errore", outcome: "Fallimento" },
    },
    scene: "La linea parte dal resoconto del subagent e avanza per trenta minuti fino all’esito. Se il lavoro va rifatto, la linea torna su sé stessa prima di proseguire.",
    report: "resoconto",
    closes: "30 minuti dopo",
    figures: { fpy: "successo al primo tentativo", rework: "rilavorazione", cost: "costo per successo" },
    sample: "Questa attività insieme ad altre diciannove (dati di esempio).",
    verdictTitle: "Un verdetto solo con dati sufficienti",
    verdictHtml: `La vista Savings confronta ogni attività con il costo che avrebbe avuto usando il modello della sessione. Mostra “pays off” (conviene) o “costs more” (costa di più) solo a partire da 100 attività; sotto questa soglia indica “not proven” (non dimostrato). <a href="{savings}">Come si arriva al verdetto</a>`,
  },
  ways: {
    title: "Da una persona sola a un team intero",
    text: "Lo stesso schema funziona su scale diverse: quattro scenari con repository, ruoli e ambiti differenti.",
    list: [
      { path: "scenarios/#double-hat", title: "Due ruoli", text: "Una sessione prepara l’analisi mentre un’altra realizza il prototipo." },
      { path: "scenarios/#three-hats", title: "Sviluppo, analisi, design", text: "Una persona guida tre sessioni e interviene dove serve il suo giudizio." },
      { path: "scenarios/#pair", title: "Due coppie", text: "Due colleghi lavorano ciascuno con un agente, mentre un master inoltra a uno ciò che gli serve dall’altro." },
      { path: "scenarios/#team", title: "Team di prodotto", text: "Il Product Manager prende le decisioni nel master, mentre analisi, prototipo e prodotto procedono in parallelo." },
    ],
  },
  start: {
    title: "Un plugin solo, o entrambi",
    text: "I due plugin si installano e funzionano anche indipendentemente. Il marketplace si aggiunge una volta sola.",
    market: "Prima il marketplace",
    then: "Poi uno dei due, o entrambi",
    plugins: {
      "session-hub": { gives: "Una sessione per ogni repository e un unico punto per prendere le decisioni.", say: "Nella cartella che contiene i repository, basta scrivere", sentence: "set up session-hub for this hub", with: "Con model-router ogni nuova sessione riceve il modello adatto al compito; senza, usa quello del master.", docs: "Documentazione di session-hub" },
      "model-router": { gives: "Il modello adatto a ogni attività e i dati per verificarne l’esito.", say: "Si lavora come sempre, poi si controllano i risultati", sentence: "/model-router", with: "Funziona in qualunque progetto, con o senza hub.", docs: "Documentazione di model-router" },
    },
    leaves: [
      { title: "I repository restano puliti", text: "Registro e misure vengono salvati nella cartella di configurazione di Claude Code. Nei repository non viene scritto nulla, tranne la sezione approvata durante il setup." },
      { title: "I dati restano in locale", text: "Nessuna telemetria. L’unica chiamata aggiuntiva è quella del judge, eseguita attraverso la sessione in uso e a suo carico." },
    ],
    needsHtml: `Claude Code 2.1.329 o successivo con le mod attive e Node, su macOS o Linux. Senza mod le skill funzionano comunque: <a href="{requirements}">che cosa cambia</a>.`,
    quickstart: "Segui la guida rapida",
  },
};

export const HOME: Readonly<Record<Lang, HomeText>> = { en: EN, it: IT };
