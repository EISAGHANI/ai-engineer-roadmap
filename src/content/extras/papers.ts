import type { Bilingual } from "./types";

/**
 * Classic papers, in reading order. Each one explains where an idea on this site
 * comes from. Several cover how models are trained (pretraining, scaling,
 * instruction tuning with human feedback), which the roadmap itself leaves out.
 */
export interface Paper {
  id: string;
  title: string;
  authors: string;
  year: number;
  url: string;
  /** What the paper changed, in plain words. */
  idea: Bilingual;
  /** What to look at first when reading it. */
  readFirst: Bilingual;
  concepts: string[];
  /** Grouping on the page. */
  part: "foundations" | "training" | "using" | "serving";
}

export const paperParts: Record<Paper["part"], { title: Bilingual; intro: Bilingual }> = {
  foundations: {
    title: { en: "How the model works", de: "Wie das Modell funktioniert" },
    intro: {
      en: "The architecture behind every model you call through an API.",
      de: "Die Architektur hinter jedem Modell, das du über eine API aufrufst.",
    },
  },
  training: {
    title: { en: "How models are trained", de: "Wie Modelle trainiert werden" },
    intro: {
      en: "A model is built in two stages. Pretraining teaches it language by predicting the next token on huge amounts of text. Post-training (instruction tuning and human feedback) turns that text predictor into an assistant that follows instructions. These papers explain both stages and how big a model and its data should be.",
      de: "Ein Modell entsteht in zwei Stufen. Im Pretraining lernt es Sprache, indem es auf riesigen Textmengen das nächste Token vorhersagt. Im Post-Training (Instruction Tuning und menschliches Feedback) wird aus diesem Textvorhersager ein Assistent, der Anweisungen befolgt. Diese Paper erklären beide Stufen und wie groß Modell und Daten sein sollten.",
    },
  },
  using: {
    title: { en: "How to use models well", de: "Wie man Modelle gut einsetzt" },
    intro: {
      en: "Where prompting techniques, retrieval, agents and cheap fine-tuning come from.",
      de: "Woher Prompting-Techniken, Retrieval, Agenten und günstiges Fine-Tuning kommen.",
    },
  },
  serving: {
    title: { en: "How to serve them", de: "Wie man sie betreibt" },
    intro: {
      en: "What happens on the GPU when you send a request, and where long prompts go wrong.",
      de: "Was auf der GPU passiert, wenn du eine Anfrage schickst, und wo lange Prompts schiefgehen.",
    },
  },
};

export const papers: Paper[] = [
  {
    id: "transformer",
    title: "Attention Is All You Need",
    authors: "Vaswani et al.",
    year: 2017,
    url: "https://arxiv.org/abs/1706.03762",
    idea: {
      en: "Introduced the Transformer: every token looks at every other token through self-attention, with no recurrence, so training runs in parallel. The T in GPT.",
      de: "Führte den Transformer ein: Jedes Token schaut über Self-Attention auf alle anderen Tokens, ohne Rekurrenz, deshalb läuft das Training parallel. Das T in GPT.",
    },
    readFirst: {
      en: "Figure 1 (the architecture) and section 3.2 on attention.",
      de: "Abbildung 1 (die Architektur) und Abschnitt 3.2 zur Attention.",
    },
    concepts: ["llm-02", "llm-03", "llm-01"],
    part: "foundations",
  },
  {
    id: "gpt3",
    title: "Language Models are Few-Shot Learners",
    authors: "Brown et al.",
    year: 2020,
    url: "https://arxiv.org/abs/2005.14165",
    idea: {
      en: "GPT-3 showed that a large enough pretrained model can do new tasks from a few examples in the prompt, without any fine-tuning. This is where few-shot prompting comes from.",
      de: "GPT-3 zeigte, dass ein ausreichend großes vortrainiertes Modell neue Aufgaben aus wenigen Beispielen im Prompt lösen kann, ganz ohne Fine-Tuning. Daher kommt Few-Shot-Prompting.",
    },
    readFirst: {
      en: "Figure 2.1 (zero-, one- and few-shot) and the abstract.",
      de: "Abbildung 2.1 (Zero-, One- und Few-Shot) und das Abstract.",
    },
    concepts: ["llm-08", "llm-04", "llm-02"],
    part: "training",
  },
  {
    id: "scaling-laws",
    title: "Scaling Laws for Neural Language Models",
    authors: "Kaplan et al.",
    year: 2020,
    url: "https://arxiv.org/abs/2001.08361",
    idea: {
      en: "Showed that a model's loss falls predictably as you add parameters, data and compute. This is why labs could plan ever larger training runs.",
      de: "Zeigte, dass der Fehler eines Modells vorhersagbar sinkt, wenn Parameter, Daten und Rechenleistung wachsen. Deshalb konnten Labore immer größere Trainingsläufe planen.",
    },
    readFirst: {
      en: "Figure 1: three straight lines on log scales.",
      de: "Abbildung 1: drei gerade Linien auf logarithmischen Achsen.",
    },
    concepts: ["llm-20", "system-design-13"],
    part: "training",
  },
  {
    id: "chinchilla",
    title: "Training Compute-Optimal Large Language Models",
    authors: "Hoffmann et al.",
    year: 2022,
    url: "https://arxiv.org/abs/2203.15556",
    idea: {
      en: "Chinchilla corrected the earlier scaling advice: for a fixed budget, grow data as fast as model size. A 70B model trained on far more data beat much larger models, which is why today's models are trained on trillions of tokens.",
      de: "Chinchilla korrigierte die frühere Empfehlung: Bei festem Budget sollen Daten genauso schnell wachsen wie das Modell. Ein 70B-Modell mit viel mehr Daten schlug deutlich größere Modelle, deshalb werden heutige Modelle mit Billionen Tokens trainiert.",
    },
    readFirst: {
      en: "Figure 1 and Table 3 (the comparison with Gopher).",
      de: "Abbildung 1 und Tabelle 3 (der Vergleich mit Gopher).",
    },
    concepts: ["llm-20", "llm-19", "system-design-13"],
    part: "training",
  },
  {
    id: "instructgpt",
    title: "Training language models to follow instructions with human feedback",
    authors: "Ouyang et al.",
    year: 2022,
    url: "https://arxiv.org/abs/2203.02155",
    idea: {
      en: "InstructGPT: fine-tune on written examples, then train with reinforcement learning from human feedback (RLHF), where people rank answers. People preferred a small tuned model over a 100 times larger untuned one. Every chat model since uses some form of this.",
      de: "InstructGPT: Fine-Tuning auf geschriebenen Beispielen, danach Training mit Reinforcement Learning from Human Feedback (RLHF), bei dem Menschen Antworten in eine Rangfolge bringen. Menschen bevorzugten ein kleines abgestimmtes Modell gegenüber einem 100-mal größeren ohne Abstimmung. Jedes Chat-Modell seitdem nutzt eine Form davon.",
    },
    readFirst: {
      en: "Figure 2: the three steps of supervised fine-tuning, reward model and reinforcement learning.",
      de: "Abbildung 2: die drei Schritte überwachtes Fine-Tuning, Reward-Modell und Reinforcement Learning.",
    },
    concepts: ["llm-07", "evals-04", "evals-13"],
    part: "training",
  },
  {
    id: "chain-of-thought",
    title: "Chain-of-Thought Prompting Elicits Reasoning in Large Language Models",
    authors: "Wei et al.",
    year: 2022,
    url: "https://arxiv.org/abs/2201.11903",
    idea: {
      en: "Showing the model worked examples that reason step by step makes it reason step by step too, and accuracy on maths and logic jumps. Reasoning models build this into training.",
      de: "Zeigt man dem Modell Beispiele, die Schritt für Schritt denken, denkt es ebenfalls Schritt für Schritt, und die Genauigkeit bei Mathe und Logik steigt stark. Reasoning-Modelle bauen das ins Training ein.",
    },
    readFirst: {
      en: "Figure 1: the same question with and without the reasoning steps.",
      de: "Abbildung 1: dieselbe Frage mit und ohne Denkschritte.",
    },
    concepts: ["llm-09", "llm-10", "llm-08"],
    part: "using",
  },
  {
    id: "rag",
    title: "Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks",
    authors: "Lewis et al.",
    year: 2020,
    url: "https://arxiv.org/abs/2005.11401",
    idea: {
      en: "Gave RAG its name: retrieve relevant passages, then generate the answer from them. Knowledge can be updated by changing the documents instead of retraining the model.",
      de: "Gab RAG seinen Namen: passende Textstellen abrufen, dann die Antwort daraus erzeugen. Wissen lässt sich aktualisieren, indem man die Dokumente ändert, statt das Modell neu zu trainieren.",
    },
    readFirst: {
      en: "Figure 1: retriever and generator side by side.",
      de: "Abbildung 1: Retriever und Generator nebeneinander.",
    },
    concepts: ["rag-01", "rag-04", "system-design-18"],
    part: "using",
  },
  {
    id: "react",
    title: "ReAct: Synergizing Reasoning and Acting in Language Models",
    authors: "Yao et al.",
    year: 2022,
    url: "https://arxiv.org/abs/2210.03629",
    idea: {
      en: "Let the model alternate between thinking and acting: a thought, a tool call, an observation, then the next thought. This loop is the core of most agents today.",
      de: "Lässt das Modell zwischen Denken und Handeln wechseln: ein Gedanke, ein Tool-Aufruf, eine Beobachtung, dann der nächste Gedanke. Diese Schleife ist der Kern der meisten Agenten heute.",
    },
    readFirst: {
      en: "Figure 1: the same task solved by reasoning only, acting only, and ReAct.",
      de: "Abbildung 1: dieselbe Aufgabe nur mit Denken, nur mit Handeln und mit ReAct gelöst.",
    },
    concepts: ["agents-03", "agents-02", "agents-01"],
    part: "using",
  },
  {
    id: "lora",
    title: "LoRA: Low-Rank Adaptation of Large Language Models",
    authors: "Hu et al.",
    year: 2021,
    url: "https://arxiv.org/abs/2106.09685",
    idea: {
      en: "Freeze the model and train two small matrices per layer instead. Fine-tuning becomes cheap enough for one GPU, and you can swap adapters for different tasks.",
      de: "Das Modell einfrieren und stattdessen zwei kleine Matrizen pro Schicht trainieren. So wird Fine-Tuning günstig genug für eine GPU, und man kann Adapter für verschiedene Aufgaben austauschen.",
    },
    readFirst: {
      en: "Figure 1: the frozen weights and the two small matrices A and B.",
      de: "Abbildung 1: die eingefrorenen Gewichte und die zwei kleinen Matrizen A und B.",
    },
    concepts: ["llm-16", "llm-17", "system-design-18"],
    part: "using",
  },
  {
    id: "paged-attention",
    title: "Efficient Memory Management for Large Language Model Serving with PagedAttention",
    authors: "Kwon et al.",
    year: 2023,
    url: "https://arxiv.org/abs/2309.06180",
    idea: {
      en: "Stores the KV cache in small pages, like virtual memory in an operating system, so far less GPU memory is wasted and many more requests fit at once. The paper behind vLLM.",
      de: "Speichert den KV-Cache in kleinen Seiten, wie virtuellen Speicher im Betriebssystem. So wird viel weniger GPU-Speicher verschwendet und viel mehr Anfragen passen gleichzeitig. Das Paper hinter vLLM.",
    },
    readFirst: {
      en: "Figure 2 (where memory is wasted) and the block table in section 4.",
      de: "Abbildung 2 (wo Speicher verschwendet wird) und die Block-Tabelle in Abschnitt 4.",
    },
    concepts: ["system-design-11", "system-design-09", "llm-05"],
    part: "serving",
  },
  {
    id: "lost-in-the-middle",
    title: "Lost in the Middle: How Language Models Use Long Contexts",
    authors: "Liu et al.",
    year: 2023,
    url: "https://arxiv.org/abs/2307.03172",
    idea: {
      en: "Models use information at the start and end of a long prompt much better than in the middle. A strong reason to retrieve less and put the most important context first.",
      de: "Modelle nutzen Informationen am Anfang und Ende eines langen Prompts viel besser als in der Mitte. Ein guter Grund, weniger abzurufen und den wichtigsten Kontext nach vorn zu stellen.",
    },
    readFirst: {
      en: "Figure 1: the U-shaped accuracy curve.",
      de: "Abbildung 1: die U-förmige Genauigkeitskurve.",
    },
    concepts: ["llm-04", "system-design-19", "rag-10"],
    part: "serving",
  },
];
