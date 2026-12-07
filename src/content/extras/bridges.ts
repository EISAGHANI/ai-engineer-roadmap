import type { Bilingual } from "./types";

/**
 * "You already know this": links an AI concept to something a software engineer has
 * already used, so the new idea lands on familiar ground.
 *
 * `known` is either another concept on this site (usually from the Backend area)
 * or a plain label for general engineering knowledge ("unit tests", "a while loop").
 * `text` explains, in one or two sentences, what carries over and what is new.
 */
export interface Bridge {
  concept: string;
  known: { concept: string } | { label: Bilingual };
  text: Bilingual;
}

export const bridges: Bridge[] = [
  // LLM
  {
    concept: "llm-07",
    known: { label: { en: "Configuration files", de: "Konfigurationsdateien" } },
    text: {
      en: "A system prompt is the model's config: set once per app, applied to every request. Unlike a config file, the model can still be talked out of it, so you test it like code.",
      de: "Ein System-Prompt ist die Konfiguration des Modells: einmal pro App festgelegt, gilt er für jede Anfrage. Anders als bei einer Konfigurationsdatei kann man das Modell aber herausreden, deshalb testest du ihn wie Code.",
    },
  },
  {
    concept: "llm-11",
    known: { concept: "backend-19" },
    text: {
      en: "Structured outputs are a response schema for the model, the same Pydantic models you already use to validate a request body. The new part: the model fills the fields, so you still validate before you trust them.",
      de: "Structured Outputs sind ein Antwortschema für das Modell, mit denselben Pydantic-Modellen, mit denen du schon Request-Bodies prüfst. Neu ist: Das Modell füllt die Felder, also prüfst du trotzdem, bevor du ihnen vertraust.",
    },
  },
  {
    concept: "llm-12",
    known: { concept: "backend-11" },
    text: {
      en: "Prompt caching is a cache keyed on the start of your prompt. Like Redis, it pays off when the same prefix comes back often, and it has a time to live.",
      de: "Prompt Caching ist ein Cache, dessen Schlüssel der Anfang deines Prompts ist. Wie bei Redis lohnt er sich, wenn derselbe Anfang oft wiederkommt, und er hat eine Lebensdauer.",
    },
  },
  {
    concept: "llm-13",
    known: { label: { en: "Cloud billing per request", de: "Cloud-Abrechnung pro Anfrage" } },
    text: {
      en: "Token pricing works like paying per API call or per GB of egress, except input and output tokens have different prices, and a long prompt costs on every request.",
      de: "Token-Preise funktionieren wie die Abrechnung pro API-Aufruf oder pro GB Traffic, nur kosten Eingabe- und Ausgabe-Tokens unterschiedlich viel, und ein langer Prompt kostet bei jeder Anfrage.",
    },
  },
  {
    concept: "llm-06",
    known: { label: { en: "Random seeds in tests", de: "Zufalls-Seeds in Tests" } },
    text: {
      en: "Temperature controls how random the next token is. At 0 the model is close to deterministic, but not fully, so tests compare meaning or structure, not exact strings.",
      de: "Die Temperatur steuert, wie zufällig das nächste Token ist. Bei 0 ist das Modell fast deterministisch, aber nicht ganz, deshalb vergleichen Tests Bedeutung oder Struktur statt exakter Strings.",
    },
  },
  // RAG
  {
    concept: "rag-01",
    known: { label: { en: "Hash functions", de: "Hashfunktionen" } },
    text: {
      en: "An embedding turns text into a fixed-length list of numbers, like a hash. The difference: similar texts get similar numbers, so you can search by meaning instead of exact match.",
      de: "Ein Embedding macht aus Text eine Zahlenliste fester Länge, ähnlich wie ein Hash. Der Unterschied: Ähnliche Texte bekommen ähnliche Zahlen, so suchst du nach Bedeutung statt nach exaktem Treffer.",
    },
  },
  {
    concept: "rag-04",
    known: { concept: "backend-09" },
    text: {
      en: "A vector database is a database whose main index answers \"which rows are closest to this vector?\" instead of \"which rows equal this value?\". Same trade-offs as any index: faster reads, slower writes, more memory.",
      de: "Eine Vektordatenbank ist eine Datenbank, deren Hauptindex fragt: \"Welche Zeilen liegen diesem Vektor am nächsten?\" statt \"Welche Zeilen haben diesen Wert?\". Die Abwägungen sind dieselben wie bei jedem Index: schnelleres Lesen, langsameres Schreiben, mehr Speicher.",
    },
  },
  {
    concept: "rag-05",
    known: { concept: "backend-08" },
    text: {
      en: "pgvector adds a vector column type and similarity operators to the Postgres you already run, so embeddings live next to your normal tables, joins and transactions.",
      de: "pgvector ergänzt das Postgres, das du schon betreibst, um einen Vektor-Spaltentyp und Ähnlichkeitsoperatoren. So liegen Embeddings neben deinen normalen Tabellen, Joins und Transaktionen.",
    },
  },
  {
    concept: "rag-07",
    known: { label: { en: "SQL WHERE clauses", de: "SQL-WHERE-Bedingungen" } },
    text: {
      en: "Metadata filtering is a WHERE clause on top of a similarity search: only this tenant, only this year, only PDFs. Filter first, then rank by meaning.",
      de: "Metadatenfilter sind eine WHERE-Bedingung über der Ähnlichkeitssuche: nur dieser Mandant, nur dieses Jahr, nur PDFs. Erst filtern, dann nach Bedeutung sortieren.",
    },
  },
  {
    concept: "rag-08",
    known: { label: { en: "Full-text search (Elasticsearch, Postgres)", de: "Volltextsuche (Elasticsearch, Postgres)" } },
    text: {
      en: "BM25 is the ranking behind the full-text search you may have used in Elasticsearch or Postgres. In RAG it catches exact names, codes and IDs that embeddings miss.",
      de: "BM25 ist das Ranking hinter der Volltextsuche, die du vielleicht aus Elasticsearch oder Postgres kennst. Bei RAG findet sie exakte Namen, Codes und IDs, die Embeddings übersehen.",
    },
  },
  {
    concept: "rag-18",
    known: { label: { en: "Search, then show results", de: "Suchen, dann Ergebnisse anzeigen" } },
    text: {
      en: "Basic RAG is search plus a model that writes the answer from the results. Agentic RAG lets the model decide to search again with a better query, like a developer refining a search.",
      de: "Einfaches RAG ist eine Suche plus ein Modell, das aus den Treffern die Antwort schreibt. Bei Agentic RAG entscheidet das Modell selbst, ob es mit einer besseren Anfrage noch einmal sucht, wie ein Entwickler, der seine Suche verfeinert.",
    },
  },
  {
    concept: "rag-10",
    known: { concept: "backend-18" },
    text: {
      en: "Retrieving the top k chunks is pagination of a ranked list: you only ever show the first page to the model, so ranking quality matters more than the total number of hits.",
      de: "Die Top-k-Chunks zu holen ist Pagination einer sortierten Liste: Das Modell sieht nur die erste Seite, deshalb zählt die Qualität der Reihenfolge mehr als die Gesamtzahl der Treffer.",
    },
  },
  // Agents
  {
    concept: "agents-01",
    known: { concept: "backend-01" },
    text: {
      en: "Tool calling is the model calling your API. You publish a function name, a description and a JSON schema for the arguments, like an endpoint contract. The model sends the request; your code runs it.",
      de: "Tool Calling heißt: Das Modell ruft deine API auf. Du veröffentlichst Funktionsname, Beschreibung und ein JSON-Schema für die Argumente, wie einen Endpunkt-Vertrag. Das Modell schickt die Anfrage, dein Code führt sie aus.",
    },
  },
  {
    concept: "agents-02",
    known: { label: { en: "A while loop", de: "Eine while-Schleife" } },
    text: {
      en: "An agent is a while loop: call the model, run the tool it asked for, append the result, repeat until it answers. What is new is who decides the next step: the model, not your if statements.",
      de: "Ein Agent ist eine while-Schleife: Modell aufrufen, gewünschtes Tool ausführen, Ergebnis anhängen, wiederholen, bis es antwortet. Neu ist, wer den nächsten Schritt entscheidet: das Modell, nicht deine if-Abfragen.",
    },
  },
  {
    concept: "agents-06",
    known: { label: { en: "Session state", de: "Session-State" } },
    text: {
      en: "Short-term memory is the conversation so far, sent with every request, like session state. It grows each turn, so you trim or summarise it before it overflows.",
      de: "Das Kurzzeitgedächtnis ist der bisherige Verlauf, der bei jeder Anfrage mitgeschickt wird, wie Session-State. Er wächst mit jeder Runde, also kürzt oder fasst du ihn zusammen, bevor er überläuft.",
    },
  },
  {
    concept: "agents-08",
    known: { concept: "backend-01" },
    text: {
      en: "An MCP server is an API built for models: it lists its tools and resources in a standard format, so any MCP client can use it without custom glue code.",
      de: "Ein MCP-Server ist eine API für Modelle: Er listet seine Tools und Ressourcen in einem Standardformat, sodass jeder MCP-Client sie ohne eigenen Glue-Code nutzen kann.",
    },
  },
  {
    concept: "agents-12",
    known: { concept: "backend-12" },
    text: {
      en: "Orchestrator and workers is a job queue where the dispatcher is a model: it splits the task, workers run in parallel, and the results come back to be merged.",
      de: "Orchestrator und Worker sind eine Job-Queue, deren Verteiler ein Modell ist: Es teilt die Aufgabe auf, Worker laufen parallel, und die Ergebnisse kommen zum Zusammenführen zurück.",
    },
  },
  {
    concept: "agents-15",
    known: { concept: "backend-10" },
    text: {
      en: "Checkpoints save the agent's state after each step, like committing a transaction. If a step fails or a human must approve, you resume from the last checkpoint instead of starting over.",
      de: "Checkpoints speichern den Zustand des Agenten nach jedem Schritt, wie ein Commit in einer Transaktion. Scheitert ein Schritt oder muss ein Mensch zustimmen, machst du beim letzten Checkpoint weiter statt von vorn.",
    },
  },
  {
    concept: "agents-19",
    known: { concept: "backend-16" },
    text: {
      en: "Stop conditions are the timeouts and retry limits you put on any loop that calls the network: a maximum number of steps, tokens, time or cost, so the agent can never run forever.",
      de: "Abbruchbedingungen sind die Timeouts und Retry-Grenzen, die du jeder Schleife mit Netzwerkaufrufen gibst: eine Höchstzahl an Schritten, Tokens, Zeit oder Kosten, damit der Agent nie endlos läuft.",
    },
  },
  // Evals
  {
    concept: "evals-01",
    known: { label: { en: "Unit test fixtures", de: "Testdaten für Unit-Tests" } },
    text: {
      en: "A golden dataset is your test fixtures: real inputs with the answers you expect. The difference from unit tests: the output changes from run to run, so you score it instead of asserting equality.",
      de: "Ein Golden Dataset sind deine Testdaten: echte Eingaben mit den erwarteten Antworten. Der Unterschied zu Unit-Tests: Die Ausgabe ändert sich von Lauf zu Lauf, also bewertest du sie, statt auf Gleichheit zu prüfen.",
    },
  },
  {
    concept: "evals-02",
    known: { label: { en: "Reading bug reports", de: "Bug-Reports lesen" } },
    text: {
      en: "Error analysis is triage: read 50 to 100 real failures, tag each one, count the tags. The biggest pile is the next thing to fix, exactly like sorting a bug backlog.",
      de: "Fehleranalyse ist Triage: 50 bis 100 echte Fehlschläge lesen, jeden markieren, die Markierungen zählen. Der größte Stapel ist das Nächste, was du behebst, genau wie beim Sortieren eines Bug-Backlogs.",
    },
  },
  {
    concept: "evals-11",
    known: { concept: "deployment-04" },
    text: {
      en: "Regression evals are your test suite in CI, run on every prompt or model change. A score threshold replaces the green or red of unit tests.",
      de: "Regressions-Evals sind deine Testsuite in CI, ausgeführt bei jeder Änderung an Prompt oder Modell. Ein Schwellenwert für den Score ersetzt das Grün oder Rot von Unit-Tests.",
    },
  },
  {
    concept: "evals-15",
    known: { concept: "backend-20" },
    text: {
      en: "A trace is structured logging for one request, with every model call, tool call and retrieval as a nested span, so you can see where a bad answer started.",
      de: "Ein Trace ist strukturiertes Logging für eine Anfrage, mit jedem Modell-, Tool- und Suchaufruf als verschachteltem Span, damit du siehst, wo eine schlechte Antwort angefangen hat.",
    },
  },
  {
    concept: "evals-12",
    known: { concept: "deployment-15" },
    text: {
      en: "A/B testing prompts uses the same feature-flag split you already know: some users get prompt B, and you compare the metrics before rolling it out.",
      de: "A/B-Tests für Prompts nutzen dieselbe Aufteilung per Feature Flag, die du schon kennst: Ein Teil der Nutzer bekommt Prompt B, und du vergleichst die Kennzahlen, bevor du ihn ausrollst.",
    },
  },
  // System design
  {
    concept: "system-design-01",
    known: { concept: "deployment-13" },
    text: {
      en: "Model routing is a load balancer that looks at the request: easy questions go to a small, cheap model, hard ones to a large one.",
      de: "Model Routing ist ein Load Balancer, der sich die Anfrage ansieht: Einfache Fragen gehen an ein kleines, günstiges Modell, schwierige an ein großes.",
    },
  },
  {
    concept: "system-design-02",
    known: { concept: "backend-16" },
    text: {
      en: "Model fallbacks are retries with a different backend: when one provider times out or rate-limits you, the same request goes to a second model.",
      de: "Model Fallbacks sind Retries mit einem anderen Backend: Wenn ein Anbieter in ein Timeout läuft oder dich drosselt, geht dieselbe Anfrage an ein zweites Modell.",
    },
  },
  {
    concept: "system-design-03",
    known: { concept: "backend-11" },
    text: {
      en: "A semantic cache is a Redis cache whose key is the meaning of the question, not its exact text, so \"reset my password\" and \"how do I change my password\" can share one answer.",
      de: "Ein semantischer Cache ist ein Redis-Cache, dessen Schlüssel die Bedeutung der Frage ist, nicht ihr genauer Text. So können \"Passwort zurücksetzen\" und \"Wie ändere ich mein Passwort?\" eine Antwort teilen.",
    },
  },
  {
    concept: "system-design-06",
    known: { concept: "backend-04" },
    text: {
      en: "Streaming responses send tokens as they are generated over the same Server-Sent Events you may already use for live updates.",
      de: "Beim Streaming werden Tokens gesendet, sobald sie entstehen, über dieselben Server-Sent Events, die du vielleicht schon für Live-Updates nutzt.",
    },
  },
  {
    concept: "system-design-15",
    known: { concept: "backend-13" },
    text: {
      en: "Long model jobs, like summarising 500 documents, belong in the background jobs you already know: return a job ID at once and let a worker do the slow part.",
      de: "Lange Modell-Jobs, etwa 500 Dokumente zusammenfassen, gehören in die Hintergrund-Jobs, die du schon kennst: sofort eine Job-ID zurückgeben und einen Worker den langsamen Teil machen lassen.",
    },
  },
  {
    concept: "system-design-16",
    known: { concept: "backend-14" },
    text: {
      en: "Provider rate limits are rate limiting from the other side: now you are the client, so you queue, back off and spread requests over keys or models.",
      de: "Rate Limits der Anbieter sind Rate Limiting von der anderen Seite: Jetzt bist du der Client, also stellst du Anfragen in eine Warteschlange, wartest ab und verteilst sie auf Schlüssel oder Modelle.",
    },
  },
  // Security
  {
    concept: "security-01",
    known: { label: { en: "SQL injection", de: "SQL-Injection" } },
    text: {
      en: "Prompt injection is SQL injection for models: user text gets read as instructions. The hard part is that there is no prepared statement for prompts, so you limit what the model can do instead.",
      de: "Prompt Injection ist SQL-Injection für Modelle: Nutzertext wird als Anweisung gelesen. Schwierig ist, dass es für Prompts kein Prepared Statement gibt, also begrenzt du stattdessen, was das Modell tun kann.",
    },
  },
  {
    concept: "security-06",
    known: { concept: "backend-19" },
    text: {
      en: "Output validation treats the model like an untrusted client: check its JSON against a schema and escape it before it reaches HTML, SQL or a shell.",
      de: "Output Validation behandelt das Modell wie einen nicht vertrauenswürdigen Client: JSON gegen ein Schema prüfen und escapen, bevor es in HTML, SQL oder eine Shell gelangt.",
    },
  },
  {
    concept: "security-09",
    known: { concept: "backend-07" },
    text: {
      en: "Least-privilege tools are OAuth scopes for an agent: give it read-only access unless the task really needs to write, and only to the resources of the current user.",
      de: "Tools mit minimalen Rechten sind OAuth-Scopes für einen Agenten: nur Lesezugriff, außer die Aufgabe muss wirklich schreiben, und nur auf die Ressourcen des aktuellen Nutzers.",
    },
  },
  {
    concept: "security-17",
    known: { concept: "backend-06" },
    text: {
      en: "Access control in RAG is the same authorization check you put on every API route, applied to search results: filter by the user's permissions before chunks reach the prompt.",
      de: "Zugriffskontrolle bei RAG ist dieselbe Berechtigungsprüfung, die jede API-Route hat, angewendet auf Suchergebnisse: nach den Rechten des Nutzers filtern, bevor Chunks im Prompt landen.",
    },
  },
  // Deployment
  {
    concept: "deployment-06",
    known: { concept: "deployment-05" },
    text: {
      en: "An eval gate is one more required job in your GitHub Actions workflow: the pull request cannot merge if the eval score falls below the threshold.",
      de: "Ein Eval-Gate ist ein weiterer Pflicht-Job in deinem GitHub-Actions-Workflow: Der Pull Request lässt sich nicht mergen, wenn der Eval-Score unter die Schwelle fällt.",
    },
  },
  {
    concept: "deployment-16",
    known: { label: { en: "Database migrations", de: "Datenbank-Migrationen" } },
    text: {
      en: "Prompt versioning treats prompts like migrations: each change gets a version, is reviewed, can be rolled back, and you always know which version produced an answer.",
      de: "Prompt-Versionierung behandelt Prompts wie Migrationen: Jede Änderung bekommt eine Version, wird geprüft, lässt sich zurückrollen, und du weißt immer, welche Version eine Antwort erzeugt hat.",
    },
  },
];

/** Bridges for one concept, in file order. */
export function bridgesFor(conceptId: string): Bridge[] {
  return bridges.filter((b) => b.concept === conceptId);
}
