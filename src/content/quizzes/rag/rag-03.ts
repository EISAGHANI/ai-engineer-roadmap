import type { CustomQuiz } from "../types";

/**
 * Chunking Strategies (rag-03): 15 hand-written questions in 3 sets of 5.
 * Sources: the rag-03 concept card and deep dive, LangChain docs (Text splitters),
 * plus well-established RAG ingestion practice.
 * `correctAnswer` is 0-based: 0 = A, 1 = B, 2 = C, 3 = D.
 */
const quiz: CustomQuiz = [
  [
    {
      prompt: "Why do most chunkers repeat a little text (overlap) between neighbouring chunks?",
      options: [
        "So an idea that straddles a boundary still appears whole in at least one chunk",
        "So every chunk has exactly the same token count, which embedding models require",
        "So the vector index can link neighbouring chunks into one graph during the search",
        "So duplicate chunks score higher and push the most important text to the top",
      ],
      correctAnswer: 0,
      explanation:
        "Without overlap a sentence or definition cut at the border is split across two chunks and matches neither well; a modest overlap keeps it intact somewhere.",
    },
    {
      prompt:
        'A splitter is configured with `chunk_size=800` and `separators=["\\n## ", "\\n\\n", "\\n", ". ", " "]`. What does it do with a 2,000-character section under one heading?',
      options: [
        "It cuts the section at exactly every 800th character, ignoring all separators",
        "It keeps the whole 2,000-character section, because headings are never split",
        "It falls back to paragraph breaks, then lines and sentences, until pieces fit",
        "It drops the text beyond 800 characters, since a heading allows one chunk",
      ],
      correctAnswer: 2,
      explanation:
        "Recursive splitting tries the coarsest separator first and only moves to finer ones (paragraph, line, sentence, word) for pieces that are still too large.",
    },
    {
      prompt: "What is the main cost of making chunks very large, such as 3,000 tokens each?",
      options: [
        "Each chunk loses the definitions and context that surround its key sentences",
        "Answers become spread over many chunks, so the model must stitch them together",
        "The embedding model must be retrained, since it only accepts short passages",
        "Each vector averages many topics, and fewer chunks fit into the LLM's prompt",
      ],
      correctAnswer: 3,
      explanation:
        "Large chunks keep context but blur the embedding into an average and spend more prompt tokens on irrelevant text; the first two options describe chunks that are too small.",
    },
    {
      prompt:
        "A retrieved chunk reads only 'It must be submitted within 14 days.' and users cannot tell what 'it' is. What is the standard fix at ingestion time?",
      options: [
        "Use a larger embedding model so that the pronoun 'it' is resolved automatically",
        "Split along headings and carry the heading path with each chunk and its metadata",
        "Increase the overlap to 90% so that every chunk repeats the previous chunk's text",
        "Strip pronouns from all chunks so that only concrete nouns are left to embed",
      ],
      correctAnswer: 1,
      explanation:
        "Prepending the document title and heading path ('Expenses > Travel claims') makes the chunk self-explanatory, both for matching and for the LLM reading it.",
    },
    {
      prompt:
        "A 10,000-token document is split into 500-token chunks with 100 tokens of overlap (each new chunk starts 400 tokens after the previous one). How many chunks are produced?",
      options: ["20", "25", "17", "50"],
      correctAnswer: 1,
      explanation:
        "Chunks start at 0, 400, …, 9,600; the chunk at 9,600 reaches the end, so there are 9,600 / 400 + 1 = 25 chunks.",
    },
  ],
  [
    {
      prompt: "You are building retrieval over a large Python codebase. Which chunking strategy fits best?",
      options: [
        "Fixed 300-token windows with no overlap, since code has no natural boundaries",
        "One chunk per file, so imports and functions are always retrieved together",
        "One chunk per line, so the retriever can return exactly the matching statement",
        "Split by function or class, so each retrieved chunk is a self-contained unit",
      ],
      correctAnswer: 3,
      explanation:
        "Structure-aware splitting on functions and classes keeps a unit that makes sense on its own; line or window splits cut logic in half, and whole files blur many topics.",
    },
    {
      prompt:
        "A support bot's knowledge base is 400 short FAQ entries, each a question with a 3-sentence answer. How should it be chunked?",
      options: [
        "Treat each FAQ entry as one chunk, because it already is the unit of an answer",
        "Concatenate all entries and split into 800-token windows with 20% overlap",
        "Split each entry into single sentences so every fact gets its own vector",
        "Group entries ten at a time so each chunk has enough context to embed well",
      ],
      correctAnswer: 0,
      explanation:
        "When the source already has a natural self-contained unit, use it; windows would merge unrelated entries and sentences would separate questions from answers.",
    },
    {
      prompt:
        "You want to choose between 300-, 600- and 1,000-token chunks. Which experiment gives a trustworthy answer?",
      options: [
        "Ask the LLM which chunk size it prefers for each document type in the corpus",
        "Pick the size whose chunks get the highest average cosine score on queries",
        "Rebuild the index per size and compare Recall@k on one fixed golden question set",
        "Use 1,000 tokens, since modern context windows make small chunks unnecessary",
      ],
      correctAnswer: 2,
      explanation:
        "Changing only chunk size and measuring Recall@k on the same labelled questions isolates the effect; similarity scores are not comparable across chunkings.",
    },
    {
      prompt:
        "A team sets overlap to 50% of chunk size 'to be safe'. What side effect should they expect?",
      options: [
        "Embeddings become shorter, because overlapping tokens are counted only once",
        "Near-duplicate chunks crowd the top results and the index roughly doubles",
        "Retrieval recall drops to zero, because every chunk now matches every query",
        "The splitter fails, because overlap must be smaller than 20% of the chunk size",
      ],
      correctAnswer: 1,
      explanation:
        "With 50% overlap every token is stored about twice, and adjacent near-identical chunks take several of the top-k slots, pushing out other evidence.",
    },
    {
      prompt:
        "A pricing table is split row by row, and questions like 'What does the Pro plan cost per seat?' return rows with numbers but no column names. What should change?",
      options: [
        "Embed each table cell as its own chunk so every number can be matched exactly",
        "Convert the table into one long sentence with all values separated by commas",
        "Remove tables from the corpus, because embedding models cannot read numbers",
        "Keep the table as one unit, or repeat its header row in every table chunk",
      ],
      correctAnswer: 3,
      explanation:
        "Row-by-row splits separate values from their headers; tables need special handling that keeps headers attached to the values they describe.",
    },
  ],
  [
    {
      prompt:
        "The embedding model's input limit is 512 tokens, but the splitter makes 4,000-character chunks (about 1,000 tokens). Facts near the end of chunks are never found. Why?",
      options: [
        "The splitter drops every second sentence to keep each chunk under the limit",
        "Long chunks get lower cosine scores, so the vector index skips them entirely",
        "The model silently truncates each input, so the tail of each chunk is not embedded",
        "The vector database stores only the first 512 characters of each chunk's text",
      ],
      correctAnswer: 2,
      explanation:
        "Sizing in characters for a token-limited model means text past the limit is cut off before encoding, so it never influences the vector.",
    },
    {
      prompt:
        "After every re-ingestion, the team's labelled eval set breaks because the 'relevant chunk ids' no longer match. What caused this?",
      options: [
        "Chunk ids were generated from list position instead of document id plus content",
        "The embedding model changed its output dimension during the re-ingestion run",
        "The eval labels were stored in a different database from the vector index",
        "Overlap was enabled, so each chunk received two ids during the re-ingestion",
      ],
      correctAnswer: 0,
      explanation:
        "Position-based ids shift whenever anything upstream changes; deriving ids from document id plus a content hash or section path keeps them stable.",
    },
    {
      prompt:
        "Retrieval on two-column annual reports is poor; printed chunks mix sentences from both columns. What is the real problem?",
      options: [
        "The chunk size is too large, so two unrelated topics end up inside each chunk",
        "Parsing broke the reading order before chunking, so the text is scrambled",
        "The embedding model is too small to understand financial vocabulary",
        "Overlap copies text from the neighbouring column into each chunk",
      ],
      correctAnswer: 1,
      explanation:
        "Chunking cannot repair text that was extracted in the wrong order; fix parsing (layout-aware) first instead of blaming the embedding model.",
    },
    {
      prompt:
        "A 300-page handbook is edited weekly, and re-embedding everything each week is slow and costly. Which chunking-pipeline change helps most?",
      options: [
        "Increase chunk size so that the handbook produces fewer chunks to re-embed",
        "Re-embed only the first and last chunks of each section, where edits happen",
        "Switch to fixed-size windows so chunk boundaries never move between versions",
        "Store a content hash per chunk and re-embed only chunks whose hash changed",
      ],
      correctAnswer: 3,
      explanation:
        "Hashing chunk content lets ingestion skip unchanged sections and re-embed only what was edited, while deleting chunks that disappeared.",
    },
    {
      prompt:
        "Questions about a 7-step setup procedure keep getting answers that list only 2 or 3 steps. The chunks are 120 tokens. What is the most likely cause?",
      options: [
        "The LLM's context window is too small to hold a complete procedure",
        "The reranker silently removes steps whose text looks too similar to each other",
        "The chunks are so small that the procedure is spread over several of them",
        "The embedding model cannot encode numbered lists in its vectors at all",
      ],
      correctAnswer: 2,
      explanation:
        "When the answer spans several small chunks, retrieval returns only some of them; keep lists and procedures together or return the parent section.",
    },
  ],
];

export default quiz;
