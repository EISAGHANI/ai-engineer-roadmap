import type { CustomQuiz } from "../types";

/**
 * Structured Outputs (llm-11): 15 hand-written questions in 3 sets of 5.
 * Sources: the site's Structured Outputs concept and deep dive, Anthropic Claude Docs (Tool use),
 * OpenAI docs (Structured Outputs), Pydantic documentation (models and validators).
 * `correctAnswer` is 0-based: 0 = A, 1 = B, 2 = C, 3 = D.
 */
const quiz: CustomQuiz = [
  [
    {
      prompt: "A provider offers a plain 'JSON mode' flag and a separate schema-constrained output option. What does JSON mode alone guarantee?",
      options: [
        "The reply contains every required field with the correct types from your model",
        "The reply parses as valid JSON, but its keys and shape can be anything",
        "The reply's values are fact-checked against the input before being returned",
        "The reply follows your schema, but it may contain trailing prose after the JSON",
      ],
      correctAnswer: 1,
      explanation:
        "JSON mode only ensures syntactic validity; only schema-constrained decoding or a forced tool call also enforces required fields and types.",
    },
    {
      prompt: "How does schema-constrained decoding ensure that the output matches a JSON Schema?",
      options: [
        "It generates freely, then repairs invalid JSON with a second model call",
        "It fine-tunes the model on the schema for a few steps before each request",
        "At each step it masks out tokens that would make the output invalid",
        "It converts the schema into few-shot examples and adds them to the prompt",
      ],
      correctAnswer: 2,
      explanation:
        "Logits are masked so only schema-valid tokens can be chosen; after \"year\": only tokens that can start a number are allowed.",
    },
    {
      prompt:
        "A request passes tools=[{name: 'save_book', input_schema: Book.model_json_schema()}] and tool_choice={type: 'tool', name: 'save_book'}. What does tool_choice do here?",
      options: [
        "It forces the reply to be a save_book call whose input follows the Book schema",
        "It lets the model choose freely between plain text and the save_book tool",
        "It runs save_book on the provider's servers and returns the saved database row",
        "It validates the user message against the Book schema before the model runs",
      ],
      correctAnswer: 0,
      explanation:
        "Forcing a specific tool makes the model emit that tool's input as structured data, which your code reads and validates; the provider does not execute it.",
    },
    {
      prompt: "Why do teams define the output type once in Pydantic or Zod rather than hand-writing a JSON Schema next to their parsing code?",
      options: [
        "Hand-written schemas are rejected by every provider's API as insecure",
        "Pydantic types make the model generate faster than plain JSON Schemas",
        "Only Pydantic and Zod schemas support nullable fields and enumerations",
        "One type yields the schema sent to the API and validates the reply too",
      ],
      correctAnswer: 3,
      explanation:
        "A single source of truth keeps the schema you send and the type you validate against in sync, so changes cannot drift apart.",
    },
    {
      prompt: "Why is it worth giving each schema field a clear `description`?",
      options: [
        "Descriptions are required by JSON Schema, and fields without them are dropped",
        "The model reads descriptions like instructions when it fills in each field",
        "Descriptions are billed as output tokens, so they make replies more thorough",
        "The decoder uses descriptions to fact-check each value after generation",
      ],
      correctAnswer: 1,
      explanation:
        "Field names and descriptions are part of the input; text such as 'ISO date YYYY-MM-DD or null' guides what the model writes.",
    },
  ],
  [
    {
      prompt:
        "An invoice schema has a required `issue_date` string. About 20% of scanned invoices show no date, yet every extraction returns one. What should you change?",
      options: [
        "Lower the temperature so the model stops guessing the missing dates",
        "Add a few-shot example that contains a correctly extracted date",
        "Remove issue_date from the schema and parse dates with a regex instead",
        "Make issue_date nullable and describe when to return null",
      ],
      correctAnswer: 3,
      explanation:
        "A required field forces an answer, so the model invents one; a nullable field gives it an honest way to say the value is missing.",
    },
    {
      prompt: "A ticket classifier's `priority` field is a free string, and replies vary: 'High', 'high', 'urgent', 'P1'. What is the better schema design?",
      options: [
        "An enum such as low, medium, high, so only allowed values can appear",
        "A longer description asking the model to be consistent with its wording",
        "A number field from 0 to 1,000 so the model can be more precise",
        "A second call that asks the model to normalise the first call's value",
      ],
      correctAnswer: 0,
      explanation: "Enums turn a closed set into a hard constraint under schema-constrained decoding, removing variant spellings at the source.",
    },
    {
      prompt:
        "A single schema extracts 80 fields across six nested levels from long contracts. Calls are slow and error rates are high. What is the usual fix?",
      options: [
        "Raise max_tokens so the model has room to reason about every nested field",
        "Flatten and shrink the schema, or split the extraction across several calls",
        "Switch from schema-constrained output to prompt-only JSON for more freedom",
        "Ask for the 80 fields as one long prose string and parse it afterwards",
      ],
      correctAnswer: 1,
      explanation: "Very large or deeply nested schemas slow generation and raise error rates; small, flat schemas per call are filled more reliably.",
    },
    {
      prompt:
        "A prompt says 'Reply with JSON like {\"name\": ..., \"age\": ...}'. In production, json.loads fails on some replies that begin 'Sure! Here is the JSON:'. What is the robust fix?",
      options: [
        "Add 'no prose, please' to the prompt and strip the first line in code",
        "Wrap json.loads in a loop that retries until the reply finally parses",
        "Use schema-constrained output or a forced tool call instead of prompt-only JSON",
        "Search the reply for the first '{' and the last '}' and parse between them",
      ],
      correctAnswer: 2,
      explanation:
        "Prompt-only JSON has no guarantee; constraining decoding to a schema removes extra prose and broken syntax at the source.",
    },
    {
      prompt: "An LLM-as-judge scores thousands of answers, and you want to chart the results. Why give the judge a fixed output schema?",
      options: [
        "A schema makes the judge's scores more accurate than human ratings",
        "A schema lets the judge skip reading the answers it is scoring",
        "A schema hides the judge's reasons, which keeps reviewers unbiased",
        "A fixed shape, such as a score plus reasons, can be parsed and aggregated",
      ],
      correctAnswer: 3,
      explanation: "Whenever another program reads model output, a schema makes it machine-readable; here it lets scores be collected and compared.",
    },
  ],
  [
    {
      prompt:
        "A schema-valid invoice extraction lists items summing to 1,240 euros, while the printed total is 1,420 euros. What does this illustrate?",
      options: [
        "Schema validity guarantees shape, not correctness, so values need checks",
        "Constrained decoding has failed and the provider should be contacted",
        "Floating-point fields are not supported by schema-constrained output",
        "The model was given too high a temperature to copy numbers at all",
      ],
      correctAnswer: 0,
      explanation:
        "The decoder only rules out invalid shapes; cross-field checks such as totals and business rules must still run in your code.",
    },
    {
      prompt: "Validation of a structured reply fails on a business rule. What is a sensible recovery policy?",
      options: [
        "Retry in a loop until the reply passes, however many attempts it takes",
        "Accept the reply anyway, since schema-valid output is good enough",
        "Retry once with the validation error in the prompt, then send to human review",
        "Raise the temperature on each retry so the model tries different values",
      ],
      correctAnswer: 2,
      explanation: "Feeding the error back often fixes it on one retry; capping retries and escalating avoids infinite loops and silent bad data.",
    },
    {
      prompt:
        "A pipeline occasionally crashes while parsing a structured reply for a very long document. Logs show the stop reason was the token limit. What should the code do?",
      options: [
        "Parse the partial JSON anyway, since constrained output is always complete",
        "Check the stop reason or refusal before parsing, and size max_tokens up",
        "Switch to a larger context window, which also raises the output limit",
        "Remove required fields so the model can finish before the limit is hit",
      ],
      correctAnswer: 1,
      explanation:
        "A reply cut off at max_tokens, or a refusal, is not a complete object; check why generation stopped before parsing.",
    },
    {
      prompt:
        "A string field is described as 'ISO date YYYY-MM-DD'. Most replies comply, but a few return '15 March 2024'. The JSON still passes schema checks. What is the right safeguard?",
      options: [
        "Change the field type to integer so the model cannot write month names",
        "Move the date description into the system prompt in capital letters",
        "Accept any string, since the schema-constrained output already passed",
        "Add a validator in the Pydantic or Zod type that enforces the format",
      ],
      correctAnswer: 3,
      explanation:
        "A plain string type allows any text; format and range rules belong in a validation layer that rejects or repairs bad values.",
    },
    {
      prompt: "How do structured outputs relate to tool calling in agents?",
      options: [
        "A tool call is structured output whose schema is the tool's input",
        "Tool calls are free text that the agent framework converts to JSON",
        "Tool calls bypass schemas, which are only used for final answers",
        "Structured outputs are a newer feature that replaced tool calling",
      ],
      correctAnswer: 0,
      explanation: "The model emits JSON matching the tool's input schema, and your code executes the tool; it is the same mechanism under the hood.",
    },
  ],
];

export default quiz;
