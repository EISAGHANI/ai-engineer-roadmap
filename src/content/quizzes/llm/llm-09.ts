import type { CustomQuiz } from "../types";

/**
 * Chain of Thought (llm-09): 15 hand-written questions in 3 sets of 5.
 * Sources: the site's Chain of Thought concept and deep dive, Anthropic Claude Docs (Let Claude think),
 * Wei et al., 2022 (Chain-of-Thought Prompting, arXiv:2201.11903), Wang et al., 2022 (Self-Consistency, arXiv:2203.11171).
 * `correctAnswer` is 0-based: 0 = A, 1 = B, 2 = C, 3 = D.
 */
const quiz: CustomQuiz = [
  [
    {
      prompt: "Why does asking a model to write intermediate steps before its answer improve accuracy on multi-step problems?",
      options: [
        "It switches the model into a larger hidden mode with more layers for each token",
        "It lowers the sampling temperature automatically for the rest of the generation",
        "Each written step enters the context, so later tokens build on computed results",
        "It makes the model search the web for each step before it continues to write",
      ],
      correctAnswer: 2,
      explanation:
        "A model does a fixed amount of computation per token; writing steps out gives it more tokens of computation and puts intermediate results in context.",
    },
    {
      prompt:
        "A prompt asks for reasoning in <thinking> tags and the result in <answer> tags; the code then runs re.search(r\"<answer>(.*?)</answer>\", text). Why separate them this way?",
      options: [
        "So the code can read only the final answer while the reasoning goes to logs",
        "So the API bills the thinking section at the cheaper input-token price",
        "So the model skips the reasoning whenever the answer is already obvious",
        "So the reasoning is hidden from the model when it writes the final answer",
      ],
      correctAnswer: 0,
      explanation:
        "Structured CoT keeps a reliable parse target: users and downstream code see the answer, while the reasoning can be logged for debugging.",
    },
    {
      prompt: "What distinguishes 'guided' chain of thought from a plain 'think step by step' instruction?",
      options: [
        "Guided CoT hides the steps from the user, while the plain version shows them",
        "Guided CoT lists the specific steps an expert would follow for this task",
        "Guided CoT uses a reasoning model, while the plain version uses a chat model",
        "Guided CoT requires training data, while the plain version needs none",
      ],
      correctAnswer: 1,
      explanation:
        "Guided CoT spells out the procedure, such as 'list each condition, check each one, then decide', when you know how the task should be approached.",
    },
    {
      prompt: "What is self-consistency, as used with chain of thought on hard, high-value questions?",
      options: [
        "Asking the model to check that its answer matches the system prompt",
        "Re-running the same prompt at temperature 0 until two answers match",
        "Having a second model rewrite the reasoning so it reads consistently",
        "Sampling several reasoning paths and taking the most common final answer",
      ],
      correctAnswer: 3,
      explanation: "Different sampled chains can reach different answers; a majority vote over them is often more accurate than a single chain.",
    },
    {
      prompt: "An extraction schema puts a `reasoning` field before the `answer` field. Why does that order matter?",
      options: [
        "JSON parsers read fields alphabetically, so the order changes nothing",
        "Fields are generated in order, so the model reasons before it commits",
        "The API only validates the first field, so reasoning must come first",
        "Fields placed later are billed at a higher output-token price",
      ],
      correctAnswer: 1,
      explanation:
        "The model writes tokens left to right; if the answer came first, the reasoning could only justify it afterwards, not inform it.",
    },
  ],
  [
    {
      prompt: "Which task is most likely to benefit from chain-of-thought prompting?",
      options: [
        "Fixing the spelling of a single product name in a short heading",
        "Translating a three-word button label from English into French",
        "Checking one employee against five rules involving dates and sums",
        "Returning the opening hours of a shop from a one-line FAQ answer",
      ],
      correctAnswer: 2,
      explanation:
        "CoT pays off on multi-condition, multi-step logic; on simple lookups and rewrites it adds tokens and latency without gain.",
    },
    {
      prompt:
        "Adding CoT to a feature adds about 400 output tokens per call. The feature runs 50,000 times a day and output costs $15 per million tokens. What is the extra daily cost?",
      options: ["$30", "$3,000", "$3", "$300"],
      correctAnswer: 3,
      explanation: "400 × 50,000 = 20,000,000 tokens; 20 × $15 = $300 per day, before any latency cost.",
    },
    {
      prompt:
        "You switch from a standard model to a dedicated reasoning model. Your prompt still contains a 12-step manual reasoning procedure. What is the usual advice?",
      options: [
        "Replace the procedure with the goal, constraints and success criteria",
        "Keep the procedure and add 'think step by step' to reinforce it",
        "Move the procedure into few-shot examples so it is followed exactly",
        "Double the procedure's detail, since reasoning models need more guidance",
      ],
      correctAnswer: 0,
      explanation: "Reasoning models already think internally; detailed step scripts can constrain them, so state what success looks like and let them plan.",
    },
    {
      prompt: "A team adds a plain 'Think step by step' line to a production classifier. Accuracy improves, but the integration breaks. What is the most likely reason?",
      options: [
        "Step-by-step prompts disable the system prompt for that request",
        "The reply now mixes reasoning and label, so the parser cannot find the label",
        "Reasoning tokens are counted as input, so the context window overflows quickly",
        "The model refuses to classify once it has been asked to reason",
      ],
      correctAnswer: 1,
      explanation:
        "Basic CoT output is free text that is hard to parse; structure it with separate reasoning and answer tags or fields.",
    },
    {
      prompt: "Besides accuracy, what practical benefit does logging the chain of thought give an engineering team?",
      options: [
        "It acts as a legally valid audit record of why each decision was made",
        "It lets you replay the request later without calling the model again",
        "It gives an inspectable trail for debugging why answers go wrong",
        "It reduces costs, because logged reasoning is reused as a cache",
      ],
      correctAnswer: 2,
      explanation:
        "Reasoning traces are a useful debugging signal; they are not a guaranteed record of the real cause, so they are not an audit trail.",
    },
  ],
  [
    {
      prompt:
        "A loan-decision feature shows customers the model's chain of thought as the official explanation for each decision. What is the core problem?",
      options: [
        "Chains of thought are always longer than the context window allows",
        "Customers cannot read tagged text, so the explanation is unusable",
        "Written reasoning may not reflect what actually drove the answer",
        "The reasoning is generated after the answer, so it is always wrong",
      ],
      correctAnswer: 2,
      explanation:
        "Studies show stated reasoning can differ from the real cause; base explanations on verifiable data such as the policy sections and records used.",
    },
    {
      prompt: "Why should raw reasoning not be streamed straight to end users?",
      options: [
        "It can include wrong turns, half-formed ideas or quoted internal data",
        "It is encrypted by the provider, so users would only see random symbols",
        "It is billed again every time it is displayed in a user's browser",
        "It always repeats the final answer, so users would read everything twice",
      ],
      correctAnswer: 0,
      explanation:
        "Show users the final answer, optionally with a cleaned-up explanation, and keep raw reasoning in access-controlled logs.",
    },
    {
      prompt:
        "Code runs m = re.search(r\"<answer>\\s*(ELIGIBLE|NOT_ELIGIBLE|NEED_INFO)\\s*</answer>\", text) and raises an error if m is None. Why is that check important?",
      options: [
        "The regex is slow, so the error stops it from running on long replies",
        "The model may omit or garble the tag, and a guess must not pass as a result",
        "NEED_INFO answers are invalid and must always be rejected by the code",
        "Python's re module returns None for any reply that contains reasoning",
      ],
      correctAnswer: 1,
      explanation: "Generation is not guaranteed to follow the format; failing loudly lets you retry or escalate instead of acting on a misread answer.",
    },
    {
      prompt: "A prompt says 'Give your final answer first, then explain your reasoning.' Why does this usually lose most of CoT's accuracy benefit?",
      options: [
        "Explanations written after an answer are billed at a higher rate",
        "The model ignores any instruction that mentions the word reasoning",
        "Answers placed first are truncated by the API to a single token",
        "The answer is generated before the steps, so they cannot inform it",
      ],
      correctAnswer: 3,
      explanation: "Generation is left to right; reasoning written after the answer can only rationalise it, not help compute it.",
    },
    {
      prompt:
        "A team adds 'think step by step' to an autocomplete feature that suggests the next few words. Users complain it feels sluggish. What went wrong?",
      options: [
        "Autocomplete needs a reasoning model, and CoT is not allowed on chat models",
        "Step-by-step prompts make the tokenizer slower on short inputs",
        "The added instruction pushed the user's text out of the context window",
        "CoT adds output tokens and delay on a latency-critical, simple task",
      ],
      correctAnswer: 3,
      explanation: "Reasoning tokens must be generated before the answer; on short, latency-critical tasks they cost time without improving quality.",
    },
  ],
];

export default quiz;
