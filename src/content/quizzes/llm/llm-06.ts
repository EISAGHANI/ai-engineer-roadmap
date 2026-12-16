import type { CustomQuiz } from "../types";

/**
 * Temperature and Top-p (llm-06): 15 hand-written questions in 3 sets of 5.
 * Sources: the site's Temperature and Top-p concept and deep dive, Hugging Face blog (How to generate text),
 * Holtzman et al., 2019 (The Curious Case of Neural Text Degeneration, nucleus sampling, arXiv:1904.09751).
 * `correctAnswer` is 0-based: 0 = A, 1 = B, 2 = C, 3 = D.
 */
const quiz: CustomQuiz = [
  [
    {
      prompt: "How does a temperature below 1 change the model's next-token distribution?",
      options: [
        "It removes every token whose probability falls below the chosen temperature value",
        "It divides the logits by T before softmax, widening the gaps so the top token dominates",
        "It multiplies the probabilities by T after softmax, so all of them shrink by the same factor",
        "It retrains the final layer for that request so that rare tokens get lower logits",
      ],
      correctAnswer: 1,
      explanation:
        "Dividing logits by T < 1 stretches the differences between them, so after softmax the most likely token gets an even larger share.",
    },
    {
      prompt: "What does top-p (nucleus) sampling with p = 0.9 do at each generation step?",
      options: [
        "It keeps the 90 most likely tokens and samples uniformly among all of them",
        "It picks the top token 90% of the time and a random token otherwise",
        "It samples from the smallest set of top tokens whose probabilities sum to at least 0.9",
        "It drops every token whose probability is below 0.9 and then samples from what remains",
      ],
      correctAnswer: 2,
      explanation:
        "Tokens are sorted by probability and the shortest prefix reaching 0.9 cumulative probability is kept, renormalised and sampled; the tail is cut off.",
    },
    {
      prompt:
        "After softmax the next-token probabilities are: mat 53%, sofa 21%, floor 16%, roof 9%, moon 2%. With top-p = 0.8, which tokens can be sampled?",
      options: ["mat only", "mat and sofa", "mat, sofa, floor and roof", "mat, sofa and floor"],
      correctAnswer: 3,
      explanation:
        "Cumulative sums are 53%, 74%, 90%. The smallest set reaching 80% is mat, sofa and floor; roof and moon are removed before sampling.",
    },
    {
      prompt: "What does setting temperature to 0 usually mean in an LLM API?",
      options: [
        "Greedy decoding: the single most likely token is chosen at every step",
        "Uniform sampling: every token in the vocabulary is equally likely to be picked",
        "The model refuses to answer unless it is fully certain of every token",
        "Top-p is switched off, but tokens are still drawn at random from the full list",
      ],
      correctAnswer: 0,
      explanation: "As T approaches 0 the distribution collapses onto the highest logit, so APIs treat 0 as always picking the top token.",
    },
    {
      prompt: "Which statement about what temperature and top-p change is correct?",
      options: [
        "They change how many transformer layers run, trading quality against speed",
        "They change the model's weights for the session, which is why answers drift",
        "They change which documents the model retrieves before it starts generating text",
        "They change only how a token is drawn from logits the model already computed",
      ],
      correctAnswer: 3,
      explanation:
        "Sampling parameters act after the forward pass; the model's computation and knowledge are the same, only the choice among its candidates differs.",
    },
  ],
  [
    {
      prompt: "You are building a pipeline that extracts invoice numbers and dates into JSON. Which temperature setting is a sensible starting point?",
      options: [
        "0 to 0.2, because you want the most likely answer every time",
        "0.7 to 1.0, because variety helps the model find the right field",
        "Above 1.0, so the model explores more spellings of the field names",
        "Exactly 0.5, because extraction needs a balance of focus and variety",
      ],
      correctAnswer: 0,
      explanation:
        "Extraction, classification and structured output want the single most likely answer; low temperature reduces random deviations that break parsing.",
    },
    {
      prompt: "A code assistant samples five candidate solutions, runs the unit tests and keeps one that passes. Why does it sample them at a moderate-to-high temperature?",
      options: [
        "Higher temperature makes each candidate more accurate than greedy decoding",
        "Higher temperature lowers the cost per token, so five samples cost like one",
        "Diverse candidates make it likelier that at least one passes the tests",
        "Higher temperature is required whenever more than one sample is requested",
      ],
      correctAnswer: 2,
      explanation:
        "At temperature 0 the five samples would be nearly identical; diversity is what makes generate-and-verify useful.",
    },
    {
      prompt:
        "Two candidate tokens have logits 2.0 and 1.0 (ignore all others). At T = 1 the top token has about 73% probability. Roughly what is its probability at T = 0.5?",
      options: ["62%", "88%", "73%", "50%"],
      correctAnswer: 1,
      explanation:
        "At T = 0.5 the logits become 4.0 and 2.0, so p = 1 / (1 + e⁻²) ≈ 0.88; halving T doubled the gap and sharpened the distribution.",
    },
    {
      prompt: "Why do most providers recommend adjusting either temperature or top-p, but not both at once?",
      options: [
        "Setting both doubles the token cost, because sampling then runs twice",
        "The two knobs interact, so tuning both makes the effect hard to reason about",
        "Top-p is ignored whenever temperature is set, so the second value is wasted",
        "Changing both disables streaming, since tokens must be re-ranked at the end",
      ],
      correctAnswer: 1,
      explanation:
        "Temperature reshapes the distribution and top-p then truncates it; changing both confounds the result, and some APIs reject requests that set both.",
    },
    {
      prompt: "A chat app's 'Regenerate' button sends the exact same prompt again and gets a different answer. What makes that possible?",
      options: [
        "The app silently edits the prompt so that the model cannot repeat itself",
        "The provider routes the retry to a different model version on purpose",
        "The KV cache is cleared, and an empty cache changes the model's weights",
        "Sampling with temperature above 0 draws a new random choice at each step",
      ],
      correctAnswer: 3,
      explanation:
        "Because tokens are sampled from a distribution, the same prompt yields a different draw; regenerating relies on that randomness.",
    },
  ],
  [
    {
      prompt:
        "A regression test calls the model at temperature 0 and compares the reply to a stored string. It fails now and then with slightly different wording. What is the most likely reason?",
      options: [
        "Temperature 0 is clamped to 0.7 by every provider, so randomness is unavoidable",
        "Batching, hardware and floating-point effects can still change the top token",
        "The tokenizer shuffles token ids per request, so identical text decodes differently",
        "The test should use temperature 1, which is the only fully deterministic setting",
      ],
      correctAnswer: 1,
      explanation:
        "Temperature 0 is close to deterministic, not guaranteed; tests should check properties of the answer rather than exact strings.",
    },
    {
      prompt: "A model keeps giving the same wrong answer to a factual question. A teammate suggests raising the temperature. Why is this a poor fix?",
      options: [
        "Higher temperature makes the model refuse factual questions it cannot verify",
        "Higher temperature only affects the first token, so the answer stays the same",
        "It just lets less likely tokens through, which are usually worse, not more correct",
        "Higher temperature is billed as reasoning tokens, so it triples the request cost",
      ],
      correctAnswer: 2,
      explanation:
        "Temperature does not add knowledge; fix wrong facts with grounding, better prompts or a better model, not by sampling unlikely tokens.",
    },
    {
      prompt: "A JSON-producing endpoint runs at temperature 1.0 and its parser fails on a few percent of replies. What is the first thing to change?",
      options: [
        "Lower the temperature and use structured outputs so replies follow the schema",
        "Raise top-p to 1.0 so the model can reach the rare closing-bracket tokens",
        "Raise the temperature further so the model tries more valid JSON layouts",
        "Retry each request three times and keep the longest reply that comes back",
      ],
      correctAnswer: 0,
      explanation:
        "High temperature lets low-probability tokens break syntax; low temperature plus schema-constrained output is the reliable combination.",
    },
    {
      prompt: "You need reproducible evaluation runs for a feature that uses a hosted LLM. Which practice helps most?",
      options: [
        "Set temperature to 0 and assume identical inputs always give identical outputs",
        "Use the provider's latest model alias so the evaluation uses the newest weights",
        "Raise top-k to the full vocabulary so every run explores the same token space",
        "Pin the model version, log inputs and outputs, and assert answer properties",
      ],
      correctAnswer: 3,
      explanation:
        "Sampling alone cannot guarantee reproducibility; pinning versions and checking properties (fields present, facts cited) gives stable, meaningful evals.",
    },
    {
      prompt:
        "After switching a feature to a reasoning model, requests that set temperature = 0.2 start failing or the setting seems ignored. What is the likely cause?",
      options: [
        "Reasoning models need temperature above 1.0 to leave room for thinking",
        "Temperature must be passed inside the system prompt for reasoning models",
        "Some reasoning models fix or ignore sampling parameters set by the caller",
        "Reasoning models only accept top-k, so temperature is converted to top-k",
      ],
      correctAnswer: 2,
      explanation:
        "Some reasoning models do not accept custom temperature values; check the model's docs and remove or adjust the parameter.",
    },
  ],
];

export default quiz;
