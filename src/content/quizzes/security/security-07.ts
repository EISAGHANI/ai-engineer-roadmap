import type { CustomQuiz } from "../types";

/**
 * PII Redaction (security-07): 15 hand-written questions in 3 sets of 5.
 * Sources: Microsoft Presidio docs (Detecting PII entities, Masking), PII masking patterns for LLM applications,
 * The Security Filter: PII, Keys, and Corporate IP in AI Prompts, the concept card and deep dive.
 * `correctAnswer` is 0-based: 0 = A, 1 = B, 2 = C, 3 = D.
 */
const quiz: CustomQuiz = [
  [
    {
      prompt:
        "A support message is stored, sent to a model provider, copied into a trace, embedded for memory and sampled into an eval set. Why redact as early as possible in this flow?",
      options: [
        "Model providers reject requests that contain personal data, so the call would fail",
        "Redaction is only legally required at the point where data enters the database",
        "Early redaction makes the embedding cheaper, since placeholders are shorter tokens",
        "Each downstream copy would otherwise hold the raw data; one early step covers all",
      ],
      correctAnswer: 3,
      explanation:
        "AI apps copy text into many systems; redacting once at the entry point means traces, indexes and evals only ever see placeholders.",
    },
    {
      prompt:
        "Why do PII detectors combine pattern rules (regex plus checksums) with named-entity recognition (NER) models?",
      options: [
        "Patterns handle all languages, while NER is only needed for English text",
        "Patterns suit structured data like IBANs; NER finds names and places with no pattern",
        "NER is used to check the regex results, because patterns produce no false positives",
        "Patterns run on the input and NER runs on the output, so both sides are covered",
      ],
      correctAnswer: 1,
      explanation:
        "Emails, card numbers and IBANs have formats and checksums; person names and locations do not, so a statistical model is needed for them.",
    },
    {
      prompt:
        "When is it appropriate to keep a reversible mapping from placeholders back to the original values?",
      options: [
        "Always, so analysts can re-identify any log line if an investigation needs it",
        "Never, because any mapping turns redacted data back into raw personal data",
        "Only where the reply must contain the real value, kept server-side and short-lived",
        "Only for eval datasets, so graders can compare answers with the true names",
      ],
      correctAnswer: 2,
      explanation:
        "Re-identification is needed when the answer must include the original (for example, addressing the customer), and the mapping should live in one protected place.",
    },
    {
      prompt:
        "A message mentions the same customer three times. Why replace every mention with the same placeholder, PERSON_1, rather than a generic <PERSON> each time?",
      options: [
        "Consistent placeholders let the model track who is who without seeing the name",
        "Generic placeholders are rejected by model providers as malformed input",
        "Numbered placeholders compress better, which reduces the prompt's token count",
        "Consistent placeholders are reversible, while generic ones are irreversible",
      ],
      correctAnswer: 0,
      explanation:
        "With PERSON_1 and PERSON_2 the model can still reason about relationships ('PERSON_1 asked about PERSON_1's contract') while the real names stay hidden.",
    },
    {
      prompt:
        "The concept's Presidio call analyses for PERSON, PHONE_NUMBER, EMAIL_ADDRESS and IBAN_CODE. A message also contains the internal customer number CUST-88213. What happens to it?",
      options: [
        "It is redacted as IBAN_CODE, since both are alphanumeric account identifiers",
        "It is redacted as PERSON, since NER links customer numbers to customer names",
        "It passes through unchanged unless you add a recogniser for that format",
        "The whole message is rejected, because unknown identifiers fail the analysis",
      ],
      correctAnswer: 2,
      explanation:
        "Detectors only find what they are configured for; organisation-specific IDs need custom recognisers, and recall should be measured on your own data.",
    },
  ],
  [
    {
      prompt:
        "On a labelled sample containing 500 PII values from your real traffic, the detector finds 460 of them. What is its recall on this sample?",
      options: ["8%", "96%", "92%", "460"],
      correctAnswer: 2,
      explanation:
        "Recall = found / total = 460 / 500 = 0.92 = 92%. The 40 misses would reach logs and providers unredacted, which is why recall must be measured.",
    },
    {
      prompt:
        "After tightening redaction, a contract assistant can no longer answer 'When does my notice period end?' because dates and amounts are masked. What is the better approach?",
      options: [
        "Choose per entity type what the task needs, and keep typed placeholders where masking",
        "Turn redaction off for contract questions, since dates and amounts are never personal",
        "Redact everything and add a system prompt asking the model to guess the missing dates",
        "Replace all entities with the same token [REDACTED] so the model sees less noise",
      ],
      correctAnswer: 0,
      explanation:
        "Over-redaction removes what the model needs; deciding per entity type and keeping typed placeholders preserves meaning while hiding values that are not required.",
    },
    {
      prompt:
        "Your own conversation database and a third-party observability tool both store support messages. How should redaction differ between them?",
      options: [
        "Both must store identical raw copies, so traces can be matched to conversations",
        "Your database must be redacted, but the third-party tool can hold raw data under contract",
        "Neither needs redaction, since both are accessed only by employees of the company",
        "Your database may keep raw text under access control; the trace tool gets placeholders",
      ],
      correctAnswer: 3,
      explanation:
        "Redaction is a per-destination decision: the system of record may need the original, while third-party tools rarely do and should only see placeholders.",
    },
    {
      prompt:
        "Redaction recall is 95% on English messages but much lower on German ones. What is the most likely cause?",
      options: [
        "German text uses more tokens, which pushes entities past the analyser's input limit",
        "NER models are trained per language, so detection must be tested in each one",
        "Regex patterns for emails and phones only work on English-language messages",
        "Presidio translates all input to English first, which corrupts German names",
      ],
      correctAnswer: 1,
      explanation:
        "Name and location recognition depends on a language-specific model; test and configure detectors for the languages your users actually write.",
    },
    {
      prompt:
        "Analytics needs to count distinct customers across sessions but should never see their email addresses. Which technique fits?",
      options: [
        "Replace each email with a keyed hash, so equal emails map to the same token",
        "Replace each email with a fresh random token per session to maximise privacy",
        "Store the raw emails but restrict the analytics table to read-only access",
        "Replace each email with <EMAIL_ADDRESS>, which keeps the count intact",
      ],
      correctAnswer: 0,
      explanation:
        "A keyed (secret) hash gives a stable pseudonym for joining and counting without exposing the value; random tokens break joins, and a generic tag collapses all customers.",
    },
  ],
  [
    {
      prompt:
        "The LLM call receives redacted text, yet raw phone numbers appear in the logging platform. What is the most likely source?",
      options: [
        "The model reconstructed the numbers from the placeholders and printed them",
        "Middleware logged the raw HTTP request body before redaction ever ran",
        "The redaction library stores originals in its own log by default",
        "The logging platform re-identifies placeholders using public data",
      ],
      correctAnswer: 1,
      explanation:
        "Redacting the prompt is not enough if another layer logs the original request; every copy point needs to be covered.",
    },
    {
      prompt:
        "Inputs are redacted and re-identified before the reply is shown. Later, an audit finds full customer names in the trace store. Which step was most likely forgotten?",
      options: [
        "Redacting the system prompt, which held a list of customer names",
        "Hashing the placeholders, which leak names through their numbering",
        "Encrypting the trace store, which makes names visible to the model",
        "Redacting the final reply, which repeated restored personal data",
      ],
      correctAnswer: 3,
      explanation:
        "Outputs are text too: a reply containing re-identified values, or personal data the model repeated, must be redacted before it is traced or logged.",
    },
    {
      prompt:
        "A team stores the placeholder-to-value mapping in the same log index as the redacted messages 'for convenience'. What is the problem?",
      options: [
        "Anyone with log access can now reverse the redaction",
        "The mapping makes log queries slower for the team",
        "Placeholders are no longer consistent across requests",
        "The detector's recall drops when mappings are stored",
      ],
      correctAnswer: 0,
      explanation:
        "The mapping is the key to the data; stored next to the redacted logs, it gives every log reader the original values. Keep it separate and short-lived.",
    },
    {
      prompt:
        "A redacted record reads: '<PERSON> is the only cardiologist at the hospital in <small town> and was treated for <condition>.' Why should it still be treated as sensitive?",
      options: [
        "Placeholders can be decoded back into names by anyone with Presidio installed",
        "Redacted data always becomes anonymous only after thirty days of retention",
        "The remaining context can still identify the person, so it is not anonymous",
        "Health records are exempt from redaction rules, so the placeholders are void",
      ],
      correctAnswer: 2,
      explanation:
        "Redaction lowers risk but does not anonymise: unique context can re-identify someone, so access controls must remain on redacted data.",
    },
    {
      prompt:
        "A new developer adds log.info('request', body=request.json()) to a hot path, and raw emails start appearing in logs. Which practice would have prevented this?",
      options: [
        "A monthly manual review of log output by the security team",
        "Rotating logs daily, so raw data is deleted before anyone sees it",
        "A system prompt asking the model not to include emails in replies",
        "A logging filter that redacts PII by default for every log call",
      ],
      correctAnswer: 3,
      explanation:
        "Redaction built into the logging and tracing libraries means a new log line cannot forget it; reviews and short retention only reduce the damage later.",
    },
  ],
];

export default quiz;
