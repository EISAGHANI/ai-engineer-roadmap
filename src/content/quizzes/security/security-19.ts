import type { CustomQuiz } from "../types";

/**
 * Audit Logging (security-19): 15 hand-written questions in 3 sets of 5.
 * Sources: OWASP Logging Cheat Sheet, Audit Trail, Logging and Auditing references from the reading list,
 * the concept card and deep dive.
 * `correctAnswer` is 0-based: 0 = A, 1 = B, 2 = C, 3 = D.
 */
const quiz: CustomQuiz = [
  [
    {
      prompt:
        "How do audit logs differ from the application's debug logs?",
      options: [
        "Every event, verbose format, short retention, editable by the whole team",
        "Every event, free-form text, kept forever and readable by all engineers",
        "Selected events, free-form text, rotated weekly to keep storage costs low",
        "Selected events, stable schema, set retention, append-only, restricted",
      ],
      correctAnswer: 3,
      explanation:
        "Audit logs serve security, compliance and investigations, so they need a stable shape, a retention policy and protection from change; debug logs serve engineers fixing bugs.",
    },
    {
      prompt:
        "Each audit entry stores a 'prev' field holding the previous entry's hash, and its own hash covers that field. What does this chaining give you?",
      options: [
        "Entries are encrypted, so only auditors can read their content",
        "Any edit, deletion or reordering of entries becomes detectable",
        "Entries cannot be written at all without an auditor's approval",
        "Entries are compressed, so the log can be retained for longer",
      ],
      correctAnswer: 1,
      explanation:
        "Changing an entry changes its hash, and removing or reordering one breaks the next entry's link, so verification reveals tampering.",
    },
    {
      prompt:
        "Hash chaining and write-once storage (such as object lock) are often used together. What does each contribute?",
      options: [
        "The chain stops changes; write-once shows if changes happened",
        "Both only detect changes, so either one alone is enough",
        "Write-once stops changes; the chain shows if changes happened",
        "Both only compress data, so together they cut storage cost",
      ],
      correctAnswer: 2,
      explanation:
        "Write-once storage prevents modification in the first place, while hash chaining provides evidence of tampering if it happens anyway; use both.",
    },
    {
      prompt:
        "One user request leads to two model calls, a retrieval, three tool calls and an approval. What lets you rebuild that story in order from the audit log?",
      options: [
        "A shared trace id recorded on every related event",
        "A separate log file per tool, sorted by file name",
        "The model's reply text, which lists the steps taken",
        "The user's IP address, which is the same for all of them",
      ],
      correctAnswer: 0,
      explanation:
        "A trace id ties together every event caused by one request, so an investigator can reconstruct the full sequence across components.",
    },
    {
      prompt:
        "Which fields make a guardrail decision useful as an audit event?",
      options: [
        "The full raw message, so reviewers can re-run every check later",
        "The check name, the action taken and the category or score",
        "Only a true or false flag, so the audit store stays compact",
        "The classifier's model weights hash and the server's hostname",
      ],
      correctAnswer: 1,
      explanation:
        "Investigators need to know which control fired and what it did; recording category or score rather than raw text keeps the log useful without copying sensitive content.",
    },
  ],
  [
    {
      prompt:
        "verify_chain() reports 'broken link' when e['prev'] differs from the previous entry's hash, and 'content changed' when an entry's recomputed hash differs. Someone deletes entry 2 of 4 without changing others. What is reported?",
      options: [
        "Content changed at every entry that follows the deleted one",
        "Nothing, since every remaining entry is still intact",
        "A broken link at the entry that followed the deleted one",
        "Content changed at the entry before the deleted one",
      ],
      correctAnswer: 2,
      explanation:
        "The remaining entries hash correctly, but the entry after the gap still points to the deleted entry's hash, so its link check fails.",
    },
    {
      prompt:
        "An audit event must let you reconstruct what an agent did, yet logs easily become a second copy of sensitive data. What is the usual balance?",
      options: [
        "Record identifiers and decisions, and redact personal data in arguments",
        "Record full prompts and replies, and rely on access control to protect them",
        "Record only timestamps, since anything more could include personal data",
        "Record everything for a day, then delete the whole audit store entirely",
      ],
      correctAnswer: 0,
      explanation:
        "IDs, actions and outcomes are usually enough to reconstruct events; full content is kept only where policy requires it, under stricter access.",
    },
    {
      prompt:
        "How should the retention period for audit logs be set?",
      options: [
        "By disk size, deleting the oldest entries when it fills",
        "By the debug log default, so both rotate on one schedule",
        "By the engineer on call, depending on current incidents",
        "With legal and compliance owners, as a defined policy",
      ],
      correctAnswer: 3,
      explanation:
        "Retention is a compliance decision with legal implications, not an engineering default; it must also outlast the time it takes to discover incidents.",
    },
    {
      prompt:
        "A review finds that the application's own cloud role can delete objects in the audit bucket. Why does this matter?",
      options: [
        "The app would write audit entries more slowly than usual",
        "A compromised app could erase the record of what it did",
        "The bucket would be billed to the app's budget, not security's",
        "The app could read audit entries, which leaks personal data",
      ],
      correctAnswer: 1,
      explanation:
        "Audit storage should sit under an account the application cannot administer, so an attacker who controls the app cannot cover their tracks.",
    },
    {
      prompt:
        "Which audit-log signal most suggests a compromised account or an agent being misused?",
      options: [
        "Bulk retrievals far above the account's usual volume",
        "A first request of the day arriving a few minutes early",
        "A small rise in average reply length over the past week",
        "A tool call that needed one retry after a brief timeout",
      ],
      correctAnswer: 0,
      explanation:
        "Audit logs are also for anomaly detection: unusual volumes of retrievals or denied calls often signal misuse or a compromised account.",
    },
  ],
  [
    {
      prompt:
        "A customer reports a wrong refund from three weeks ago. The agent's tool calls were logged only in the debug log, which is rotated after seven days. What is the lesson?",
      options: [
        "Audit events need a separate store with policy-based retention",
        "Debug logs should be kept forever so nothing is ever lost again",
        "Refunds should not be logged, since payment data is too sensitive",
        "The provider's logs should be used, since they keep every request",
      ],
      correctAnswer: 0,
      explanation:
        "Mixing audit events into noisy, short-lived debug logs means the evidence is gone when you need it; audit logs are separate and retained by policy.",
    },
    {
      prompt:
        "Why run a practice investigation, picking a past request and reconstructing it end to end from the audit log?",
      options: [
        "It retrains the anomaly detector on known-good activity patterns",
        "It is required before the audit store can be written to",
        "It rotates the hash chain so old entries can be removed",
        "It shows missing fields before a real incident needs them",
      ],
      correctAnswer: 3,
      explanation:
        "Teams that never query their logs often find, mid-incident, that the user, arguments or trace id were never recorded.",
    },
    {
      prompt:
        "The support bot's behaviour changed on Thursday. Nobody knows who edited the system prompt. Which event type was missing from the audit log?",
      options: [
        "Model replies, with the full text of every answer given",
        "Retrieval events, with the chunk ids returned per query",
        "Admin changes to prompts, models, tools and permissions",
        "Guardrail decisions, with the category and score of each",
      ],
      correctAnswer: 2,
      explanation:
        "Configuration changes alter behaviour for every user; recording who changed which prompt, model, tool or permission, and when, is part of the audit trail.",
    },
    {
      prompt:
        "The system writes hash-chained audit entries, but nothing ever checks the chain. What is the weakness?",
      options: [
        "Unchecked chains slowly corrupt themselves over a few weeks",
        "Hash chains only work once they have been checked one time",
        "Tampering is possible to detect, yet nobody would notice it",
        "Unverified entries are rejected by write-once object storage",
      ],
      correctAnswer: 2,
      explanation:
        "The chain only helps if it is verified, for example by a scheduled job that alerts when a link or hash does not match.",
    },
    {
      prompt:
        "An attacker gains write access to an audit table that is hash-chained but stored in an ordinary database. Why can the chain alone not prove integrity?",
      options: [
        "SHA-256 can be reversed, so they can forge any earlier entry",
        "They can edit an entry and recompute every later hash to match",
        "Hash chains only cover timestamps, not the content of entries",
        "Databases reorder rows, which already breaks every chain link",
      ],
      correctAnswer: 1,
      explanation:
        "A chain whose every hash can be rewritten is self-consistent again; write-once storage, or anchoring hashes somewhere the attacker cannot reach, closes this gap.",
    },
  ],
];

export default quiz;
