import type { CustomQuiz } from "../types";

/**
 * Few-shot Prompting (llm-08): 15 hand-written questions in 3 sets of 5.
 * Sources: the site's Few-shot Prompting concept and deep dive, Anthropic Claude Docs (Multishot prompting),
 * Brown et al., 2020 (Language Models are Few-Shot Learners, arXiv:2005.14165).
 * `correctAnswer` is 0-based: 0 = A, 1 = B, 2 = C, 3 = D.
 */
const quiz: CustomQuiz = [
  [
    {
      prompt: "When you add three worked examples to a prompt and the model follows their pattern, what happens to the model's weights?",
      options: [
        "They are updated slightly for your account, so later requests improve too",
        "Nothing: the examples steer only this request through in-context learning",
        "They are frozen for the session, and the examples train a hidden adapter",
        "They are averaged with the examples' embeddings for the rest of the day",
      ],
      correctAnswer: 1,
      explanation:
        "In-context learning needs no training: the examples sit in the input and make a matching continuation most plausible, for this call only.",
    },
    {
      prompt:
        "A zero-shot ticket router should use the labels billing, bug, account and other, but it keeps inventing labels such as 'technical' and writing long reasons. What fixes this most directly?",
      options: [
        "Raising the temperature so the model explores the permitted labels more evenly",
        "Removing the label list from the prompt so the model is not confused by it",
        "Adding a few examples that show the exact labels and the short reason format",
        "Asking the model to think step by step before choosing any of the labels",
      ],
      correctAnswer: 2,
      explanation: "Examples show the label set and the output shape instead of describing them, which fixes both invented labels and verbose reasons.",
    },
    {
      prompt:
        "A helper loops over examples, appending {role: 'user', content: text} then {role: 'assistant', content: answer} for each, and finally appends the real ticket as a user message. What does this build?",
      options: [
        "A fake chat history where each example looks like a previous turn the model answered",
        "A batch request that the API answers in parallel, one reply for each example",
        "A system prompt that the API extracts from the assistant turns automatically",
        "A fine-tuning dataset that the API trains on before answering the final ticket",
      ],
      correctAnswer: 0,
      explanation:
        "Presenting examples as prior user/assistant turns is a common few-shot style; the model then continues with an answer in the same form.",
    },
    {
      prompt:
        "Every example output in your prompt happens to be exactly one short sentence. Real inputs sometimes need a longer answer, but the model always replies in one sentence. Why?",
      options: [
        "The model's max_tokens is computed from the length of the example outputs",
        "Short examples lower the temperature, which makes every answer shorter",
        "Few-shot prompts disable long outputs to keep input and output balanced",
        "The model copies every pattern in the examples, including accidental ones",
      ],
      correctAnswer: 3,
      explanation:
        "The model cannot tell intended features from accidental ones, so uniform length becomes part of the pattern; vary surface features on purpose.",
    },
    {
      prompt: "Why should a set of few-shot examples deliberately include one hard or borderline case?",
      options: [
        "It shows how to resolve ambiguity, which instructions describe poorly",
        "Hard cases increase the model's confidence scores on all easy inputs",
        "The API rejects prompts whose examples are all of similar difficulty",
        "Borderline cases lower the token count because they are usually short",
      ],
      correctAnswer: 0,
      explanation:
        "A tricky example, such as a login problem that mentions an invoice, demonstrates the decision boundary far more precisely than a paragraph of rules.",
    },
  ],
  [
    {
      prompt:
        "Your prompt includes 4 examples of about 150 tokens each and runs 100,000 times a day. Without caching, how many extra input tokens per day do the examples add?",
      options: ["600,000", "6 million", "60 million", "600 million"],
      correctAnswer: 2,
      explanation: "4 × 150 = 600 tokens per call; 600 × 100,000 = 60,000,000 extra input tokens per day.",
    },
    {
      prompt: "Your few-shot examples never change between requests. How can you cut their cost the most?",
      options: [
        "Move them to the end of the user message, where input tokens are billed less",
        "Place them in a stable prefix such as the system prompt and use prompt caching",
        "Send them only on every tenth request, since the model remembers them between calls",
        "Compress them into one example, since the model only reads the first anyway",
      ],
      correctAnswer: 1,
      explanation:
        "A byte-identical prefix can be read from the cache at a fraction of the input price; the API is stateless, so it does not remember examples between calls.",
    },
    {
      prompt:
        "You have 2,000 labelled examples and pick the 4 most similar to each input via embeddings at request time. What is the main trade-off of this dynamic few-shot approach?",
      options: [
        "More relevant examples, but the changing prefix weakens prompt caching",
        "Lower cost per call, but the model can no longer follow the output format",
        "Better caching, but the examples are less relevant to the current input",
        "No extra tokens at all, but the embeddings must be rebuilt on every call",
      ],
      correctAnswer: 0,
      explanation:
        "Retrieval picks closer demonstrations without a giant prompt, but since the examples differ per request, the cached prefix ends earlier.",
    },
    {
      prompt: "After adding a 30th example, a classification prompt is finally stable. What does needing so many examples usually signal?",
      options: [
        "The model needs a higher temperature to use the examples it already has",
        "The examples should be moved into the user turn to be weighted more highly",
        "The task may need fine-tuning or splitting into simpler steps instead",
        "Thirty examples is the recommended minimum for any production prompt",
      ],
      correctAnswer: 2,
      explanation:
        "Returns diminish after a handful of good examples; needing dozens suggests the task is too complex or too specialised for prompting alone.",
    },
    {
      prompt: "When using few-shot prompting with a dedicated reasoning model, what is the recommended way to use examples?",
      options: [
        "Include long hand-written reasoning traces so it copies your exact method",
        "Avoid examples entirely, because reasoning models ignore them completely",
        "Put the examples in the thinking budget field instead of in the messages",
        "Show the shape of the final answer, and let the model plan its own reasoning",
      ],
      correctAnswer: 3,
      explanation:
        "Format examples still help, but long scripted reasoning can constrain how a reasoning model thinks; show the output shape and state the goal.",
    },
  ],
  [
    {
      prompt:
        "A sentiment prompt has three 'positive' examples and one 'negative'. On ambiguous reviews the model answers 'positive' far too often. What is the likely cause?",
      options: [
        "Positive words get fewer tokens, so the model prefers them on cost grounds",
        "The examples are unbalanced, which biases output toward the majority label",
        "The negative example was too short to be read by the attention layers",
        "Sentiment tasks always skew positive regardless of the examples given",
      ],
      correctAnswer: 1,
      explanation:
        "The model treats label frequency in the examples as a signal; balance the labels and order them so no single label dominates.",
    },
    {
      prompt:
        "Your extraction examples all write dates as DD/MM/YYYY, except one that accidentally uses MM/DD/YYYY. Some outputs now come back in MM/DD/YYYY. What does this show?",
      options: [
        "The model averaged both formats and picked the one with fewer tokens",
        "The date parser in the API normalises formats based on the user's locale",
        "Few-shot prompting only works for labels, not for formatted values",
        "Mistakes in examples are reproduced, so every example must be correct",
      ],
      correctAnswer: 3,
      explanation:
        "The model copies whatever the examples show, including errors; review examples like test fixtures and keep formats identical.",
    },
    {
      prompt: "In a few-shot classifier the same label always appears in the last example. What risk does this create?",
      options: [
        "Recency can bias the next answer toward that label",
        "The last example is dropped once the prompt is cached",
        "The model treats the last example as the real input",
        "The label is moved into the system prompt by the API",
      ],
      correctAnswer: 0,
      explanation: "Models are sensitive to order; the label nearest the real input can gain extra weight, so vary or shuffle the order.",
    },
    {
      prompt:
        "Some of your examples show JSON output, others a bullet list, because they were written by different teammates. What will the model most likely do?",
      options: [
        "Always choose JSON, since structured formats are preferred by default",
        "Merge both into one combined format that contains JSON and bullets",
        "Switch formats unpredictably, since the examples set no single pattern",
        "Ask the user which of the two formats they would prefer to receive",
      ],
      correctAnswer: 2,
      explanation:
        "Examples define the expected format; inconsistent examples lead to inconsistent outputs, so keep every example identical in structure.",
    },
    {
      prompt:
        "Examples written by the team are short, tidy sentences. In production, the classifier struggles with long, messy customer emails. What is the best fix for the examples?",
      options: [
        "Shorten every incoming email to one sentence before calling the model",
        "Add more tidy examples, since quantity matters more than realism",
        "Remove the examples so the model is not biased by short inputs",
        "Use realistic, anonymised inputs from real traffic in the examples",
      ],
      correctAnswer: 3,
      explanation: "Examples should look like production inputs; realistic length, noise and wording teach the model to handle what it will actually see.",
    },
  ],
];

export default quiz;
