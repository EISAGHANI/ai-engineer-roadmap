import type { CustomQuiz } from "../types";

/**
 * Open vs Closed Models (llm-20): 15 hand-written questions in 3 sets of 5.
 * Sources: the site's Open vs Closed Models concept and deep dive, Ollama and vLLM docs
 * (OpenAI-compatible server), Open Source Initiative (licence definitions). All prices are illustrative givens.
 * `correctAnswer` is 0-based: 0 = A, 1 = B, 2 = C, 3 = D.
 */
const quiz: CustomQuiz = [
  [
    {
      prompt: "A hospital's rules say patient notes must never leave its own data centre. Which option fits that constraint?",
      options: [
        "A closed API model, provided requests are sent over an encrypted connection",
        "A closed API model, as long as the vendor promises not to train on the data",
        "Any model, since patient notes are anonymised by the tokenizer automatically",
        "An open-weight model self-hosted on the hospital's own infrastructure",
      ],
      correctAnswer: 3,
      explanation: "Only self-hosting keeps data fully under your control; closed models are API-only, so data goes to the vendor under their terms.",
    },
    {
      prompt:
        "A GPU server costs $2 per hour and runs 24/7 (720 hours a month). The same workload on a closed API would use 100M input tokens at $1/M and 20M output tokens at $5/M per month. Which is cheaper?",
      options: [
        "Self-hosting, at $200 versus $1,440 for the API",
        "The API, at $200 versus $1,440 for self-hosting",
        "Both cost $1,440, since token prices track GPU prices",
        "Self-hosting, since owned GPUs have no monthly cost",
      ],
      correctAnswer: 1,
      explanation: "GPU: 720 × $2 = $1,440. API: 100 × $1 + 20 × $5 = $200. At this volume idle GPU time dominates; self-hosting pays off only at steady high volume.",
    },
    {
      prompt: "A startup downloads an 'open' model and plans to ship it in a commercial product. What must it check first?",
      options: [
        "The model's licence, since open weights do not always mean unrestricted use",
        "Nothing, because any model with downloadable weights is open source",
        "Whether the model was trained with a permissive tokenizer licence",
        "Whether the model's file format is GGUF, which is always commercial-free",
      ],
      correctAnswer: 0,
      explanation: "Some open models use permissive licences such as Apache 2.0; others add conditions on commercial use, user numbers, naming or acceptable use.",
    },
    {
      prompt: "A feature built on a closed model starts behaving differently after the vendor updates the model behind a generic alias. What practice prevents surprise changes?",
      options: [
        "Switch to a higher temperature so outputs adapt to any new version",
        "Copy the model weights locally so updates cannot reach the feature",
        "Pin an exact model version id and re-run evals before upgrading",
        "Repeat the system prompt twice so new versions follow it the same way",
      ],
      correctAnswer: 2,
      explanation: "Closed vendors control versions and retirements; pinning ids and re-running evals turns an upgrade into a deliberate, tested change.",
    },
    {
      prompt: "A team wants an open-weight model for its licence and fine-tuning options, but has no capacity to run GPUs. What is a middle path?",
      options: [
        "Use a closed model and fine-tune it locally on downloaded copies",
        "Use a hosted inference provider that serves the open model via an API",
        "Run the open model on a laptop CPU in production for all users",
        "Convert the open model to a closed one by removing its licence file",
      ],
      correctAnswer: 1,
      explanation: "Hosted inference providers give you open weights without operating GPUs, while keeping the option to self-host later.",
    },
  ],
  [
    {
      prompt:
        "Your code uses the OpenAI Python client. Why can you often point it at a self-hosted open model just by changing base_url and the model name?",
      options: [
        "Open models are retrained on OpenAI's API format before they are released",
        "The client converts requests into each open model's native format itself",
        "Serving engines such as vLLM and Ollama expose an OpenAI-compatible API",
        "OpenAI hosts every open model, so base_url only selects a data centre",
      ],
      correctAnswer: 2,
      explanation: "Popular serving engines implement the same HTTP interface, so one client can switch backends via configuration.",
    },
    {
      prompt:
        "A router sets key = \"local\" if contains_personal_data or not hard else \"hosted\". Which requests go to the hosted closed model?",
      options: [
        "Only hard requests that contain no personal data",
        "All requests that contain personal data",
        "All easy requests, whether personal or not",
        "Only easy requests without personal data",
      ],
      correctAnswer: 0,
      explanation: "'hosted' is chosen only when both conditions for 'local' are false: no personal data and the request is hard.",
    },
    {
      prompt: "For which workload does an open model typically make the most sense?",
      options: [
        "A complex multi-step agent that must handle the hardest coding tasks",
        "A prototype with low, spiky traffic and no data restrictions",
        "A rarely used feature with traffic of a few requests per day",
        "Steady, high-volume ticket classification that keeps GPUs busy",
      ],
      correctAnswer: 3,
      explanation: "Well-understood, high-volume tasks such as classification or extraction suit open models; hard reasoning and low volume lean closed.",
    },
    {
      prompt: "A five-person product team without MLOps experience needs a capable assistant in production next month. Which choice is usually most sensible?",
      options: [
        "Self-host an open model, since it avoids depending on any external vendor",
        "Use a closed API model, which needs no GPUs or serving stack to operate",
        "Train a model from scratch, so the team fully understands how it behaves",
        "Self-host several open models and switch between them during outages",
      ],
      correctAnswer: 1,
      explanation: "Self-hosting means owning uptime, scaling and upgrades; without that capacity, an API is the faster and safer start.",
    },
    {
      prompt: "A field-service app must run on technicians' rugged laptops in sites with no internet access. Which option is viable?",
      options: [
        "A closed API model with a long request timeout",
        "A closed API model with prompt caching enabled",
        "A quantized open model running on the laptop",
        "A closed model accessed through a VPN tunnel",
      ],
      correctAnswer: 2,
      explanation: "Offline and air-gapped settings rule out API calls; an open model, often quantized, can run locally on the device.",
    },
  ],
  [
    {
      prompt: "A team moves to self-hosting because its per-token bill looked high. Which costs often get underestimated?",
      options: [
        "Idle GPU time, peak capacity, on-call engineers and model upgrades",
        "Per-token licence fees that open-weight model publishers charge",
        "Higher token counts, since open models use more tokens per word",
        "Rate limits that open-weight models enforce on self-hosted servers",
      ],
      correctAnswer: 0,
      explanation: "You pay for GPUs whether busy or idle, and you own scaling, security patches, upgrades and re-evaluation.",
    },
    {
      prompt: "Which risks are specific to depending on a closed API model?",
      options: [
        "Having to patch the serving engine for every new security vulnerability",
        "Paying for idle GPU hours during nights and weekends with no traffic",
        "Needing to plan hardware capacity for traffic peaks months in advance",
        "Rate limits, price changes, deprecations and outages you cannot fix",
      ],
      correctAnswer: 3,
      explanation: "With a closed API, the vendor controls limits, prices, versions and uptime; the other options are self-hosting burdens.",
    },
    {
      prompt: "Which setup keeps a future switch between a closed and an open model cheap?",
      options: [
        "Hard-coding each model's name and prompt directly where it is called",
        "One interface for model calls, config-driven ids, pinned versions and an eval set",
        "Writing separate feature code for each vendor's SDK to use all their features",
        "Fine-tuning the closed model first, so its behaviour can be copied later",
      ],
      correctAnswer: 1,
      explanation: "When model calls sit behind one interface and an eval set is ready, moving a feature becomes an experiment instead of a rewrite.",
    },
    {
      prompt: "Which path do many teams follow as a product matures?",
      options: [
        "Start self-hosting the largest open model, then move everything to an API",
        "Pick one model at launch and never change it, to keep behaviour stable",
        "Validate with a closed API, then move high-volume steps to tuned open models",
        "Use open models for planning and closed models only for simple sub-tasks",
      ],
      correctAnswer: 2,
      explanation: "Closed APIs speed up validation; well-understood, high-volume steps later move to open models, often distilled or fine-tuned.",
    },
    {
      prompt:
        "A team swaps its classification step from a closed model to an open one after a few manual spot checks. Weeks later, one category is being misrouted. What was missing?",
      options: [
        "A larger open model, since smaller ones cannot classify reliably",
        "A higher temperature on the open model to match the closed one",
        "A longer system prompt, since open models ignore short prompts",
        "An eval suite run before the switch, comparing both models",
      ],
      correctAnswer: 3,
      explanation: "Without an eval set re-run on every model change, switching in either direction is a gamble; per-class checks catch such regressions.",
    },
  ],
];

export default quiz;
