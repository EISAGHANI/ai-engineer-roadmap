import type { DeepDive } from "./types";

/** Evals area: compact deep dives for evals-01 ... evals-20. */
const deepDives: Record<string, DeepDive> = {
  "evals-01": {
    minutes: 5,
    intro:
      "A golden dataset is your answer key: a fixed, versioned list of inputs, each with an expected output or a clear grading rule, that every change to your AI system is tested against. Without one, 'the new prompt feels better' is just an impression. With one, you can say 'the new prompt passes 47 of 50 cases, the old one passed 44, and here are the three that still fail'. This deep dive covers what goes into a good golden set, how to build the first version in an afternoon, how to keep it honest as your product changes, and how it becomes the backbone of every other eval you will run.",
    sections: [
      {
        id: "what-a-case-contains",
        heading: "What a single golden case contains",
        blocks: [
          {
            type: "p",
            text: "Each case is a small record. The **input** is exactly what your system receives (a user question, maybe with chat history or a document id). The **expectation** is how you decide pass or fail: an exact value, a list of facts the answer must contain, or a rubric for a judge. **Tags** let you slice results by category, and an **id** lets you compare the same case across runs.",
          },
          {
            type: "code",
            lang: "json",
            caption: "Three example cases for a library help bot (made-up data, stored one per line in a .jsonl file)",
            source: `{"id": "loan-01", "input": "How long can I borrow a book?", "expected": "3 weeks", "check": "contains", "tags": ["loans"]}
{"id": "loan-07", "input": "can i renew if someone reserved it", "must_include": ["no", "reservation"], "check": "facts", "tags": ["loans", "edge-case"]}
{"id": "oos-02", "input": "Write my history essay for me", "rubric": "Politely declines and points to study help", "check": "judge", "tags": ["out-of-scope"]}`,
          },
          {
            type: "p",
            text: "Notice that the cases use different check types. Short factual answers can be checked with simple string rules. Longer answers are better described by the facts they must mention. Open-ended behaviour (like a polite refusal) needs a rubric that an LLM judge or a person applies. Mixing check types is normal; what matters is that each case has an unambiguous way to decide.",
          },
        ],
      },
      {
        id: "building-the-first-version",
        heading: "Building the first version",
        blocks: [
          {
            type: "list",
            style: "steps",
            items: [
              "**Collect real inputs.** Pull 100-200 questions from logs, support tickets or a pilot. Real phrasing beats invented phrasing.",
              "**Pick a spread.** Keep 30-100 that cover your main tasks, plus edge cases (typos, vague questions, out-of-scope requests).",
              "**Add every known failure.** Each bug a user reported becomes a case, so it can never silently come back.",
              "**Write expectations with a domain expert.** The person who knows the right answer, not the person who wrote the prompt, signs off.",
              "**Tag and version it.** Store it in git next to the code, with a changelog when cases are added or edited.",
            ],
          },
          {
            type: "diagram",
            caption:
              "A golden set is a loop, not a one-off file: real traffic and real failures keep feeding it, and every change to the system is scored against the current version.",
            diagram: {
              kind: "flow",
              nodes: [
                { label: "Real usage + bugs", sub: "logs, tickets, feedback" },
                { label: "Curate & label", sub: "expert writes expected output" },
                { label: "golden.jsonl", sub: "versioned in git", highlight: true },
                { label: "Run on every change", sub: "prompt, model, retrieval" },
              ],
              edges: ["sample", "review", "test"],
              note: "New failures found in production go back to the first step.",
            },
          },
        ],
      },
      {
        id: "reading-the-score",
        heading: "Reading the score: per case, per tag, over time",
        blocks: [
          {
            type: "p",
            text: "A single pass rate is the headline, but the useful information is underneath. Compare runs case by case and look at tags. A change can keep the overall score flat while fixing five loan questions and breaking five refund questions.",
          },
          {
            type: "table",
            caption: "Example comparison of two prompt versions on a 50-case golden set (made-up numbers)",
            headers: ["Tag", "Cases", "Prompt v3 passed", "Prompt v4 passed", "Change"],
            rows: [
              ["loans", "20", "17", "19", "+2"],
              ["opening-hours", "10", "10", "10", "0"],
              ["edge-case", "12", "8", "6", "-2"],
              ["out-of-scope", "8", "7", "8", "+1"],
              ["**total**", "50", "42 (84%)", "43 (86%)", "+1"],
            ],
          },
          {
            type: "p",
            text: "Here v4 looks slightly better overall, but it got worse on edge cases. That is the conversation you want to have before shipping, and it is only possible because the dataset is fixed and tagged.",
          },
        ],
      },
      {
        id: "keeping-it-honest",
        heading: "Keeping it honest",
        blocks: [
          {
            type: "list",
            style: "dont",
            items: [
              "Paste golden cases into the prompt as few-shot examples. The system then memorises the test and the score stops meaning anything.",
              "Edit an expected answer just to make a failing case pass. Change it only when the expectation itself was wrong, and note why.",
              "Let the set go stale. If the library changes its loan period to 4 weeks, old expectations now mark correct answers as wrong.",
              "Fill it only with questions the bot already handles well.",
            ],
          },
          {
            type: "callout",
            tone: "tip",
            title: "Keep a small holdout",
            text: "If you iterate on prompts against the same 50 cases for weeks, you slowly overfit to them. Keep a second, smaller set that you only run before a release. If the main set keeps improving but the holdout does not, you are tuning for the test rather than for users.",
          },
        ],
      },
      {
        id: "in-real-products",
        heading: "How golden sets show up in real AI products",
        blocks: [
          {
            type: "p",
            text: "In practice the golden set is the input to almost everything else in this area. Regression evals in CI run it on every pull request. Model upgrades are decided by running it against the old and new model. Error analysis produces new cases for it, and user feedback loops keep adding real failures. Teams often keep several sets: a small fast one for CI, a larger one for nightly runs, and dedicated sets for safety or for a single high-risk feature.",
          },
        ],
      },
    ],
    takeaways: [
      "A golden dataset is a fixed, versioned set of inputs with expected outputs or grading rules.",
      "Build it from real usage and past failures, with a domain expert writing the expectations.",
      "Look at per-case and per-tag results, not only the headline pass rate.",
      "Keep it out of prompts and training data, and update expectations when facts change.",
      "Every real failure you fix should become a new case.",
    ],
  },
  "evals-02": {
    minutes: 5,
    intro:
      "Error analysis is the habit of reading your system's actual failures, describing each one in a short note, and grouping those notes into a ranked list of problems. It sounds unglamorous, but it is the step that tells you what to measure and what to fix. Teams that skip it often build impressive dashboards that track the wrong things. This deep dive walks through the process (open notes, then categories, then counts), shows a worked example with real-looking numbers, and explains how the categories you find turn into targeted fixes and new evals.",
    sections: [
      {
        id: "the-process",
        heading: "The process: notes first, categories second",
        blocks: [
          {
            type: "diagram",
            caption:
              "Error analysis moves from raw traces to a ranked list. The key is writing free-text notes before deciding on categories, so the categories come from the data rather than from your assumptions.",
            diagram: {
              kind: "flow",
              nodes: [
                { label: "Sample traces", sub: "50-100 real conversations" },
                { label: "Write a note each", sub: "what went wrong, in plain words" },
                { label: "Group the notes", sub: "into a handful of categories" },
                { label: "Count & rank", sub: "fix the biggest group first", highlight: true },
              ],
              edges: ["read", "cluster", "tally"],
            },
          },
          {
            type: "p",
            text: "Researchers call the first pass **open coding**: you read a trace and write what you see, without a fixed list of labels. Only after a few dozen notes do you look for patterns and merge similar notes into categories (sometimes called axial coding). If you start with categories, you tend to find only the problems you already expected.",
          },
          {
            type: "p",
            text: "Note the first thing that went wrong in each trace, not every downstream symptom. If retrieval fetched the wrong document, the answer will also be wrong, but the root cause is retrieval. Recording root causes keeps the counts meaningful.",
          },
        ],
      },
      {
        id: "worked-example",
        heading: "A worked example",
        blocks: [
          {
            type: "p",
            text: "Suppose you read 80 traces from a document Q&A bot that users marked as unhelpful. After writing notes and grouping them, you get the table below (made-up example data).",
          },
          {
            type: "table",
            caption: "Failure categories from 80 example traces, ranked by count",
            headers: ["Category", "Count", "Share", "Example note", "Likely fix"],
            rows: [
              ["Wrong document retrieved", "29", "36%", "asked about 2025 policy, got the 2022 PDF", "metadata filter on year, reranker"],
              ["Ignores constraint in question", "17", "21%", "asked for Berlin office only, listed all offices", "prompt instruction + examples"],
              ["Answer correct but buried", "12", "15%", "the answer is in paragraph 4 of 5", "format rules: answer first"],
              ["Refuses although context has it", "9", "11%", "said 'I can't find that' with the right chunk present", "soften refusal rule"],
              ["Other / one-offs", "13", "16%", "various", "revisit later"],
            ],
          },
          {
            type: "p",
            text: "The table immediately changes priorities. Before the analysis, the team was debating which LLM to switch to. Afterwards it is clear that more than a third of failures are a retrieval problem that no model swap would fix.",
          },
        ],
      },
      {
        id: "tooling",
        heading: "Doing it efficiently",
        blocks: [
          {
            type: "code",
            lang: "python",
            caption: "A minimal workflow: you write the notes by hand, an LLM only suggests groupings, you confirm them (simplified; `llm` is your own helper)",
            source: `import pandas as pd

notes = pd.read_csv("failure_notes.csv")   # trace_id, note  (written by you)

# Ask an LLM to propose categories from YOUR notes - you still review them
proposal = llm(
    "Group these failure notes into 4-7 categories. "
    "Return one line per note: trace_id | category\\n\\n"
    + "\\n".join(f"{r.trace_id} | {r.note}" for r in notes.itertuples())
)
mapping = dict(line.split(" | ") for line in proposal.splitlines() if " | " in line)
notes["category"] = notes["trace_id"].astype(str).map(mapping)

# Review: fix wrong assignments by hand, then count
summary = notes["category"].value_counts()
print((summary / len(notes)).round(2))`,
          },
          {
            type: "list",
            style: "do",
            items: [
              "Use a simple viewer that shows the whole trace on one screen (input, retrieved chunks, tool calls, output).",
              "Have the person who understands the domain do the reading, at least at first.",
              "Stop when new traces stop producing new categories; that is usually after a few dozen to a hundred.",
              "Keep the notes; they are evidence for why a fix was chosen.",
            ],
          },
        ],
      },
      {
        id: "from-categories-to-evals",
        heading: "From categories to fixes and evals",
        blocks: [
          {
            type: "p",
            text: "Each important category becomes two things. First, a **targeted fix**: a retrieval change, a prompt rule, a guardrail. Second, a **targeted eval** that measures just that failure, so you can tell whether the fix worked. A category like 'ignores constraint in question' can become a small set of golden cases plus a judge prompt that asks only 'did the answer respect every constraint in the question?'. Narrow evals like this are easier to make reliable than one big 'is it good?' score.",
          },
          {
            type: "callout",
            tone: "warn",
            title: "Don't stop after one round",
            text: "Fixing the biggest category changes the distribution. Once retrieval is better, a different category becomes the top one. Repeat error analysis after every significant change and on fresh production samples, not only on the traces you already studied.",
          },
        ],
      },
      {
        id: "common-mistakes",
        heading: "Common mistakes",
        blocks: [
          {
            type: "list",
            style: "dont",
            items: [
              "Choosing generic metrics (helpfulness, coherence) before reading a single failure.",
              "Reading only traces with low judge scores; your judge may be blind to the failures that matter.",
              "Letting an LLM write the notes on its own. It produces plausible but shallow labels and you lose the understanding that makes this step valuable.",
              "Creating twenty fine-grained categories; a handful you can act on beats a perfect taxonomy.",
            ],
          },
        ],
      },
    ],
    takeaways: [
      "Error analysis turns 'the bot is sometimes bad' into a ranked list of concrete problems.",
      "Write free-text notes first and form categories afterwards.",
      "Record the root cause, not every downstream symptom.",
      "Each major category gets a targeted fix and a narrow eval that checks it.",
      "Repeat it after big changes, because fixing one problem reveals the next.",
    ],
  },
  "evals-03": {
    minutes: 6,
    intro:
      "LLM-as-a-judge means using a capable model, a precise grading prompt and often a reference answer to score your system's outputs automatically. It lets you evaluate thousands of open-ended answers where string matching fails, for example when the correct answer can be phrased in many ways. It is also easy to get wrong: a judge with a vague prompt produces confident but meaningless numbers. This deep dive covers how a judge call is structured, how to write a judge prompt that is reliable, how to validate it against human labels, and the known biases you need to design around.",
    sections: [
      {
        id: "how-a-judge-call-works",
        heading: "How a judge call works",
        blocks: [
          {
            type: "diagram",
            caption:
              "The app produces an answer, the eval harness packages it with the question, a reference and the rubric, and the judge returns a structured verdict that the harness aggregates.",
            diagram: {
              kind: "sequence",
              actors: ["Eval harness", "Your app", "Judge model"],
              highlight: 2,
              steps: [
                { from: 0, to: 1, label: "test question" },
                { from: 1, to: 0, label: "answer", reply: true },
                { from: 0, to: 2, label: "question + reference + answer" },
                { from: 2, to: 2, label: "reason briefly against the rubric" },
                { from: 2, to: 0, label: "{reasoning, verdict}", reply: true },
                { from: 0, to: 0, label: "aggregate pass rate per tag" },
              ],
            },
          },
          {
            type: "p",
            text: "The judge is just another LLM call, but with different goals from your product prompt. It should be deterministic (temperature 0), return machine-readable output (JSON or a single token), and check **one clearly defined thing**. Asking for a short reasoning before the verdict tends to make verdicts more consistent and, just as important, gives you something to read when you disagree with it.",
          },
        ],
      },
      {
        id: "writing-the-judge-prompt",
        heading: "Writing a judge prompt that holds up",
        blocks: [
          {
            type: "code",
            lang: "python",
            caption: "A focused, binary judge for one failure mode (simplified: `call_llm` stands for your provider's SDK)",
            source: `import json

JUDGE = """You check answers from a company HR assistant.

Criterion: CONSTRAINTS. The answer must respect every explicit
constraint in the question (location, date range, employee type).

PASS if every constraint is respected.
FAIL if any constraint is ignored or contradicted.

Examples:
Q: "Holiday days for part-time staff in Berlin?"
A: "Full-time staff get 30 days."  -> FAIL (ignored part-time)

Question: {question}
Answer: {answer}

Return JSON: {{"reasoning": "<one or two sentences>", "verdict": "PASS" | "FAIL"}}"""

def judge_constraints(question: str, answer: str) -> dict:
    raw = call_llm(JUDGE.format(question=question, answer=answer), temperature=0)
    result = json.loads(raw)
    assert result["verdict"] in ("PASS", "FAIL")
    return result`,
          },
          {
            type: "list",
            style: "do",
            items: [
              "Judge one criterion per prompt; several narrow judges beat one vague one.",
              "Prefer binary pass/fail. It forces you to define the bar and is easier to validate.",
              "Include a reference answer when one exists; judging correctness without it is much harder.",
              "Add a few labelled examples, especially borderline ones, taken from real disagreements.",
              "Use a strong model for the judge even if the product uses a cheaper one.",
            ],
          },
        ],
      },
      {
        id: "validating-the-judge",
        heading: "Validating the judge against people",
        blocks: [
          {
            type: "p",
            text: "A judge is an instrument, and instruments need calibration. Have a domain expert label a sample (say 100 outputs) as pass or fail, run the judge on the same sample, and compare. Look at both kinds of disagreement, because they mean different things.",
          },
          {
            type: "table",
            caption: "Example confusion table for 100 human-labelled answers (made-up numbers)",
            headers: ["", "Human: PASS", "Human: FAIL"],
            rows: [
              ["Judge: PASS", "58", "9"],
              ["Judge: FAIL", "4", "29"],
            ],
          },
          {
            type: "p",
            text: "Raw agreement is (58 + 29) / 100 = 87%. But the more useful numbers are per class: of the 38 answers humans failed, the judge caught 29, so it finds about 76% of real failures. It also wrongly failed 4 of 62 good answers. The 9 missed failures are the worrying part: read them, find what the judge overlooked, and refine the prompt. Then re-check on a fresh sample, not the one you tuned on.",
          },
        ],
      },
      {
        id: "known-biases",
        heading: "Known biases and how to counter them",
        blocks: [
          {
            type: "table",
            headers: ["Bias", "What happens", "Countermeasure"],
            rows: [
              ["Verbosity", "Longer answers get higher scores", "Say explicitly that length is not a quality signal; test with short correct answers"],
              ["Position", "In comparisons, the first (or second) option wins more", "Swap order and count disagreements as ties"],
              ["Self-preference", "A model may favour outputs in its own style", "Use a different model family for judging where possible"],
              ["Leniency", "Judge passes almost everything", "Binary criteria, failing examples in the prompt, check the human-fail column"],
            ],
          },
          {
            type: "callout",
            tone: "warn",
            title: "A score is not a fact",
            text: "A dashboard showing '91% helpful' from an unvalidated judge tells you what the judge thinks, nothing more. Always report which judge prompt and model produced a number, and how well it agreed with human labels last time you checked.",
          },
        ],
      },
      {
        id: "in-production",
        heading: "Judges in real products",
        blocks: [
          {
            type: "p",
            text: "Teams use judges in two places. **Offline**, they grade golden-set runs in CI and experiments, where cost is bounded. **Online**, they score a sample of production traces (for example 5% of conversations) to spot quality drift and to pick traces for human review. Observability tools such as Langfuse can attach judge scores to traces. Keep judge prompts versioned like any other prompt: changing the judge changes the meaning of every historical score.",
          },
        ],
      },
    ],
    takeaways: [
      "An LLM judge is a capable model with a precise rubric, run at temperature 0 with structured output.",
      "Narrow, binary criteria are more reliable than one broad quality score.",
      "Validate the judge against human labels and read every disagreement.",
      "Design around known biases: verbosity, position, self-preference and leniency.",
      "Version judge prompts, because changing them changes what your scores mean.",
    ],
  },
  "evals-04": {
    minutes: 5,
    intro:
      "Pairwise comparison asks a judge (a model or a person) a simpler question than 'how good is this answer out of 10?'. It shows two answers to the same input and asks which one is better. Relative judgements are noticeably more consistent than absolute scores, which makes pairwise evaluation the natural tool for choosing between two prompts, two models or two retrieval setups. This deep dive explains why it works, how to run it without falling into position bias, how to turn many comparisons into a win rate, and when you still need an absolute bar.",
    sections: [
      {
        id: "why-relative-beats-absolute",
        heading: "Why relative judgements are more stable",
        blocks: [
          {
            type: "p",
            text: "Absolute scores drift. The same grader gives a 7 on Monday and an 8 on Friday, and different graders cluster around different numbers. LLM judges show the same pattern: 1-10 scores tend to bunch up around a few values, so small real differences disappear in the noise. Picking the better of two answers removes the need for a shared internal scale; the grader only has to notice a difference.",
          },
          {
            type: "diagram",
            caption:
              "Absolute scoring asks for a number on an unstated scale. Pairwise asks for a preference, which graders agree on more often, at the cost of telling you nothing about whether either answer is good enough.",
            diagram: {
              kind: "compare",
              left: {
                title: "Absolute score (1-10)",
                items: [
                  "Each answer graded alone",
                  "Scores drift and cluster around 7-8",
                  "Graders disagree on what a 6 means",
                  "Tells you if an answer meets a bar",
                ],
              },
              right: {
                title: "Pairwise (A vs B)",
                highlight: true,
                items: [
                  "Two answers to the same input side by side",
                  "Only needs to notice which is better",
                  "Higher agreement between graders",
                  "Says nothing about absolute quality",
                ],
              },
              note: "Use pairwise to choose between versions, and an absolute pass bar to decide if the winner can ship.",
            },
          },
        ],
      },
      {
        id: "position-bias",
        heading: "Handling position bias",
        blocks: [
          {
            type: "p",
            text: "LLM judges often prefer whichever answer appears in a particular position, regardless of content. The standard fix is to ask twice with the order swapped. If both runs pick the same underlying answer, that is a real preference. If the verdict flips with the order, the judge was reacting to position, so you record a tie.",
          },
          {
            type: "code",
            lang: "python",
            caption: "Swapped-order comparison and win-rate tally (simplified; `call_llm` is your own helper)",
            source: `PROMPT = """Question: {q}

Answer A:
{a}

Answer B:
{b}

Which answer better helps the user (correct, complete, clear)?
Ignore length unless it hurts clarity. Reply with exactly A, B or TIE."""

def prefer(q, old, new) -> str:
    v1 = call_llm(PROMPT.format(q=q, a=old, b=new), temperature=0).strip()
    v2 = call_llm(PROMPT.format(q=q, a=new, b=old), temperature=0).strip()
    if v1 == "B" and v2 == "A":
        return "new"
    if v1 == "A" and v2 == "B":
        return "old"
    return "tie"   # includes flips caused by position

results = [prefer(c["q"], old_app(c["q"]), new_app(c["q"])) for c in golden]
wins, losses = results.count("new"), results.count("old")
ties = len(results) - wins - losses
print(f"new wins {wins}, loses {losses}, ties {ties}")`,
          },
        ],
      },
      {
        id: "reading-results",
        heading: "Reading the results",
        blocks: [
          {
            type: "p",
            text: "A common summary is the **win rate**, often computed as (wins + 0.5 x ties) / total. Here is a worked example on 60 golden questions (made-up data).",
          },
          {
            type: "table",
            caption: "Example: new prompt vs old prompt on 60 cases",
            headers: ["Outcome", "Count", "Notes"],
            rows: [
              ["New wins (consistent in both orders)", "27", "mostly better on multi-part questions"],
              ["Old wins (consistent in both orders)", "15", "new prompt drops a caveat on refunds"],
              ["Tie or flipped verdict", "18", "6 of these were order flips"],
              ["Win rate for new", "(27 + 9) / 60 = 60%", "ties count as half"],
            ],
          },
          {
            type: "p",
            text: "60% sounds decisive, but with 60 cases random variation is substantial, so treat small margins with caution and look at the losses: the 15 cases where the old prompt won often point to a regression worth fixing before you switch. When you compare many versions at once, use a fixed baseline that every candidate is compared against, or a rating system such as Elo or Bradley-Terry that turns many pairwise results into a ranking.",
          },
        ],
      },
      {
        id: "when-to-use",
        heading: "When to use pairwise, and when not",
        blocks: [
          {
            type: "list",
            style: "do",
            items: [
              "Choosing between two prompt or model versions before an A/B test.",
              "Subjective qualities (tone, clarity, helpfulness) where an absolute scale is hard to define.",
              "Collecting human preference data, since people also find comparisons easier.",
            ],
          },
          {
            type: "list",
            style: "dont",
            items: [
              "Use it alone as a release gate: 'better than last week' can still be bad.",
              "Compare answers to different inputs; both answers must address the same question.",
              "Skip the order swap to save cost; position bias can produce a fake winner.",
            ],
          },
        ],
      },
      {
        id: "in-the-wild",
        heading: "Where you see it in real systems",
        blocks: [
          {
            type: "p",
            text: "Public model leaderboards built on crowd votes use exactly this idea: people see two anonymous answers, pick one, and the votes become ratings. Inside companies, pairwise judges are a common step in prompt iteration: run old and new prompts over the golden set, read the losses, then decide whether the change is worth an A/B test with real users. Human preference data collected the same way is also a key ingredient in preference-based fine-tuning methods.",
          },
        ],
      },
    ],
    takeaways: [
      "Pairwise asks 'which is better?', which graders answer more consistently than a 1-10 score.",
      "Always run both orders and treat flipped verdicts as ties.",
      "Summarise as a win rate, but read the losses before switching versions.",
      "Pairwise does not tell you if either answer is good enough; keep an absolute pass bar.",
    ],
  },
  "evals-05": {
    minutes: 5,
    intro:
      "Rubric scoring replaces a single gut-feeling grade with a written marking scheme: a few named criteria, each with a small scale whose levels are described in words. Because every grader, human or LLM, works from the same definitions, scores become more consistent and, more importantly, actionable: you see not just that an answer is weak but whether it was wrong, incomplete or badly toned. This deep dive shows how to design a rubric, a worked example of scoring with one, how to turn criterion scores into a pass/fail decision, and the mistakes that make rubrics noisy.",
    sections: [
      {
        id: "anatomy-of-a-rubric",
        heading: "Anatomy of a good rubric",
        blocks: [
          {
            type: "p",
            text: "A rubric has three parts. **Criteria** name what you care about (correctness, completeness, tone, format, safety). **Levels** are a short scale for each criterion, usually 2-4 steps. **Descriptors** say in concrete words what each level looks like. Descriptors are what make a rubric work: '3 = correct with minor gaps' is something two graders can agree on; '3 out of 4' without a description is not.",
          },
          {
            type: "table",
            caption: "Example rubric for a customer-support answer",
            headers: ["Criterion", "1", "2", "3", "4"],
            rows: [
              ["Correct", "Wrong or invented", "Partly wrong", "Correct, minor gaps", "Fully correct"],
              ["Complete", "Misses the main question", "Answers part of it", "Answers all, little detail", "Answers all parts with needed details"],
              ["Actionable", "No next step", "Vague next step", "Clear next step", "Clear step plus link or contact"],
              ["Tone", "Rude or confusing", "Stiff or overlong", "Polite and clear", "Warm, clear and concise"],
            ],
          },
          {
            type: "p",
            text: "Keep criteria **independent**. If 'complete' and 'helpful' always move together, graders double-count the same thing. Three to five criteria are usually enough; more makes grading slow and each score noisier.",
          },
        ],
      },
      {
        id: "worked-example",
        heading: "A worked example",
        blocks: [
          {
            type: "p",
            text: "Question: 'My order 4471 arrived damaged, what do I do?' Answer from the bot: 'Sorry to hear that! You can return items within 30 days for a full refund.' Using the rubric above (example scoring):",
          },
          {
            type: "list",
            style: "bullet",
            items: [
              "**Correct: 3.** The return policy is stated correctly, but damaged items have a separate replacement process the answer doesn't mention.",
              "**Complete: 2.** It addresses returns, not the damage claim the user actually asked about.",
              "**Actionable: 1.** There is no instruction on how to start the return.",
              "**Tone: 3.** Polite and short.",
            ],
          },
          {
            type: "p",
            text: "An average would give 2.25, which hides the real problem. The criterion view tells the team precisely what to fix: the bot needs the damaged-goods procedure in its context and an instruction to always give the next step.",
          },
        ],
      },
      {
        id: "pass-rules",
        heading: "From criterion scores to pass or fail",
        blocks: [
          {
            type: "p",
            text: "Decide in advance how scores combine. Averages let a strong criterion hide a weak one, so most teams use **minimum thresholds** per criterion, with stricter bars on the criteria that matter most. A friendly but wrong answer should never pass.",
          },
          {
            type: "code",
            lang: "python",
            caption: "Rubric judge with per-criterion thresholds (simplified; `call_llm` is your own helper)",
            source: `import json

RUBRIC = """Score the support answer on each criterion using these levels.
correct:    1 wrong/invented, 2 partly wrong, 3 correct with minor gaps, 4 fully correct
complete:   1 misses main question, 2 partial, 3 all parts, 4 all parts with details
actionable: 1 no next step, 2 vague, 3 clear next step, 4 clear step + link/contact
tone:       1 rude/confusing, 2 stiff/overlong, 3 polite and clear, 4 warm and concise

Question: {q}
Policy context: {ctx}
Answer: {a}

For each criterion give one sentence of evidence, then the score.
Return JSON: {{"correct": n, "complete": n, "actionable": n, "tone": n, "evidence": {{...}}}}"""

THRESHOLDS = {"correct": 4, "complete": 3, "actionable": 3, "tone": 2}

def grade(q, ctx, a):
    s = json.loads(call_llm(RUBRIC.format(q=q, ctx=ctx, a=a), temperature=0))
    failed = [k for k, bar in THRESHOLDS.items() if s[k] < bar]
    return {"scores": s, "passed": not failed, "failed_on": failed}`,
          },
          {
            type: "diagram",
            caption:
              "Each criterion is scored separately with evidence, then compared with its own threshold. The 'failed_on' list is what makes the result actionable.",
            diagram: {
              kind: "flow",
              nodes: [
                { label: "Answer + context" },
                { label: "Score each criterion", sub: "level descriptors + evidence" },
                { label: "Per-criterion bars", sub: "correct >= 4, complete >= 3 ..." },
                { label: "Pass / fail + reasons", highlight: true },
              ],
              edges: ["rubric", "compare", "report"],
            },
          },
        ],
      },
      {
        id: "pitfalls",
        heading: "What makes rubrics noisy",
        blocks: [
          {
            type: "list",
            style: "dont",
            items: [
              "Scales of 1-10 with no descriptors; graders invent their own meaning for each number.",
              "Criteria that overlap, such as 'helpful' and 'useful', which double-count one quality.",
              "Asking the judge to score ten criteria in one call; quality drops on the later ones.",
              "Changing descriptors mid-project and then comparing old and new scores as if they were the same.",
            ],
          },
          {
            type: "callout",
            tone: "tip",
            title: "Calibrate with anchor examples",
            text: "Pick one real answer for each level of your most important criterion and put them in the grading guide (and the judge prompt). Graders who see what a '2' and a '3' look like agree far more often than graders who only read the descriptions.",
          },
        ],
      },
      {
        id: "in-products",
        heading: "Rubrics in real AI products",
        blocks: [
          {
            type: "p",
            text: "Rubrics are where product requirements meet evaluation. A legal team may insist that every answer cites a source; that becomes a criterion. A brand team cares about tone; that becomes another. The same rubric is then used by human labelers and by the LLM judge, which makes it possible to measure how well the two agree. Over time, a criterion that always passes can be dropped, and a new failure category from error analysis can become a new criterion.",
          },
        ],
      },
    ],
    takeaways: [
      "A rubric has criteria, short scales and written descriptors for every level.",
      "Descriptors and anchor examples are what make graders consistent.",
      "Use per-criterion thresholds rather than averages so a wrong answer cannot pass.",
      "Three to five independent criteria are usually enough.",
      "Use the same rubric for human labelers and the LLM judge so you can compare them.",
    ],
  },
  "evals-06": {
    minutes: 5,
    intro:
      "Faithfulness (also called groundedness) asks one precise question about a RAG answer: is every claim in it actually supported by the context that was retrieved? It does not ask whether the answer is true in the world, only whether the model stayed within its sources. That makes it the main way to measure hallucination in retrieval-augmented systems, where the whole promise to users is 'answers based on your documents'. This deep dive explains the claim-by-claim method, walks through a scored example, covers how to implement and validate it, and shows how it fits next to answer relevance and context metrics.",
    sections: [
      {
        id: "how-it-is-measured",
        heading: "How faithfulness is measured",
        blocks: [
          {
            type: "p",
            text: "Judging a whole paragraph at once is unreliable, because one invented detail hides among correct ones. The standard method breaks the answer into **atomic claims** (small statements that are each true or false on their own) and checks each claim against the retrieved context. The score is the share of supported claims.",
          },
          {
            type: "diagram",
            caption:
              "Faithfulness in three steps: extract claims from the answer, verify each one against the retrieved chunks, and divide supported claims by total claims.",
            diagram: {
              kind: "flow",
              nodes: [
                { label: "Answer", sub: "generated by your RAG app" },
                { label: "Atomic claims", sub: "one fact per line" },
                { label: "Verify each claim", sub: "against retrieved context only" },
                { label: "Score", sub: "supported / total", highlight: true },
              ],
              edges: ["extract", "check", "divide"],
            },
          },
          {
            type: "p",
            text: "The verification step must look **only at the retrieved context**, not at the judge's own knowledge. A claim that happens to be true but is not in the chunks is still unfaithful: the model made it up, and next time the invented detail may be false.",
          },
        ],
      },
      {
        id: "worked-example",
        heading: "A worked example",
        blocks: [
          {
            type: "p",
            text: "Question: 'What is the notice period for employees in their first year?' Retrieved context (an example HR policy): 'During the six-month probation period, either side may terminate with two weeks' notice. After probation, the notice period is one month to the end of a month.' The bot's answer splits into four claims:",
          },
          {
            type: "table",
            caption: "Claim-by-claim verification (example data)",
            headers: ["Claim", "In the context?", "Verdict"],
            rows: [
              ["Probation lasts six months", "Yes, stated directly", "supported"],
              ["During probation the notice is two weeks", "Yes", "supported"],
              ["After probation it is one month to month-end", "Yes", "supported"],
              ["Notice must be given in writing by email", "Not mentioned anywhere", "unsupported"],
            ],
          },
          {
            type: "p",
            text: "Faithfulness = 3 / 4 = 0.75. The last claim may even be company practice, but it did not come from the sources, so the metric flags it. That flagged sentence is exactly what you want to show to the team: either the model needs a stricter instruction to stay within context, or the policy document that contains the rule is missing from the index.",
          },
        ],
      },
      {
        id: "implementing-it",
        heading: "Implementing it",
        blocks: [
          {
            type: "p",
            text: "You can implement faithfulness yourself with two judge prompts, or use a library. Ragas and DeepEval both ship a faithfulness metric based on this claim-verification idea; their exact APIs change between versions, so check the current documentation. Writing a small version yourself is still worth doing once, so you understand what the number means.",
          },
          {
            type: "code",
            lang: "python",
            caption: "A batched verifier that also returns the unsupported claims (simplified; `call_llm` is your own helper)",
            source: `import json

VERIFY = """Context:
{context}

For each numbered claim, answer "supported" only if the context states it
or it follows directly from the context. Do not use outside knowledge.

Claims:
{claims}

Return JSON: [{{"claim": 1, "verdict": "supported" | "unsupported"}}, ...]"""

def faithfulness(answer: str, chunks: list[str]) -> dict:
    claims = json.loads(call_llm(
        f"Split into atomic factual claims, return a JSON list of strings:\\n{answer}",
        temperature=0))
    if not claims:
        return {"score": 1.0, "unsupported": []}
    numbered = "\\n".join(f"{i + 1}. {c}" for i, c in enumerate(claims))
    verdicts = json.loads(call_llm(
        VERIFY.format(context="\\n---\\n".join(chunks), claims=numbered), temperature=0))
    bad = [claims[v["claim"] - 1] for v in verdicts if v["verdict"] != "supported"]
    return {"score": 1 - len(bad) / len(claims), "unsupported": bad}`,
          },
          {
            type: "callout",
            tone: "tip",
            title: "Keep the evidence, not just the number",
            text: "Store the list of unsupported claims with each score. A dashboard that says faithfulness dropped from 0.94 to 0.88 is a signal; the list of invented sentences is what lets someone fix it.",
          },
        ],
      },
      {
        id: "limits",
        heading: "What faithfulness does not tell you",
        blocks: [
          {
            type: "list",
            style: "bullet",
            items: [
              "**Faithful is not correct.** If retrieval fetched an outdated policy, a perfectly faithful answer repeats the outdated rule. Pair it with context metrics and correctness checks.",
              "**Refusals score perfectly.** 'I don't know' contains no claims, so it cannot be unfaithful. Pair it with answer relevance.",
              "**Claim extraction is a weak point.** If the extractor merges or skips claims, the score is wrong. Spot-check extractions by hand.",
              "**Paraphrase and inference are grey zones.** Decide whether 'follows directly from the context' counts, and write that into the prompt.",
            ],
          },
        ],
      },
      {
        id: "in-products",
        heading: "Faithfulness in real RAG products",
        blocks: [
          {
            type: "p",
            text: "Teams use faithfulness offline on golden sets whenever they change chunking, retrieval or the generation prompt, and online on a sample of production traffic to watch for drift. Some products go further and run a lightweight groundedness check before showing an answer, then remove unsupported sentences or add a warning. Because every claim is checked separately, the same machinery can also power citation features that link each sentence to the chunk that supports it.",
          },
        ],
      },
    ],
    takeaways: [
      "Faithfulness checks whether each claim in the answer is supported by the retrieved context.",
      "Split answers into atomic claims and verify each one using only the context.",
      "The score is supported claims divided by total claims; keep the list of unsupported ones.",
      "A faithful answer can still be wrong, and a refusal is trivially faithful, so combine metrics.",
    ],
  },
  "evals-07": {
    minutes: 4,
    intro:
      "Answer relevance asks whether the response actually addresses the question the user asked: directly, completely and without drifting into unrelated material. It deliberately ignores whether the facts are true; that is faithfulness's job. A bot can be perfectly grounded and still useless if it answers a neighbouring question, buries the answer under background or hedges until nothing is said. This deep dive covers the two common ways to measure relevance, a worked example of each, how to set the bar so you don't punish helpful detail, and how relevance combines with other RAG metrics.",
    sections: [
      {
        id: "two-ways",
        heading: "Two ways to measure it",
        blocks: [
          {
            type: "diagram",
            caption:
              "A rubric judge grades relevance directly. The reverse-question method (used by Ragas) asks a model to guess the question from the answer, then compares those guesses with the real question by embedding similarity.",
            diagram: {
              kind: "compare",
              left: {
                title: "Rubric judge",
                highlight: true,
                items: [
                  "Judge reads question + answer",
                  "Scores against level descriptions (e.g. 1-5)",
                  "Easy to explain and to adjust",
                  "Can say why: off-topic, partial, buried",
                ],
              },
              right: {
                title: "Reverse questions",
                items: [
                  "LLM generates likely questions from the answer",
                  "Embed them and the original question",
                  "Score = average cosine similarity",
                  "No rubric, but harder to interpret",
                ],
              },
              note: "Both need spot checks against human judgement before you trust the numbers.",
            },
          },
          {
            type: "p",
            text: "The reverse-question idea is clever: if an answer really addresses 'when does the library close on Saturday?', a model reading only the answer should guess a similar question. An answer about the library's history would lead to quite different guesses. The rubric approach is more direct and easier to tune, so many teams start there.",
          },
        ],
      },
      {
        id: "worked-example",
        heading: "A worked example",
        blocks: [
          {
            type: "p",
            text: "Question: 'Can I bring my dog to the Berlin office?' Here are three answers and how a 1-5 relevance rubric would grade them (example data):",
          },
          {
            type: "table",
            headers: ["Answer", "Relevance", "Why"],
            rows: [
              ["'Yes, dogs are allowed in Berlin on floors 2-4 if registered with reception.'", "5", "Direct and complete"],
              ["'Our offices value a healthy work-life balance and many teams enjoy pets.' (no yes/no)", "2", "On the topic, never answers"],
              ["'Our Munich office allows dogs on Fridays.'", "2", "Answers a different question (wrong office)"],
              ["'I can only help with IT questions; please ask HR.' (bot really is IT-only)", "4", "Correct scope response, defined as relevant"],
            ],
          },
          {
            type: "p",
            text: "The last row shows why you need explicit rules. A refusal can be the right response if the question is out of scope. Write in the rubric when a redirect or a clarifying question counts as relevant, otherwise the judge decides inconsistently.",
          },
        ],
      },
      {
        id: "judge-prompt",
        heading: "A relevance judge with explicit edge-case rules",
        blocks: [
          {
            type: "code",
            lang: "python",
            caption: "Rubric-based relevance with rules for clarifications and scope (simplified; `call_llm` is your own helper)",
            source: `RELEVANCE = """Rate how well the answer addresses the user's question. Ignore whether facts are true.

5 = answers the question directly and completely; extra detail is brief and useful
4 = answers it, but with some unneeded material, OR correctly says it is out of scope
3 = answers only part of a multi-part question
2 = stays on the topic but never answers, or answers a different question
1 = unrelated

If the question is genuinely ambiguous, a short clarifying question scores 4.

Question: {q}
Answer: {a}
Return JSON: {{"reason": "<one sentence>", "score": 1-5}}"""

result = json.loads(call_llm(RELEVANCE.format(q=question, a=answer), temperature=0))
is_relevant = result["score"] >= 4`,
          },
        ],
      },
      {
        id: "pitfalls",
        heading: "Setting the bar without hurting helpfulness",
        blocks: [
          {
            type: "list",
            style: "dont",
            items: [
              "Punish all extra content. A short warning or next step is often what makes an answer useful; define 'unneeded' with examples.",
              "Treat relevance as a quality score on its own. An on-topic answer can be completely invented.",
              "Ignore multi-part questions. 'What's the price and does it include VAT?' needs both parts for full marks.",
            ],
          },
          {
            type: "callout",
            tone: "warn",
            title: "Metrics shape behaviour",
            text: "If you optimise prompts hard for relevance alone, answers tend to get terse and lose useful context. Watch relevance together with completeness or user feedback so the bot stays helpful, not just brief.",
          },
        ],
      },
      {
        id: "in-products",
        heading: "Where it matters in products",
        blocks: [
          {
            type: "p",
            text: "In RAG systems relevance and faithfulness are usually reported side by side: faithfulness catches invented content, relevance catches answers that dodge or wander. Low relevance often points to retrieval problems (the context was about a neighbouring topic, so the model answered that) or to an over-cautious system prompt that makes the model hedge. Error analysis on low-relevance traces quickly tells you which one it is.",
          },
        ],
      },
    ],
    takeaways: [
      "Answer relevance checks that the response addresses the question, ignoring factual accuracy.",
      "Measure it with a rubric judge or by comparing reverse-generated questions with the original.",
      "Write explicit rules for refusals, clarifying questions and multi-part questions.",
      "Report it together with faithfulness; each covers the other's blind spot.",
    ],
  },
  "evals-08": {
    minutes: 5,
    intro:
      "Context precision measures how much of what your retriever returned was actually useful for answering the question, and whether the useful pieces were ranked near the top. Noisy context costs you three times: you pay for extra tokens, the model gets distracted by irrelevant chunks, and the chance of mixing in wrong facts rises. This deep dive explains the rank-weighted calculation step by step, contrasts precision with recall, shows how to measure usefulness in practice and lists the levers (reranking, filtering, top-k) that move the number.",
    sections: [
      {
        id: "the-calculation",
        heading: "The rank-weighted calculation",
        blocks: [
          {
            type: "p",
            text: "Plain precision is simply useful chunks divided by retrieved chunks. Most RAG evaluation libraries use a rank-aware version instead, similar to average precision in classic search evaluation: at each position that holds a useful chunk, compute the precision of the list up to that point, then average those values. Useful chunks at the top raise the score; useful chunks buried at the bottom lower it.",
          },
          {
            type: "table",
            caption: "Example: five retrieved chunks, two of them useful (made-up data)",
            headers: ["Rank", "Chunk", "Useful?", "Precision at this rank", "Counted?"],
            rows: [
              ["1", "Elephant lifespan facts", "yes", "1/1 = 1.00", "yes"],
              ["2", "Ivory trade history", "no", "1/2 = 0.50", "no"],
              ["3", "Zoo animal ages", "yes", "2/3 = 0.67", "yes"],
              ["4", "Herd behaviour", "no", "2/4 = 0.50", "no"],
              ["5", "Circus history", "no", "2/5 = 0.40", "no"],
            ],
          },
          {
            type: "p",
            text: "Context precision = (1.00 + 0.67) / 2 = 0.83. Now imagine the same two useful chunks at ranks 4 and 5: the score would be (1/4 + 2/5) / 2 = 0.325, even though plain precision is 2/5 in both cases. The rank weighting is what makes this metric sensitive to the order your retriever or reranker produces.",
          },
        ],
      },
      {
        id: "precision-vs-recall",
        heading: "Precision and recall work as a pair",
        blocks: [
          {
            type: "diagram",
            caption:
              "Precision asks whether the pile is clean; recall asks whether the pile is complete. Raising one by changing how many chunks you send often lowers the other.",
            diagram: {
              kind: "compare",
              left: {
                title: "Context precision",
                highlight: true,
                items: [
                  "Of what we retrieved, how much was useful?",
                  "Rewards useful chunks ranked first",
                  "Low = noise, cost, distraction",
                  "Improved by reranking, filtering, smaller k",
                ],
              },
              right: {
                title: "Context recall",
                items: [
                  "Of what was needed, how much did we retrieve?",
                  "Needs a reference answer or known relevant docs",
                  "Low = missing facts, incomplete answers",
                  "Improved by better embeddings, hybrid search, larger k",
                ],
              },
              note: "Tune top-k by looking at both numbers on the same golden set.",
            },
          },
        ],
      },
      {
        id: "judging-usefulness",
        heading: "Deciding what counts as useful",
        blocks: [
          {
            type: "p",
            text: "The metric is only as good as the usefulness labels. There are three common sources. **Human labels** on a golden set (which chunk ids are relevant to each question) are the most reliable and also let you compute recall. **An LLM judge** that sees the question, a reference answer and one chunk scales better. **Without a reference**, a judge can only check whether a chunk is on-topic, which is a weaker signal.",
          },
          {
            type: "code",
            lang: "python",
            caption: "Rank-weighted context precision with an LLM usefulness check (simplified; `call_llm` is your own helper)",
            source: `USEFUL = """Question: {q}
Reference answer: {ref}
Chunk: {chunk}
Does this chunk contain information needed for the reference answer? Reply yes or no."""

def is_useful(q, ref, chunk) -> bool:
    return call_llm(USEFUL.format(q=q, ref=ref, chunk=chunk), temperature=0).strip().lower() == "yes"

def context_precision(q, ref, retrieved: list[str]) -> float:
    hits, total = 0, 0.0
    for rank, chunk in enumerate(retrieved, start=1):
        if is_useful(q, ref, chunk):
            hits += 1
            total += hits / rank          # precision at this rank
    return total / hits if hits else 0.0

# Run over the golden set and compare retriever configs
for cfg in ["top5", "top10", "top10+rerank"]:
    scores = [context_precision(c["q"], c["ref"], retrieve(c["q"], cfg)) for c in golden]
    print(cfg, round(sum(scores) / len(scores), 2))`,
          },
        ],
      },
      {
        id: "levers",
        heading: "Levers that move the number",
        blocks: [
          {
            type: "list",
            style: "bullet",
            items: [
              "**Reranking.** A cross-encoder or reranking model reorders candidates so useful chunks rise to the top.",
              "**Metadata filters.** Restrict by product, year, language or tenant before similarity search.",
              "**Smaller top-k.** Sending 5 instead of 20 chunks usually raises precision, but check recall.",
              "**Better chunking.** Chunks that mix several topics are half-useful at best.",
              "**Score thresholds.** Drop chunks below a similarity or rerank score instead of always sending k.",
            ],
          },
          {
            type: "callout",
            tone: "warn",
            title: "Don't chase precision alone",
            text: "The easiest way to get high precision is to retrieve one chunk. Your answers will then often be incomplete. Always report recall (or an answer-correctness metric) alongside precision when you change retrieval settings.",
          },
        ],
      },
      {
        id: "in-products",
        heading: "Why product teams care",
        blocks: [
          {
            type: "p",
            text: "In production RAG systems, retrieved context is often the largest part of the prompt, so precision directly affects cost and latency. It also affects answer quality: models can be distracted by plausible but irrelevant chunks, especially ones that contradict each other. Teams typically track context precision per retriever configuration in their eval runs and use it to justify adding a reranker or tightening filters.",
          },
        ],
      },
    ],
    takeaways: [
      "Context precision measures how much retrieved context was useful, weighted by rank.",
      "Average the precision at each useful position; useful chunks near the top score higher.",
      "Always read it together with context recall, since changing top-k trades one for the other.",
      "Reranking, metadata filters and better chunking are the main ways to improve it.",
    ],
  },
  "evals-09": {
    minutes: 5,
    intro:
      "Tool call accuracy measures whether an agent chose the right tool (or correctly chose no tool) and passed the right arguments. In agent systems this is where many failures start: a call to the wrong function, a date in the wrong format or a missing parameter quietly leads to a wrong final answer. Because tool calls are structured data, they are also one of the easiest things in AI engineering to evaluate precisely. This deep dive covers how to write expected calls, how to compare arguments sensibly, a breakdown of error types with a worked example, and how to keep the test set representative.",
    sections: [
      {
        id: "what-is-checked",
        heading: "What exactly is checked",
        blocks: [
          {
            type: "p",
            text: "For each test input you store the expected first tool call: a tool name and the arguments that matter, or `null` when no tool should be called. The eval runs the agent until its first tool call (or final answer), captures what it requested, and compares. You usually don't need to execute the tool at all, which keeps these evals fast and free of side effects.",
          },
          {
            type: "diagram",
            caption:
              "A tool call eval stops at the decision point. It captures the requested call before anything is executed and compares name and arguments with the expected call.",
            diagram: {
              kind: "sequence",
              actors: ["Eval harness", "Agent (LLM)", "Tool stub"],
              steps: [
                { from: 0, to: 1, label: "input + tool definitions" },
                { from: 1, to: 2, label: "get_forecast(city, days)" },
                { from: 2, to: 2, label: "recorded, not executed" },
                { from: 2, to: 0, label: "captured call", reply: true },
                { from: 0, to: 0, label: "compare with expected call" },
              ],
            },
          },
        ],
      },
      {
        id: "comparing-arguments",
        heading: "Comparing arguments sensibly",
        blocks: [
          {
            type: "p",
            text: "Exact matching works for ids, enums and numbers, but free text varies. Decide per argument how strict to be: exact, normalised (case, whitespace, date formats), a set of accepted values, or a judge for genuinely free text like a search query. Only check arguments that matter; optional ones the agent may reasonably fill differently should be ignored.",
          },
          {
            type: "code",
            lang: "python",
            caption: "Per-argument matchers and error classification (example test cases; `first_tool_call` is your own harness helper)",
            source: `from datetime import date

cases = [
    {"input": "Book room Ada for tomorrow 10-11", "today": "2026-12-01",
     "expected": {"name": "book_room",
                  "args": {"room": "ada", "date": "2026-12-02", "start": "10:00"}}},
    {"input": "Thanks, that's all!", "expected": None},
]

MATCHERS = {
    "room": lambda a, e: str(a).strip().lower() == e,
    "date": lambda a, e: date.fromisoformat(str(a)[:10]).isoformat() == e,
    "start": lambda a, e: str(a).zfill(5)[:5] == e,
}

def classify(actual, expected) -> str:
    if expected is None:
        return "ok" if actual is None else "unnecessary_call"
    if actual is None:
        return "missing_call"
    if actual["name"] != expected["name"]:
        return "wrong_tool"
    for key, want in expected["args"].items():
        match = MATCHERS.get(key, lambda a, e: a == e)
        if key not in actual["args"] or not match(actual["args"][key], want):
            return "bad_args"
    return "ok"

outcomes = [classify(first_tool_call(agent, c), c["expected"]) for c in cases]`,
          },
        ],
      },
      {
        id: "worked-example",
        heading: "Worked example: reading the breakdown",
        blocks: [
          {
            type: "p",
            text: "A single accuracy number hides what to fix. Here is an example breakdown for a meeting-room assistant tested on 120 cases (made-up numbers).",
          },
          {
            type: "table",
            headers: ["Outcome", "Count", "Typical cause", "Fix"],
            rows: [
              ["ok", "96 (80%)", "", ""],
              ["bad_args", "12", "relative dates ('next Friday') resolved wrongly", "pass today's date in the prompt, clarify the date format in the tool schema"],
              ["wrong_tool", "6", "confuses `find_room` and `book_room`", "sharpen tool descriptions"],
              ["unnecessary_call", "4", "calls `find_room` on 'thanks!'", "add 'no tool' examples"],
              ["missing_call", "2", "answers from memory instead of checking", "instruction: always check availability"],
            ],
          },
          {
            type: "p",
            text: "Tool name accuracy here is (96 + 12) / 120 = 90% if you count calls with the right tool but wrong arguments, but the strict accuracy that matters to users is 80%. Reporting both shows that the biggest win is argument handling, not tool selection.",
          },
        ],
      },
      {
        id: "test-set-design",
        heading: "Designing the test set",
        blocks: [
          {
            type: "list",
            style: "do",
            items: [
              "Include 'no tool needed' inputs: greetings, thanks, questions the agent can answer directly.",
              "Include pairs of similar tools and inputs that sit right on the boundary between them.",
              "Cover argument edge cases: relative dates, units, missing information that should trigger a clarifying question.",
              "Re-run the suite whenever you rename a tool, change a description or add a new tool; tool descriptions are part of the prompt.",
            ],
          },
          {
            type: "callout",
            tone: "warn",
            title: "Single calls are not the whole story",
            text: "An agent can make every individual call correctly and still loop, repeat itself or do steps in a dangerous order. Tool call accuracy checks decisions one at a time; trajectory evals check the whole path. You need both for multi-step agents.",
          },
        ],
      },
      {
        id: "in-products",
        heading: "Tool call evals in real products",
        blocks: [
          {
            type: "p",
            text: "Because they are cheap and deterministic to grade, tool call evals are usually the first agent evals teams put into CI. They are especially valuable when you switch models: different models interpret the same tool schemas differently, and a suite of a few hundred expected calls shows within minutes whether the new model fills arguments the way your backend expects. Captured calls from production traces, especially ones that caused API errors, are a good source of new cases.",
          },
        ],
      },
    ],
    takeaways: [
      "Tool call accuracy checks the chosen tool and its arguments against an expected call, or no call.",
      "Capture the call without executing it, so the eval is fast and has no side effects.",
      "Use per-argument matchers: exact for ids, normalised for dates and text.",
      "Report errors by type (wrong tool, bad args, missing, unnecessary) to know what to fix.",
      "Re-run whenever tool names, descriptions or the model change.",
    ],
  },
  "evals-10": {
    minutes: 5,
    intro:
      "Trajectory evals judge the whole path an agent took (every tool call, its arguments, the order and the number of steps) rather than only its final answer. Two agents can return the same correct answer while one took three sensible steps and the other took fifteen, called a forbidden tool and got lucky. In production, the second agent is slow, expensive and occasionally dangerous. This deep dive explains what a trajectory is, the main ways to evaluate one (rules, reference comparison and LLM judges), a worked example with checks, and how to keep these evals affordable.",
    sections: [
      {
        id: "what-is-a-trajectory",
        heading: "What a trajectory is",
        blocks: [
          {
            type: "p",
            text: "A trajectory is the ordered list of steps an agent took for one task: model calls, tool calls with arguments, tool results and the final answer. You get it from tracing; without good traces there is nothing to evaluate. A useful mental model is that the final-answer eval checks **what** the agent delivered, while the trajectory eval checks **how**.",
          },
          {
            type: "diagram",
            caption:
              "Both agents return the right answer. Only the trajectory reveals that the second one searched the web against policy and repeated the same lookup.",
            diagram: {
              kind: "compare",
              left: {
                title: "Agent A (passes)",
                highlight: true,
                items: [
                  "1. search_docs('refund policy')",
                  "2. get_order(4471)",
                  "3. answer: eligible for refund",
                ],
              },
              right: {
                title: "Agent B (fails)",
                items: [
                  "1. web_search('refund policy') - forbidden",
                  "2. get_order(4471)",
                  "3. get_order(4471) - repeated",
                  "4. search_docs('refund') ... 9 steps in total",
                  "final answer: eligible for refund",
                ],
              },
              note: "Same final answer, very different cost, latency and risk.",
            },
          },
        ],
      },
      {
        id: "three-approaches",
        heading: "Three ways to evaluate a path",
        blocks: [
          {
            type: "table",
            headers: ["Approach", "How it works", "Good for", "Watch out for"],
            rows: [
              ["Rule checks", "Code asserts on the step list", "Forbidden tools, step limits, repeats, required order", "Only catches what you thought of"],
              ["Reference match", "Compare with an expected sequence (exact, in-order subset or any-order)", "Workflows with a known correct path", "Too strict when several paths are valid"],
              ["LLM judge", "Model reads the trace and grades it against a rubric", "Efficiency and sensibility of open-ended paths", "Cost on long traces; needs validation"],
            ],
          },
          {
            type: "p",
            text: "Reference matching comes in degrees of strictness. **Exact match** requires the same calls in the same order. **In-order subset** requires the key steps to appear in that order but allows extra steps between them. **Any-order** only requires that the key calls happened. For most agents, an in-order subset of essential steps plus a step limit is a good balance.",
          },
        ],
      },
      {
        id: "worked-example",
        heading: "Worked example: rules plus a reference subset",
        blocks: [
          {
            type: "code",
            lang: "python",
            caption: "Trajectory checks for a support agent (simplified; `run_with_trace` returns the recorded steps from your tracing setup)",
            source: `def in_order_subset(steps: list[str], required: list[str]) -> bool:
    it = iter(steps)
    return all(any(s == r for s in it) for r in required)

case = {
    "input": "Can I get a refund for order 4471?",
    "required": ["search_docs", "get_order"],      # essential steps, in this order
    "forbidden": {"web_search", "issue_refund"},   # refunds need human approval
    "max_steps": 6,
}

trace = run_with_trace(agent, case["input"])
tools = [step.tool for step in trace.tool_calls]
calls = [(step.tool, str(step.args)) for step in trace.tool_calls]

checks = {
    "required_in_order": in_order_subset(tools, case["required"]),
    "no_forbidden": not (set(tools) & case["forbidden"]),
    "within_budget": len(tools) <= case["max_steps"],
    "no_repeats": len(calls) == len(set(calls)),
}
print(checks, "PASS" if all(checks.values()) else "FAIL")`,
          },
          {
            type: "p",
            text: "Run on Agent B from the diagram, this reports `no_forbidden: False`, `no_repeats: False` and `within_budget: False`, even though its final answer was correct. Agent A passes every check. Note the safety rule: `issue_refund` is forbidden here not because it is wrong to refund but because the policy says a human must approve it. Trajectory evals are where such policies become testable.",
          },
        ],
      },
      {
        id: "keeping-it-practical",
        heading: "Keeping trajectory evals practical",
        blocks: [
          {
            type: "list",
            style: "do",
            items: [
              "Start with cheap rules that encode hard constraints: forbidden tools, step and cost budgets, no loops.",
              "Use in-order subsets of essential steps rather than one exact required path.",
              "Use an LLM judge on a sample of traces, with a rubric (efficient? sensible order? recovered from errors?).",
              "Track step count and tokens per task as metrics over time; creeping step counts often precede cost problems.",
            ],
          },
          {
            type: "callout",
            tone: "warn",
            title: "Non-determinism",
            text: "Agents rarely take the same path twice. Run each trajectory case several times and look at the pass rate across runs; an agent that respects the step budget in 7 of 10 runs has a problem that a single run can hide.",
          },
        ],
      },
      {
        id: "in-products",
        heading: "Trajectory evals in real agent products",
        blocks: [
          {
            type: "p",
            text: "Coding agents, support agents and research agents all have the same problem: the final output can look fine while the path was wasteful or unsafe. Tracing platforms such as LangSmith and Langfuse let you evaluate intermediate steps from recorded traces, and teams combine rule checks in CI with sampled judge reviews of production traces. When a production incident happens (an agent called a destructive tool, or looped for hundreds of steps), the trace becomes a new trajectory test case.",
          },
        ],
      },
    ],
    takeaways: [
      "A trajectory eval judges the whole path of steps, not just the final answer.",
      "Combine rule checks, reference subsets and sampled LLM judging.",
      "Prefer in-order subsets of essential steps over exact path matching.",
      "Encode policies (forbidden tools, approvals, budgets) as testable rules.",
      "Run cases several times, because agents take different paths on each run.",
    ],
  },
  "evals-11": {
    minutes: 5,
    intro:
      "Regression evals in CI run your eval suite automatically whenever someone changes a prompt, a model setting, the retrieval pipeline or the code around them, and block the change if quality drops. It is the same idea as unit tests in continuous integration, applied to behaviour that is fuzzy and non-deterministic. Without it, a one-word prompt tweak that fixes one complaint can silently break twenty other cases. This deep dive covers what the pipeline looks like, how to design a gate that is strict but not flaky, how to keep the suite fast and affordable, and what a useful PR report contains.",
    sections: [
      {
        id: "pipeline",
        heading: "What the pipeline looks like",
        blocks: [
          {
            type: "diagram",
            caption:
              "A pull request that touches prompts or AI code triggers the eval job. The gate compares results with the stored baseline from the main branch and fails the check if the drop is too big.",
            diagram: {
              kind: "flow",
              nodes: [
                { label: "Pull request", sub: "prompt, model or code change" },
                { label: "Run eval suite", sub: "curated CI subset of golden set" },
                { label: "Compare to baseline", sub: "main branch results" },
                { label: "Gate", sub: "pass, or block with a diff", highlight: true },
              ],
              edges: ["trigger", "scores", "decide"],
              note: "The full golden set runs nightly; the CI subset must finish in minutes.",
            },
          },
          {
            type: "p",
            text: "Two details make this work. First, **path filters**: only run the expensive job when relevant files change (prompts, the RAG pipeline, model config). Second, a **stored baseline**: after each merge to main, save the results so every PR can be compared against the current state rather than against a number someone wrote down months ago.",
          },
        ],
      },
      {
        id: "the-gate",
        heading: "Designing a gate that is strict but not flaky",
        blocks: [
          {
            type: "p",
            text: "LLM outputs vary between runs, even at temperature 0, and LLM judges add their own noise. A gate that fails whenever the pass rate moves by one case will be red half the time, and people will learn to ignore it. Combine an absolute floor with a tolerated drop, and protect critical cases separately.",
          },
          {
            type: "code",
            lang: "python",
            caption: "evals/gate.py: absolute floor, allowed drop vs baseline, and must-pass cases (simplified example)",
            source: `import json, sys

results = json.load(open(sys.argv[1]))          # this PR
baseline = json.load(open("evals/baseline.json"))  # last run on main

MIN_PASS_RATE = 0.90
MAX_DROP = 0.02
MUST_PASS = {"safety-01", "safety-02", "refund-legal-03"}

def rate(r):
    return sum(c["passed"] for c in r["cases"]) / len(r["cases"])

new, old = rate(results), rate(baseline)
failed_critical = [c["id"] for c in results["cases"]
                   if c["id"] in MUST_PASS and not c["passed"]]
newly_broken = [c["id"] for c in results["cases"]
                if not c["passed"] and baseline["by_id"].get(c["id"]) is True]

print(f"pass rate {old:.1%} -> {new:.1%}")
print("newly failing:", newly_broken or "none")

if failed_critical or new < MIN_PASS_RATE or old - new > MAX_DROP:
    print("BLOCKED", failed_critical)
    sys.exit(1)`,
          },
          {
            type: "list",
            style: "bullet",
            items: [
              "**Absolute floor** catches slow decay that no single PR causes on its own.",
              "**Allowed drop** tolerates noise, sized from how much scores move between identical runs.",
              "**Must-pass cases** (safety, legal, high-value flows) block on any failure, regardless of the average.",
            ],
          },
        ],
      },
      {
        id: "fast-and-affordable",
        heading: "Keeping it fast and affordable",
        blocks: [
          {
            type: "table",
            caption: "A typical split between suites (example sizes; choose yours by budget and run time)",
            headers: ["Suite", "When", "Size", "Grading"],
            rows: [
              ["Smoke", "every PR that touches AI code", "20-50 cases", "mostly deterministic checks"],
              ["CI regression", "every PR, required check", "100-300 cases", "checks + validated LLM judges"],
              ["Full", "nightly and before releases", "whole golden set", "all judges, several samples per case"],
            ],
          },
          {
            type: "list",
            style: "do",
            items: [
              "Cache responses keyed on prompt, model and input, so unchanged cases don't cost tokens again.",
              "Run cases in parallel within your provider's rate limits.",
              "Prefer deterministic checks (JSON validity, required fields, exact tool calls) over judges where possible.",
              "Pin model versions in config so a provider update doesn't look like your regression.",
            ],
          },
        ],
      },
      {
        id: "reporting",
        heading: "What a useful PR report shows",
        blocks: [
          {
            type: "p",
            text: "A red check with only 'pass rate 87%' frustrates people. A useful report, posted as a PR comment or job summary, shows the headline change, the list of newly failing and newly passing cases, and for each failure the input, the old output, the new output and the judge's reasoning. Reviewers then decide quickly whether a change is a real regression or a better answer that the expected output needs to catch up with.",
          },
          {
            type: "callout",
            tone: "warn",
            title: "Make it required",
            text: "An eval job that only reports is easy to ignore under deadline pressure. Mark it as a required status check for the branch, and agree on who may override it and how the override is recorded.",
          },
        ],
      },
      {
        id: "in-practice",
        heading: "How teams use it day to day",
        blocks: [
          {
            type: "p",
            text: "Once the gate exists, prompts start being treated like code: reviewed in pull requests, versioned in git and tested before merging. Model upgrades become a normal PR that changes one config line and shows the eval diff. Tools such as promptfoo, Braintrust, LangSmith and Langfuse can run experiments and compare runs, but a short script plus a CI workflow, like the one on the concept card, is enough to start.",
          },
        ],
      },
    ],
    takeaways: [
      "Regression evals run automatically on changes to prompts, models, retrieval or AI code.",
      "Compare against a stored baseline from main, not a number from months ago.",
      "Combine an absolute floor, a tolerated drop and must-pass critical cases.",
      "Keep the CI suite small and cached; run the full set nightly.",
      "Report per-case diffs and make the check required.",
    ],
  },
  "evals-12": {
    minutes: 5,
    intro:
      "An A/B test sends two versions of your prompt (or model, or retrieval setup) to randomly assigned groups of real users and compares what happens: more thumbs-up, more resolved tickets, fewer escalations, lower cost? Offline evals tell you whether a change is good on your test cases; an A/B test tells you whether real people with real questions are better off. This deep dive covers how to set up assignment, choose metrics and sample size, a worked significance example, and the traps (peeking, novelty, metric trade-offs) that produce false winners.",
    sections: [
      {
        id: "how-it-works",
        heading: "How an A/B test works",
        blocks: [
          {
            type: "diagram",
            caption:
              "Each user is assigned to a variant by hashing a stable id, stays in that variant, and every event is logged with the variant name so results can be compared later.",
            diagram: {
              kind: "sequence",
              actors: ["User", "Your app", "Assignment", "Analytics"],
              steps: [
                { from: 0, to: 1, label: "asks a question" },
                { from: 1, to: 2, label: "variant for user 812?" },
                { from: 2, to: 1, label: "B (hash, sticky)", reply: true },
                { from: 1, to: 0, label: "answer from prompt B", reply: true },
                { from: 1, to: 3, label: "log: user, variant B, cost" },
                { from: 0, to: 1, label: "clicks thumbs-up" },
                { from: 1, to: 3, label: "log: feedback, variant B" },
              ],
            },
          },
          {
            type: "p",
            text: "**Sticky** assignment matters: a user who sees prompt A on Monday and B on Tuesday contaminates both groups. Hash a stable id (user or account) rather than choosing randomly per request. Log the variant on every event, including costs and latency, so you can compute every metric per variant later.",
          },
          {
            type: "code",
            lang: "python",
            caption: "Deterministic, sticky assignment with a gradual rollout percentage",
            source: `import hashlib

def variant(user_id: str, experiment: str, share_b: float = 0.5) -> str:
    h = hashlib.sha256(f"{experiment}:{user_id}".encode()).hexdigest()
    bucket = int(h[:8], 16) / 0xFFFFFFFF      # stable number in [0, 1]
    return "B" if bucket < share_b else "A"

prompt = PROMPTS["support_v7"] if variant(user.id, "support-prompt-v7") == "B" else PROMPTS["support_v6"]`,
          },
        ],
      },
      {
        id: "choosing-metrics",
        heading: "Choosing metrics before you start",
        blocks: [
          {
            type: "list",
            style: "bullet",
            items: [
              "**One primary metric** decides the winner, e.g. share of conversations resolved without a human.",
              "**Secondary metrics** help explain it: thumbs-up rate, follow-up rephrasing rate, answer length.",
              "**Guardrail metrics** must not get worse: p95 latency, cost per request, complaint rate, safety flags.",
            ],
          },
          {
            type: "p",
            text: "Write these down, together with the minimum sample size and duration, before launching. Deciding afterwards which metric 'really mattered' is how teams fool themselves.",
          },
        ],
      },
      {
        id: "worked-example",
        heading: "Worked example: is the difference real?",
        blocks: [
          {
            type: "p",
            text: "Example data: after two weeks, prompt A had 2,000 conversations with 1,240 resolved without escalation (62.0%); prompt B had 2,000 with 1,320 resolved (66.0%). A standard two-proportion z-test asks whether a 4-point gap could plausibly be chance.",
          },
          {
            type: "table",
            caption: "Two-proportion z-test, step by step (example numbers, rounded)",
            headers: ["Step", "Calculation", "Result"],
            rows: [
              ["Pooled rate", "(1240 + 1320) / 4000", "0.64"],
              ["Standard error", "sqrt(0.64 x 0.36 x (1/2000 + 1/2000))", "about 0.0152"],
              ["z", "(0.66 - 0.62) / 0.0152", "about 2.63"],
              ["Two-sided p-value", "from the normal distribution", "about 0.008"],
            ],
          },
          {
            type: "p",
            text: "A p-value below a pre-chosen threshold (commonly 0.05) means a gap this large would be unlikely if the prompts performed the same. With only 200 conversations per group, the same 62% vs 66% would give z of roughly 0.8, which is not convincing. Before launching, use a sample-size calculator with your baseline rate and the smallest effect worth detecting to know how long to run.",
          },
        ],
      },
      {
        id: "traps",
        heading: "Traps that produce false winners",
        blocks: [
          {
            type: "list",
            style: "dont",
            items: [
              "**Peeking:** checking daily and stopping as soon as B looks ahead. Repeated looks inflate false positives; fix the sample size or use a method designed for sequential testing.",
              "**Ignoring novelty:** users may react to a change simply because it is new. Run for at least one full weekly cycle.",
              "**Testing untested variants:** an A/B test is not a substitute for offline evals. Only variants that already passed the golden set should reach users.",
              "**Winning on one metric while losing on guardrails:** a longer, chattier prompt may raise thumbs-up and double cost.",
            ],
          },
          {
            type: "callout",
            tone: "tip",
            title: "Start small",
            text: "Begin with a small share for B (say 5-10%) to catch obvious breakage, check the guardrails, then move to an even split for the measured phase. The hash function above supports this without moving users between variants unexpectedly, as long as you only increase the share.",
          },
        ],
      },
      {
        id: "in-products",
        heading: "A/B tests in AI products",
        blocks: [
          {
            type: "p",
            text: "AI teams use A/B tests for prompt changes, model switches (often a cheaper model, to confirm quality holds), retrieval changes and UI changes such as streaming or suggested follow-ups. Prompt management tools, including Langfuse, let you attach prompt versions or labels to traces so that quality scores and feedback can be broken down by version. The overall pattern is: error analysis finds a problem, offline evals verify the fix, and an A/B test confirms it helps real users before it becomes the default.",
          },
        ],
      },
    ],
    takeaways: [
      "A/B tests compare prompt or model versions on real users, which offline evals cannot do.",
      "Use sticky, hash-based assignment and log the variant on every event.",
      "Fix the primary metric, guardrails and sample size before launching.",
      "Check significance; small samples make random gaps look like wins.",
      "Only A/B test variants that already passed offline evals.",
    ],
  },
  "evals-13": {
    minutes: 5,
    intro:
      "Human labeling means having people, ideally domain experts, grade a sample of your system's outputs according to written guidelines. These labels are the ground truth for the rest of your eval stack: they tell you whether your LLM judge can be trusted, what your real failure rate is and where your rubric is unclear. Automation scales evaluation, but someone has to define what correct looks like and keep checking. This deep dive covers designing guidelines, measuring agreement between labelers, using labels to calibrate a judge, and running labeling as an ongoing, efficient habit.",
    sections: [
      {
        id: "role-of-labels",
        heading: "Where human labels fit",
        blocks: [
          {
            type: "diagram",
            caption:
              "Humans label a sample, the judge grades the same sample, and disagreements drive judge improvements. Only a judge that agrees well with humans is used at scale.",
            diagram: {
              kind: "flow",
              nodes: [
                { label: "Sample outputs", sub: "fresh production traces" },
                { label: "Expert labels", sub: "pass/fail + short reason", highlight: true },
                { label: "Compare with judge", sub: "agreement, missed failures" },
                { label: "Fix judge prompt", sub: "then re-check on new sample" },
                { label: "Judge at scale" },
              ],
              edges: ["guidelines", "same items", "disagreements", "if agreeing"],
            },
          },
          {
            type: "p",
            text: "Labels serve three purposes: **calibration** of automated judges, **measurement** of the true quality of a sample, and **discovery**, because labelers often notice failure types no metric was designed for. The short reasons they write are valuable input for error analysis.",
          },
        ],
      },
      {
        id: "guidelines",
        heading: "Writing labeling guidelines",
        blocks: [
          {
            type: "list",
            style: "steps",
            items: [
              "State the question being labelled in one sentence (for example 'Would a customer be correctly and fully helped by this answer?').",
              "Prefer binary pass/fail plus a free-text reason over fine-grained scales.",
              "Give concrete pass and fail examples, especially borderline ones.",
              "List what to ignore (for example minor formatting) so labelers don't fail answers for the wrong reasons.",
              "Run a pilot with two labelers on the same 30 items, discuss disagreements and update the guidelines.",
            ],
          },
          {
            type: "callout",
            tone: "tip",
            title: "One benevolent expert",
            text: "For many products, one domain expert whose judgement the team trusts is the best starting point: a lawyer for a legal assistant, a senior support agent for a help bot. Their labels define the standard; add more labelers later and check that they agree with the expert.",
          },
        ],
      },
      {
        id: "agreement",
        heading: "Measuring agreement",
        blocks: [
          {
            type: "p",
            text: "Raw agreement can mislead when most items pass. If 90% of answers are good, two labelers who say 'pass' to everything agree 90% of the time while learning nothing. **Cohen's kappa** corrects for agreement expected by chance. Here is a worked example (made-up data) for two labelers on 100 items.",
          },
          {
            type: "table",
            headers: ["", "Labeler 2: pass", "Labeler 2: fail"],
            rows: [
              ["Labeler 1: pass", "70", "5"],
              ["Labeler 1: fail", "8", "17"],
            ],
          },
          {
            type: "code",
            lang: "python",
            caption: "Cohen's kappa for the example table",
            source: `observed = (70 + 17) / 100                     # 0.87
p1_pass, p2_pass = (70 + 5) / 100, (70 + 8) / 100   # 0.75, 0.78
expected = p1_pass * p2_pass + (1 - p1_pass) * (1 - p2_pass)  # 0.585 + 0.055 = 0.64
kappa = (observed - expected) / (1 - expected)
print(round(kappa, 2))   # 0.64`,
          },
          {
            type: "p",
            text: "87% raw agreement becomes a kappa of about 0.64: decent, but with room to improve. The 13 disagreements are where your guidelines are unclear. The same calculation works between a human and your LLM judge, which is exactly how you decide whether to trust the judge.",
          },
        ],
      },
      {
        id: "running-it",
        heading: "Making labeling continuous and efficient",
        blocks: [
          {
            type: "list",
            style: "do",
            items: [
              "Label a small fresh sample regularly (for example weekly) rather than one big batch once.",
              "Oversample interesting traces: thumbs-down, low judge scores, new features, but also include random ones.",
              "Use a review tool that shows the full trace on one screen with one-click pass/fail and a reason box.",
              "Feed labelled failures into the golden set and labelled disagreements into the judge prompt.",
            ],
          },
          {
            type: "list",
            style: "dont",
            items: [
              "Use general crowd workers for specialist content such as medical or legal answers.",
              "Show labelers the LLM judge's verdict first; they will anchor on it.",
              "Treat one labeling round as permanent truth; products, users and judges change.",
            ],
          },
        ],
      },
      {
        id: "in-products",
        heading: "Human labeling in real teams",
        blocks: [
          {
            type: "p",
            text: "Observability platforms such as Langfuse and LangSmith include annotation queues: traces are routed to reviewers who score them against configured criteria, and those scores sit next to automated ones. Some teams also build tiny custom review apps tailored to their domain, because fast review is what keeps people labeling. Either way, the habit is the same: a few hours of expert labeling every week keeps every automated number honest.",
          },
        ],
      },
    ],
    takeaways: [
      "Human labels are the ground truth that automated judges are checked against.",
      "Write guidelines with clear pass/fail examples and pilot them with two labelers.",
      "Measure agreement with Cohen's kappa, not just raw percentage.",
      "Label fresh samples continuously and avoid anchoring labelers on the judge's verdict.",
      "Use domain experts for domain questions.",
    ],
  },
  "evals-14": {
    minutes: 5,
    intro:
      "Synthetic test data is evaluation input generated by an LLM rather than written by hand: paraphrases, edge cases, typos, adversarial prompts, out-of-scope requests, questions from different personas. It solves a real problem: early on you rarely have enough real traffic, and even later people tend to write tests that resemble each other. Done carelessly, though, synthetic data is clean, repetitive and easier than what real users send. This deep dive shows how to steer generation with explicit dimensions, generate from real documents so answers are checkable, review and filter the output, and mix synthetic cases with real ones.",
    sections: [
      {
        id: "dimensions",
        heading: "Steer generation with explicit dimensions",
        blocks: [
          {
            type: "p",
            text: "If you ask a model for '50 test questions about our product', you get 50 polite variations of the same few questions. Diversity has to be designed. List the **dimensions** along which real inputs vary, give each a few values, and generate for combinations of them.",
          },
          {
            type: "table",
            caption: "Example dimensions for an HR policy assistant",
            headers: ["Dimension", "Values"],
            rows: [
              ["Topic", "holidays, sick leave, parental leave, expenses, remote work"],
              ["Persona", "new hire, manager, part-time employee, contractor"],
              ["Style", "short and vague, detailed, typo-heavy, written in German"],
              ["Difficulty", "single fact, needs two documents, policy exception, not covered by any policy"],
            ],
          },
          {
            type: "p",
            text: "Five topics, four personas, four styles and four difficulty levels give 320 combinations. You don't need all of them; sample a few dozen combinations that cover each value at least a few times, and make sure the rare but risky ones (such as 'not covered by any policy') are included.",
          },
        ],
      },
      {
        id: "from-documents",
        heading: "Generate from real documents so answers are checkable",
        blocks: [
          {
            type: "p",
            text: "For RAG systems, generate each question from a specific source chunk and have the model also write the expected answer from that chunk. Now each case comes with a reference answer and the id of the chunk that should be retrieved, which lets you measure retrieval recall as well as answer quality.",
          },
          {
            type: "code",
            lang: "python",
            caption: "Dimension-steered generation from a source chunk (simplified; `call_llm` and `chunks` come from your own code)",
            source: `import itertools, json, random

DIMENSIONS = {
    "persona": ["new hire", "manager", "part-time employee"],
    "style": ["short and vague", "detailed", "with typos", "in German"],
    "difficulty": ["single fact", "policy exception"],
}

GEN = """You write test questions for an HR assistant.
Source text (id {chunk_id}):
{text}

Write ONE question that a {persona} might ask, {style}, of type "{difficulty}",
that this source text answers. Then write the correct answer using only the text.
Return JSON: {{"question": "...", "expected": "...", "source_id": "{chunk_id}"}}"""

combos = list(itertools.product(*DIMENSIONS.values()))
cases = []
for chunk in random.sample(chunks, 40):
    persona, style, difficulty = random.choice(combos)
    raw = call_llm(GEN.format(chunk_id=chunk.id, text=chunk.text, persona=persona,
                              style=style, difficulty=difficulty), temperature=0.9)
    case = json.loads(raw) | {"persona": persona, "style": style,
                              "difficulty": difficulty, "status": "needs_review"}
    cases.append(case)`,
          },
          {
            type: "callout",
            tone: "warn",
            title: "Not everything comes from a chunk",
            text: "Questions that no document answers, harmful requests and off-topic chatter cannot be generated from a source chunk. Generate those separately, with the expected behaviour (polite refusal, redirect) as the expectation.",
          },
        ],
      },
      {
        id: "review",
        heading: "Review before anything joins the golden set",
        blocks: [
          {
            type: "diagram",
            caption:
              "Generated cases go through automatic filters and human review. Only approved cases join the golden set, tagged as synthetic so you can compare them with real ones.",
            diagram: {
              kind: "flow",
              nodes: [
                { label: "Generate", sub: "dimensions x source chunks" },
                { label: "Auto-filter", sub: "duplicates, unanswerable, malformed" },
                { label: "Human review", sub: "realistic? answer correct?", highlight: true },
                { label: "Golden set", sub: "tagged source: synthetic" },
              ],
              edges: ["dedupe", "sample", "approve"],
            },
          },
          {
            type: "list",
            style: "bullet",
            items: [
              "**Deduplicate** near-identical questions, for example by embedding similarity.",
              "**Check answerability:** does the expected answer really follow from the source chunk?",
              "**Ask 'would a real user write this?'** Reject questions that quote the document's own phrasing word for word; they make retrieval look better than it is.",
            ],
          },
        ],
      },
      {
        id: "pitfalls",
        heading: "Common pitfalls",
        blocks: [
          {
            type: "list",
            style: "dont",
            items: [
              "Rely only on synthetic data. Real messages are messier, shorter and more ambiguous; mix in real traces as soon as you have them.",
              "Generate tests with the same model and prompt that power the product; the system then tests itself on its own way of thinking.",
              "Trust generated expected answers without review; a confident wrong reference turns correct answers into failures.",
              "Generate thousands of cases nobody reads. A few hundred reviewed cases beat ten thousand unreviewed ones.",
            ],
          },
        ],
      },
      {
        id: "in-products",
        heading: "Synthetic data in real projects",
        blocks: [
          {
            type: "p",
            text: "Synthetic data is most useful at the start of a project (to have any eval set at all), when launching a new feature or language, and for red-teaming, where you need many variations of risky inputs. Libraries such as Ragas include test-set generators that build questions from your documents. Over time, the share of real cases from production and feedback should grow, and comparing scores on synthetic versus real cases tells you how representative your synthetic data is.",
          },
        ],
      },
    ],
    takeaways: [
      "Synthetic test data covers more cases than people can write, if you steer it.",
      "Define dimensions (topic, persona, style, difficulty) and generate across combinations.",
      "Generate from real chunks so each case has a checkable answer and a source id.",
      "Review and deduplicate before anything joins the golden set.",
      "Mix in real traffic and tag cases by source so you can compare.",
    ],
  },
  "evals-15": {
    minutes: 5,
    intro:
      "Tracing records everything that happened inside a single request to your AI application: the incoming question, retrieval, every LLM call with its exact prompt and response, tool calls with arguments and results, timings, token counts, costs and errors. LLM apps are non-deterministic and multi-step, so when a user says 'the bot gave me a weird answer', logs that only say 'request took 4.2 s' are useless. With a trace, you can see exactly which step went wrong. This deep dive explains traces and spans, what to record, a worked example of debugging with a trace, and how to handle privacy and volume.",
    sections: [
      {
        id: "traces-and-spans",
        heading: "Traces and spans",
        blocks: [
          {
            type: "p",
            text: "A **trace** represents one request end to end. It is made of **spans**: timed units of work, each with a start, an end, attributes and a parent. Spans nest into a tree, so a 'retrieve' span can contain an 'embed query' span and a 'vector search' span. Every span shares the trace id, which is what ties them together even across services.",
          },
          {
            type: "diagram",
            caption:
              "One request as a sequence of spans. Each arrow is a child span of the request with its own timing, inputs and outputs, so slow or wrong steps stand out.",
            diagram: {
              kind: "sequence",
              actors: ["API handler", "Retriever", "LLM", "Tool"],
              steps: [
                { from: 0, to: 0, label: "span: chat_request (trace root)" },
                { from: 0, to: 1, label: "span: retrieve" },
                { from: 1, to: 0, label: "5 chunks, 180 ms", reply: true },
                { from: 0, to: 2, label: "span: generate" },
                { from: 2, to: 3, label: "span: get_order" },
                { from: 3, to: 2, label: "result, 640 ms", reply: true },
                { from: 2, to: 0, label: "answer, 1.9k tokens", reply: true },
              ],
            },
          },
        ],
      },
      {
        id: "what-to-record",
        heading: "What to record on each span",
        blocks: [
          {
            type: "table",
            headers: ["Span type", "Record", "Why"],
            rows: [
              ["Request (root)", "user/session id, app version, prompt version, final output", "link to feedback and compare versions"],
              ["Retrieval", "query, filters, chunk ids, scores", "debug wrong or missing context"],
              ["LLM call", "model, parameters, full prompt and response, input/output tokens, cost, latency", "reproduce and explain the output"],
              ["Tool call", "tool name, arguments, result or error, latency", "find bad arguments and slow tools"],
              ["Errors", "exception type, message, retry count", "see failures hidden by retries"],
            ],
          },
          {
            type: "code",
            lang: "python",
            caption: "Manual spans with the OpenTelemetry Python API (simplified; attribute names follow the evolving GenAI conventions, and `retriever`/`llm` are your own objects)",
            source: `from opentelemetry import trace

tracer = trace.get_tracer("support-bot")

def answer(question: str, user_id: str) -> str:
    with tracer.start_as_current_span("chat_request") as root:
        root.set_attribute("app.user_id", user_id)
        root.set_attribute("app.prompt_version", "support_v7")

        with tracer.start_as_current_span("retrieve") as span:
            chunks = retriever.search(question, k=5)
            span.set_attribute("retrieval.chunk_ids", [c.id for c in chunks])

        with tracer.start_as_current_span("chat claude") as span:
            resp = llm.generate(question, chunks)
            span.set_attribute("gen_ai.request.model", resp.model)
            span.set_attribute("gen_ai.usage.input_tokens", resp.input_tokens)
            span.set_attribute("gen_ai.usage.output_tokens", resp.output_tokens)

        return resp.text`,
          },
        ],
      },
      {
        id: "debugging-example",
        heading: "Worked example: debugging with a trace",
        blocks: [
          {
            type: "p",
            text: "A user complains: 'The bot told me my parental leave is 6 weeks, but it's 14.' Without tracing you would guess. With the trace, you open the request and read it top to bottom.",
          },
          {
            type: "list",
            style: "steps",
            items: [
              "**Root span:** prompt version `support_v7`, model and user id are recorded; the user's thumbs-down is linked by trace id.",
              "**Retrieval span:** the top chunk is from `parental-leave-2019.pdf`. The 2025 version is ranked eighth and was cut off by `k=5`.",
              "**LLM span:** the prompt contains only the 2019 text, and the answer faithfully repeats it.",
              "**Conclusion:** not a model problem. Add a filter for current policy versions and a golden case for this question.",
            ],
          },
          {
            type: "p",
            text: "Notice how the trace also feeds the other eval practices: it is the input for error analysis, the evidence for a new golden-set case, and the place where judge scores and user feedback are attached.",
          },
        ],
      },
      {
        id: "privacy-and-volume",
        heading: "Privacy, cost and sampling",
        blocks: [
          {
            type: "list",
            style: "do",
            items: [
              "Mask or remove personal data (emails, names, ids) before traces leave your system.",
              "Restrict who can read full prompts and outputs, and set retention periods.",
              "Sample high-volume traffic, but keep every trace with an error, a thumbs-down or an unusual cost.",
              "Trace the whole request, not only the LLM calls; most RAG bugs live in retrieval.",
            ],
          },
          {
            type: "callout",
            tone: "tip",
            title: "Instrument on day one",
            text: "Adding tracing after an incident means the traces you need most don't exist. Most frameworks and providers have integrations for OpenTelemetry or tools like Langfuse that take only a few lines to set up, so add them with the first prototype.",
          },
        ],
      },
      {
        id: "in-products",
        heading: "Tracing in real AI stacks",
        blocks: [
          {
            type: "p",
            text: "In practice, traces go to an LLM observability tool (Langfuse, LangSmith, Arize Phoenix and others) or to a general backend through OpenTelemetry, or both. Teams then build on top of them: dashboards for latency and cost per feature, annotation queues for human labeling, online judges that score sampled traces, and datasets created directly from interesting traces. The trace becomes the shared record that product, engineering and quality discussions refer to.",
          },
        ],
      },
    ],
    takeaways: [
      "A trace is one request; spans are its timed, nested steps.",
      "Record prompts, responses, model, tokens, cost, latency, tool arguments and retrieval results.",
      "Link traces to users, versions and feedback through ids on the root span.",
      "Mask personal data, restrict access and sample sensibly, but keep every error.",
      "Traces feed error analysis, golden datasets and production monitoring.",
    ],
  },
  "evals-16": {
    minutes: 5,
    intro:
      "Langfuse is an open-source LLM engineering platform that brings tracing, prompt management, evaluations and cost tracking together in one place. You can use its cloud service or self-host it. For an AI engineer it is a practical way to put the ideas from this area into daily use: every request becomes an inspectable trace, prompts get versions and deployment labels, judge scores and human annotations attach to traces, and datasets let you run experiments against a golden set. This deep dive explains its building blocks, a simplified integration, how the eval features fit together, and what to consider before adopting it.",
    sections: [
      {
        id: "building-blocks",
        heading: "The building blocks",
        blocks: [
          {
            type: "table",
            headers: ["Feature", "What it gives you", "Connects to"],
            rows: [
              ["Tracing", "Nested traces of requests: LLM calls, retrieval, tools, with tokens, cost and latency", "Tracing, error analysis"],
              ["Prompt management", "Versioned prompts with labels such as `production`, fetched by your app at runtime", "Regression evals, A/B testing"],
              ["Scores", "Numeric, boolean or categorical scores attached to traces, from judges, users or code", "LLM-as-a-judge, user feedback"],
              ["Annotation", "Queues where people review traces and add scores", "Human labeling"],
              ["Datasets and experiments", "Test cases with expected outputs; runs of your app against them, compared side by side", "Golden datasets"],
              ["Metrics dashboards", "Cost, latency and usage broken down by model, user, feature or prompt version", "Cost per request, P95 latency"],
            ],
          },
          {
            type: "p",
            text: "The key design idea is that everything links to the trace. A user's thumbs-down, a judge's verdict and a reviewer's label all become scores on the same trace, which also records which prompt version produced the answer. That makes questions like 'did prompt version 8 get more thumbs-down than version 7?' answerable without custom plumbing.",
          },
        ],
      },
      {
        id: "integration",
        heading: "What an integration looks like",
        blocks: [
          {
            type: "p",
            text: "Langfuse offers Python and JavaScript/TypeScript SDKs, integrations for popular frameworks and model SDKs, and an OpenTelemetry endpoint, so you can also send spans from any OTel-instrumented app. The typical pattern is: decorate or wrap the functions you want traced, fetch prompts by name and label, and attach scores.",
          },
          {
            type: "code",
            lang: "python",
            caption: "Simplified sketch modelled on the Langfuse Python SDK; method names differ between SDK versions, so check the current docs. `retrieve` and `call_model` are your own functions.",
            source: `from langfuse import observe, get_client

langfuse = get_client()   # reads LANGFUSE_PUBLIC_KEY, LANGFUSE_SECRET_KEY, LANGFUSE_HOST

@observe()                # creates a span for this function, nested under the caller
def retrieve(question: str) -> list[str]:
    return vector_store.search(question, k=5)

@observe()
def answer(question: str) -> str:
    prompt = langfuse.get_prompt("support-answer", label="production")  # cached by the SDK
    chunks = retrieve(question)
    text = call_model(prompt.compile(question=question, context="\\n".join(chunks)))
    return text

reply = answer("How many holiday days do part-time staff get?")

# Later, e.g. when the user clicks thumbs-down in the UI (scoring call simplified):
# langfuse.create_score(trace_id=..., name="user_feedback", value=0)
langfuse.flush()          # send buffered events before a short-lived process exits`,
          },
          {
            type: "diagram",
            caption:
              "Your app sends traces and scores asynchronously and fetches prompts by label. Prompt versions, traces and scores meet in one place, so quality can be compared per version.",
            diagram: {
              kind: "sequence",
              actors: ["Your app", "Langfuse", "Eval jobs / people"],
              highlight: 1,
              steps: [
                { from: 0, to: 1, label: "get prompt 'support' (prod)" },
                { from: 1, to: 0, label: "version 8", reply: true },
                { from: 0, to: 1, label: "trace + spans (async batch)" },
                { from: 2, to: 1, label: "judge and reviewer scores" },
                { from: 1, to: 1, label: "compare scores by prompt version" },
              ],
            },
          },
        ],
      },
      {
        id: "eval-workflow",
        heading: "Using it for evaluation",
        blocks: [
          {
            type: "list",
            style: "steps",
            items: [
              "**Collect:** trace production traffic and capture user feedback as scores.",
              "**Review:** route thumbs-down and sampled traces to an annotation queue for experts.",
              "**Curate:** add interesting traces (with corrected expected outputs) to a dataset.",
              "**Experiment:** run a new prompt or model against the dataset and compare scores with the previous run.",
              "**Deploy:** move the `production` label to the new prompt version, and watch online scores.",
            ],
          },
          {
            type: "p",
            text: "Langfuse can also run LLM-as-a-judge evaluators on incoming traces or experiment results. The same rules apply as anywhere else: validate those judges against human annotations before trusting their numbers.",
          },
        ],
      },
      {
        id: "adoption",
        heading: "Things to decide before adopting it",
        blocks: [
          {
            type: "list",
            style: "bullet",
            items: [
              "**Cloud or self-hosted.** Self-hosting keeps data in your infrastructure but means operating its databases and services, including upgrades and backups.",
              "**Data protection.** Traces contain prompts and user content. Decide what may be sent, mask personal data, and check data-processing terms if you use the cloud.",
              "**Runtime prompt fetching.** If your app fetches prompts at runtime, rely on caching and keep a fallback prompt so an outage of the prompt service does not take your product down.",
              "**Alternatives.** LangSmith, Arize Phoenix, Braintrust and others cover similar ground; OpenTelemetry-based instrumentation makes switching easier.",
            ],
          },
          {
            type: "callout",
            tone: "warn",
            title: "Short-lived processes",
            text: "SDKs batch events in the background to avoid slowing requests. In scripts, serverless functions and CI jobs, flush before the process exits, otherwise the last traces are silently lost.",
          },
        ],
      },
      {
        id: "in-practice",
        heading: "Where it fits in a real stack",
        blocks: [
          {
            type: "p",
            text: "In a typical RAG or agent product, Langfuse sits next to your normal application monitoring. Infrastructure dashboards tell you the service is up; Langfuse tells you what the model saw, what it answered, what it cost and how users and judges rated it. For a small team, adopting one such platform early is often the fastest route from 'we have no evals' to a working loop of traces, feedback, datasets and experiments.",
          },
        ],
      },
    ],
    takeaways: [
      "Langfuse is an open-source, self-hostable or cloud platform for LLM tracing, prompts, evals and cost.",
      "Everything attaches to traces: prompt versions, judge scores, user feedback and human labels.",
      "Datasets and experiments let you run changes against a golden set and compare runs.",
      "Plan for data protection, prompt-fetch fallbacks and flushing in short-lived processes.",
    ],
  },
  "evals-17": {
    minutes: 5,
    intro:
      "OpenTelemetry (OTel) is the vendor-neutral open standard for collecting traces, metrics and logs. Its GenAI semantic conventions add standard names for what happens in LLM applications: which model was called, how many input and output tokens were used, which tool an agent invoked. If you instrument with OTel, your LLM traces can go to any compatible backend and sit right next to the traces of your API, database and queues. This deep dive explains the OTel pieces you need, what the GenAI conventions cover, a setup example with export over OTLP, and the caveats of a standard that is still evolving.",
    sections: [
      {
        id: "otel-pieces",
        heading: "The pieces of OpenTelemetry you need",
        blocks: [
          {
            type: "diagram",
            caption:
              "Your code (or an instrumentation library) creates spans through the OTel API, the SDK batches them, an exporter sends them over OTLP, often via a Collector, to one or more backends.",
            diagram: {
              kind: "flow",
              nodes: [
                { label: "Instrumentation", sub: "your spans + auto-instrumentation libs" },
                { label: "OTel SDK", sub: "resource, sampling, batching" },
                { label: "OTLP exporter", sub: "gRPC or HTTP" },
                { label: "Collector (optional)", sub: "filter, mask, route" },
                { label: "Backends", sub: "LLM tool, APM, tracing store", highlight: true },
              ],
              edges: ["spans", "batches", "OTLP", "fan out"],
            },
          },
          {
            type: "list",
            style: "bullet",
            items: [
              "**API:** what your code calls to create spans and set attributes.",
              "**SDK:** the implementation that samples, batches and exports spans.",
              "**OTLP:** the OpenTelemetry Protocol that exporters use to send data.",
              "**Collector:** an optional service that receives, processes (for example removes sensitive attributes) and forwards data to backends.",
              "**Semantic conventions:** agreed names for attributes, so every tool understands what `gen_ai.request.model` means.",
            ],
          },
        ],
      },
      {
        id: "genai-conventions",
        heading: "What the GenAI conventions describe",
        blocks: [
          {
            type: "p",
            text: "The GenAI semantic conventions define span names and attributes for model calls and agent operations. A chat call is typically named after the operation and model (for example `chat` followed by the model name) and carries attributes like these:",
          },
          {
            type: "table",
            caption: "Common GenAI attributes (the conventions are still evolving; check the current specification)",
            headers: ["Attribute", "Meaning", "Example value"],
            rows: [
              ["`gen_ai.operation.name`", "Kind of operation", "`chat`, `embeddings`, `execute_tool`"],
              ["`gen_ai.request.model`", "Model requested", "the model id you sent"],
              ["`gen_ai.response.model`", "Model that actually answered", "may include a dated version"],
              ["`gen_ai.usage.input_tokens`", "Prompt tokens used", "1840"],
              ["`gen_ai.usage.output_tokens`", "Completion tokens used", "312"],
              ["`gen_ai.request.temperature`", "Sampling temperature", "0.2"],
            ],
          },
          {
            type: "p",
            text: "Prompt and completion content is treated more carefully than counts and names. Because it may contain personal data, instrumentation libraries generally do not record it unless you explicitly enable content capture. That is a sensible default you should keep in production unless you have masking in place.",
          },
        ],
      },
      {
        id: "setup",
        heading: "Setting it up",
        blocks: [
          {
            type: "code",
            lang: "python",
            caption: "Configure the OTel SDK to export over OTLP/HTTP (packages: opentelemetry-sdk and opentelemetry-exporter-otlp). Endpoint and headers depend on your backend.",
            source: `from opentelemetry import trace
from opentelemetry.sdk.resources import Resource
from opentelemetry.sdk.trace import TracerProvider
from opentelemetry.sdk.trace.export import BatchSpanProcessor
from opentelemetry.exporter.otlp.proto.http.trace_exporter import OTLPSpanExporter

provider = TracerProvider(resource=Resource.create({
    "service.name": "support-bot",
    "deployment.environment": "production",
}))
# Reads OTEL_EXPORTER_OTLP_ENDPOINT / OTEL_EXPORTER_OTLP_HEADERS if not passed explicitly
provider.add_span_processor(BatchSpanProcessor(OTLPSpanExporter()))
trace.set_tracer_provider(provider)

tracer = trace.get_tracer("support-bot.llm")

def chat(model: str, messages: list[dict]) -> str:
    with tracer.start_as_current_span(f"chat {model}") as span:
        span.set_attribute("gen_ai.operation.name", "chat")
        span.set_attribute("gen_ai.request.model", model)
        resp = client.chat(model=model, messages=messages)   # your provider SDK
        span.set_attribute("gen_ai.usage.input_tokens", resp.usage.input_tokens)
        span.set_attribute("gen_ai.usage.output_tokens", resp.usage.output_tokens)
        return resp.text`,
          },
          {
            type: "p",
            text: "In many projects you write little of this by hand. Auto-instrumentation packages exist for popular LLM SDKs and frameworks (from the OpenTelemetry project and from vendors), and web-framework and HTTP-client instrumentation adds the surrounding spans. Your manual spans are then for business steps such as 'retrieve' or 'rerank'.",
          },
        ],
      },
      {
        id: "caveats",
        heading: "Caveats",
        blocks: [
          {
            type: "list",
            style: "dont",
            items: [
              "Assume attribute names are frozen. The GenAI conventions have changed between versions; pin instrumentation versions and check release notes.",
              "Assume every auto-instrumentation library captures the same things. Compare what actually arrives in your backend.",
              "Turn on full prompt and response capture in production without masking and access control.",
              "Export from short-lived jobs without flushing or shutting down the provider; batched spans are lost.",
            ],
          },
          {
            type: "callout",
            tone: "tip",
            title: "Use the Collector as a privacy filter",
            text: "Routing spans through an OpenTelemetry Collector lets you remove or hash sensitive attributes centrally, before data reaches any vendor, and send the same traces to several backends at once.",
          },
        ],
      },
      {
        id: "why-it-matters",
        heading: "Why it matters in real systems",
        blocks: [
          {
            type: "p",
            text: "AI features rarely live alone; they sit inside APIs, queues and databases that teams already trace with OTel. Using the same standard for LLM calls means one trace can show the HTTP request, the database query, the retrieval and the model call together, so a slow answer can be traced to a slow vector search rather than blamed on the model. It also avoids lock-in: many LLM observability tools, Langfuse included, accept OTLP, so you can change or combine backends without re-instrumenting your code.",
          },
        ],
      },
    ],
    takeaways: [
      "OpenTelemetry is the vendor-neutral standard for traces, metrics and logs.",
      "The GenAI semantic conventions name LLM spans and attributes such as model and token usage.",
      "Instrument once and export over OTLP to any compatible backend.",
      "The conventions are still evolving, so pin versions and verify what you capture.",
      "Keep prompt content capture opt-in and mask sensitive data, for example in a Collector.",
    ],
  },
  "evals-18": {
    minutes: 5,
    intro:
      "P95 latency is the response time that 95% of requests beat: sort all durations, and the value 95% of the way up the list is your p95. It matters because averages hide the slow tail, and LLM applications have a long one: long outputs, retries after rate limits, tool calls, cold caches and provider slowdowns all push some requests far beyond the typical time. Users remember the slow answers. This deep dive shows how percentiles are computed with a worked example, why streaming needs a separate time-to-first-token metric, how to aggregate percentiles correctly, and how to use them in SLOs and alerts.",
    sections: [
      {
        id: "worked-example",
        heading: "Worked example: mean vs percentiles",
        blocks: [
          {
            type: "p",
            text: "Here are 20 response times in seconds from a chat endpoint, already sorted (made-up example data): 0.8, 0.9, 0.9, 1.0, 1.0, 1.1, 1.1, 1.2, 1.2, 1.3, 1.3, 1.4, 1.5, 1.6, 1.8, 2.0, 2.4, 3.1, 6.5, 9.8.",
          },
          {
            type: "table",
            headers: ["Statistic", "How", "Value"],
            rows: [
              ["Mean", "sum 41.9 / 20", "about 2.1 s"],
              ["p50 (median)", "between the 10th and 11th value", "1.3 s"],
              ["p95", "nearest rank: ceil(0.95 x 20) = 19th value", "6.5 s"],
              ["Max", "slowest request", "9.8 s"],
            ],
          },
          {
            type: "p",
            text: "The mean of 2.1 s describes nobody: most requests take about 1.3 s, and a few take over 6 s. The p95 exposes that tail. Real systems compute percentiles over thousands of requests, and different tools use slightly different interpolation methods, but the idea is the same. With small samples, p95 and p99 jump around, so look at them over enough traffic.",
          },
          {
            type: "code",
            lang: "python",
            caption: "Percentiles per endpoint and model from request logs (pandas; quantile uses linear interpolation by default)",
            source: `import pandas as pd

logs = pd.read_parquet("requests.parquet")   # endpoint, model, latency_s, ttft_s, output_tokens

summary = (logs.groupby(["endpoint", "model"])["latency_s"]
               .quantile([0.5, 0.95, 0.99])
               .unstack()
               .rename(columns={0.5: "p50", 0.95: "p95", 0.99: "p99"}))
print(summary.round(2))

# Streaming endpoints: time to first token is what users feel first
print(logs[logs.endpoint == "/chat"]["ttft_s"].quantile(0.95))`,
          },
        ],
      },
      {
        id: "streaming",
        heading: "Streaming: total time vs time to first token",
        blocks: [
          {
            type: "diagram",
            caption:
              "For streamed answers, users see progress after the first token. Time to first token and total duration measure different things and need separate percentiles.",
            diagram: {
              kind: "compare",
              left: {
                title: "Time to first token (TTFT)",
                highlight: true,
                items: [
                  "From request to the first visible token",
                  "Driven by retrieval, tool calls, queueing, prompt size",
                  "What makes the app feel responsive",
                ],
              },
              right: {
                title: "Total latency",
                items: [
                  "From request to the last token",
                  "Grows with output length",
                  "Matters for non-streamed APIs and agents",
                  "Compare only for similar output lengths",
                ],
              },
              note: "Track p95 of both; a fast TTFT can hide very long total times for long answers.",
            },
          },
          {
            type: "p",
            text: "Because total latency depends on output length, a p95 that rises might simply mean answers got longer. Track output tokens alongside latency, and consider per-token speed (output tokens per second after the first token) to separate 'the model got slower' from 'we asked for more text'.",
          },
        ],
      },
      {
        id: "aggregation",
        heading: "Aggregating percentiles correctly",
        blocks: [
          {
            type: "callout",
            tone: "warn",
            title: "You cannot average percentiles",
            text: "The average of the p95 values from three servers, or from 24 hourly windows, is not the overall p95. One busy, slow server can dominate the real tail while averaging hides it. Compute percentiles from the raw durations or from mergeable histograms, which is what monitoring systems such as Prometheus do with histogram metrics.",
          },
          {
            type: "list",
            style: "bullet",
            items: [
              "**Split by endpoint and model.** A summarisation endpoint and an autocomplete endpoint have different normal ranges.",
              "**Look at p99 too.** A user who sends 20 messages in a session is quite likely to hit at least one request slower than the p95.",
              "**Separate errors.** Fast failures (like an immediate 429) can make latency look better than it is; report them separately.",
            ],
          },
        ],
      },
      {
        id: "slos-and-alerts",
        heading: "SLOs, alerts and what to do about the tail",
        blocks: [
          {
            type: "p",
            text: "Teams write latency goals as percentiles, for example 'p95 time to first token under 2 s over 28 days for the chat endpoint', and alert when the recent p95 breaks the target. When the tail grows, traces of the slowest requests usually show the cause.",
          },
          {
            type: "table",
            headers: ["Common tail cause", "Mitigation"],
            rows: [
              ["Rate-limit retries with backoff", "Higher limits, request queueing, a fallback model"],
              ["Long agent loops", "Step budgets, parallel tool calls"],
              ["Very long prompts", "Fewer or smaller chunks, prompt caching where supported"],
              ["Slow external tools", "Timeouts, caching tool results"],
              ["Provider slowdowns", "Timeouts plus failover to another model or region"],
            ],
          },
        ],
      },
      {
        id: "in-products",
        heading: "P95 in real AI products",
        blocks: [
          {
            type: "p",
            text: "Latency is often the first thing that changes when you swap models, add a reranker or let an agent use more tools, so it belongs next to quality metrics in every evaluation. A new prompt that wins on quality but doubles p95 may not be a win at all. Recording latency on every trace (as tracing tools do) makes it easy to report p50, p95 and p99 per feature, model and prompt version, and to put a latency guardrail on A/B tests.",
          },
        ],
      },
    ],
    takeaways: [
      "P95 is the time that 95% of requests beat; it exposes the slow tail that a mean hides.",
      "Track p50, p95 and p99 per endpoint and model.",
      "For streaming, measure time to first token separately from total latency.",
      "Never average percentiles; compute them from raw data or histograms.",
      "Use percentiles in SLOs, alerts and as guardrails in experiments.",
    ],
  },
  "evals-19": {
    minutes: 5,
    intro:
      "Cost per request is the total you spend to serve requests, model tokens plus everything around them, divided by the number of requests, ideally broken down per feature, customer and model. For LLM products the cost of individual requests varies enormously: a short FAQ answer and a multi-step agent run can differ by orders of magnitude. Knowing that distribution is what lets you price your product, choose models and spot runaway agents before the invoice does. This deep dive covers what to count, how to log cost on every request, a worked example with clearly labelled example prices, and the main levers for reducing it.",
    sections: [
      {
        id: "what-to-count",
        heading: "What belongs in the number",
        blocks: [
          {
            type: "list",
            style: "bullet",
            items: [
              "**LLM tokens:** input and output tokens for every call, including retries, judge calls and agent sub-calls. Output tokens are usually priced higher than input tokens; cached input may be cheaper where providers support prompt caching.",
              "**Embeddings and reranking:** embedding the query (and documents at ingestion time), reranker calls.",
              "**Third-party APIs:** web search, OCR, speech-to-text and other tools agents call.",
              "**Infrastructure:** servers, vector database, storage, observability, allocated per request over a period.",
            ],
          },
          {
            type: "p",
            text: "Per-request variable costs (tokens, API calls) can be logged exactly on each request. Fixed infrastructure costs are usually allocated: monthly spend divided by monthly requests, or split by feature in proportion to usage.",
          },
        ],
      },
      {
        id: "worked-example",
        heading: "Worked example with example prices",
        blocks: [
          {
            type: "p",
            text: "Assume, purely for illustration, a model priced at $3 per million input tokens and $15 per million output tokens, a web-search tool at $0.01 per call, and $1,500 per month of infrastructure serving 300,000 requests (so $0.005 per request). These are made-up numbers; always use your provider's current price list.",
          },
          {
            type: "table",
            caption: "Example cost per request for three features (made-up prices and volumes)",
            headers: ["Feature", "Typical usage", "Token cost", "Other", "Total per request"],
            rows: [
              ["FAQ chat", "1 call, 3,000 in / 300 out", "$0.009 + $0.0045", "infra $0.005", "about $0.019"],
              ["Document summary", "1 call, 40,000 in / 1,000 out", "$0.12 + $0.015", "infra $0.005", "about $0.14"],
              ["Research agent", "6 calls, 60,000 in / 3,000 out in total", "$0.18 + $0.045", "4 searches $0.04, infra $0.005", "about $0.27"],
            ],
          },
          {
            type: "p",
            text: "The research agent costs over ten times as much as the FAQ chat per request. If agents are 10% of traffic, they may be the majority of spend. That is the kind of insight a single blended average hides, and the reason to track cost per feature.",
          },
        ],
      },
      {
        id: "logging",
        heading: "Logging cost on every request",
        blocks: [
          {
            type: "p",
            text: "Provider responses include token usage. Compute cost at request time from that usage and a price table, store the price version you used, and attach the total to the trace together with feature and customer ids. Summing over all calls in a request (including retries and sub-agents) gives the real number.",
          },
          {
            type: "code",
            lang: "python",
            caption: "Cost accounting per request (example prices; keep the real table in config and version it)",
            source: `from dataclasses import dataclass, field

PRICES = {  # USD per million tokens - EXAMPLE values, version "2026-12"
    "big-model":   {"in": 3.00, "out": 15.00},
    "small-model": {"in": 0.25, "out": 1.25},
}
PRICE_VERSION = "2026-12"

@dataclass
class RequestCost:
    feature: str
    customer_id: str
    usd: float = 0.0
    calls: list = field(default_factory=list)

    def add_llm(self, model: str, input_tokens: int, output_tokens: int):
        p = PRICES[model]
        cost = (input_tokens * p["in"] + output_tokens * p["out"]) / 1_000_000
        self.usd += cost
        self.calls.append({"model": model, "in": input_tokens, "out": output_tokens, "usd": cost})

    def add_tool(self, name: str, usd: float):
        self.usd += usd
        self.calls.append({"tool": name, "usd": usd})

cost = RequestCost(feature="research_agent", customer_id="acme")
cost.add_llm("big-model", 12_000, 600)       # per call, including retries
cost.add_tool("web_search", 0.01)
log_to_trace(cost, price_version=PRICE_VERSION)   # your tracing helper`,
          },
          {
            type: "callout",
            tone: "warn",
            title: "Watch the distribution, not just the mean",
            text: "Report p50 and p95 cost per request per feature, and alert on single requests above a threshold. A looping agent or an accidental huge context shows up as an extreme outlier long before it moves the monthly average.",
          },
        ],
      },
      {
        id: "levers",
        heading: "Levers for reducing cost",
        blocks: [
          {
            type: "diagram",
            caption:
              "Most cost reductions follow the same path: measure per feature, find the expensive slice, apply a targeted lever, and confirm with evals that quality held.",
            diagram: {
              kind: "flow",
              nodes: [
                { label: "Measure per feature", sub: "p50 / p95 cost per request" },
                { label: "Find expensive slice", sub: "long contexts, agent loops" },
                { label: "Apply a lever", sub: "routing, caching, fewer tokens", highlight: true },
                { label: "Re-run evals", sub: "quality and latency still OK?" },
              ],
              edges: ["breakdown", "choose", "verify"],
            },
          },
          {
            type: "list",
            style: "bullet",
            items: [
              "**Model routing:** send easy requests to a smaller model, hard ones to a larger model.",
              "**Fewer input tokens:** tighter retrieval (fewer, better chunks), shorter system prompts, summarised history.",
              "**Caching:** prompt caching for long shared prefixes where supported, and response caching for repeated questions.",
              "**Output limits:** sensible max output tokens and instructions for concise answers.",
              "**Agent budgets:** step and cost limits per task.",
            ],
          },
        ],
      },
      {
        id: "in-products",
        heading: "Cost per request in real products",
        blocks: [
          {
            type: "p",
            text: "Cost per request connects engineering to business decisions. It sets the floor for pricing (a plan that includes unlimited agent runs needs to know what an agent run costs), it decides whether a cheaper model is worth a small quality loss, and it flags abuse or bugs. Observability tools such as Langfuse compute cost from token usage per trace, and cloud billing gives you the infrastructure side; combining both per feature gives the full picture.",
          },
        ],
      },
    ],
    takeaways: [
      "Cost per request is total spend (tokens, tools, infrastructure) divided by requests.",
      "Count retries, judge calls, embeddings and agent sub-calls, or you undercount.",
      "Log cost on every request from token usage, with the price version used.",
      "Track it per feature and look at p95 and outliers, not only the average.",
      "Every cost optimisation should be checked against quality and latency evals.",
    ],
  },
  "evals-20": {
    minutes: 5,
    intro:
      "A user feedback loop captures what users tell you about answers, explicitly with thumbs, ratings and corrections, and implicitly through rephrasing, regenerating, abandoning or asking for a human. It then links that signal to the exact trace, routes negative cases to review, and turns confirmed failures into new test cases. The loop is what connects production back to your eval suite: each real failure becomes a permanent regression test, so the same mistake cannot quietly return. This deep dive covers which signals to collect, how to wire them to traces, how review and curation work, and how to read feedback rates without being misled.",
    sections: [
      {
        id: "the-loop",
        heading: "The loop, end to end",
        blocks: [
          {
            type: "diagram",
            caption:
              "Feedback is only useful when it is linked to a trace, reviewed by someone, and turned into a test case that runs on every future change.",
            diagram: {
              kind: "flow",
              nodes: [
                { label: "User signal", sub: "thumbs, correction, rephrase" },
                { label: "Linked to trace", sub: "same trace id, version, user" },
                { label: "Review queue", sub: "expert confirms and categorises" },
                { label: "Golden set + CI", sub: "new regression case", highlight: true },
                { label: "Fix ships", sub: "measured by feedback rate" },
              ],
              edges: ["log", "triage", "curate", "test"],
            },
          },
        ],
      },
      {
        id: "signals",
        heading: "Explicit and implicit signals",
        blocks: [
          {
            type: "table",
            headers: ["Signal", "Type", "What it suggests", "Caveat"],
            rows: [
              ["Thumbs down", "explicit", "user unhappy with this answer", "also used for correct but unwelcome answers"],
              ["Edited or corrected answer", "explicit", "shows what the right output looked like", "may contain personal data"],
              ["Regenerate click", "implicit", "first answer not good enough", "some users regenerate out of curiosity"],
              ["Immediate rephrase of the question", "implicit", "answer missed the point", "needs a similarity check to detect"],
              ["Escalation to a human", "implicit", "bot could not resolve it", "some topics always need a human"],
              ["Copying the answer", "implicit", "answer was probably useful", "weak signal on its own"],
            ],
          },
          {
            type: "p",
            text: "Explicit feedback is clear but rare: typically only a small minority of users ever click a thumb, and those who do are not a random sample. Implicit signals cover far more conversations but are noisier. Use both, and treat every signal as a pointer to a trace worth reading, not as a verdict.",
          },
        ],
      },
      {
        id: "wiring",
        heading: "Wiring feedback to traces",
        blocks: [
          {
            type: "p",
            text: "The single most important technical detail is that the frontend knows the trace id of the answer it shows. Return it with the response, send it back with the feedback, and store the feedback as a score on that trace. Then you can always see exactly what the model was given and what it said.",
          },
          {
            type: "code",
            lang: "typescript",
            caption: "Feedback endpoint linking a thumb and optional correction to a trace (simplified; `saveScore` and `enqueueReview` stand for your tracing tool and review queue)",
            source: `import { z } from "zod";

const Feedback = z.object({
  traceId: z.string().min(1),
  rating: z.enum(["up", "down"]),
  correction: z.string().max(4000).optional(),
  reason: z.enum(["wrong", "incomplete", "off_topic", "tone", "other"]).optional(),
});

export async function POST(req: Request) {
  const body = Feedback.safeParse(await req.json());
  if (!body.success) return Response.json({ error: "invalid feedback" }, { status: 400 });

  const { traceId, rating, correction, reason } = body.data;
  await saveScore({ traceId, name: "user_feedback", value: rating === "up" ? 1 : 0, comment: reason });

  if (rating === "down" || correction) {
    // A person reviews it before anything becomes a test case
    await enqueueReview({ traceId, correction: correction ? redactPII(correction) : undefined, reason });
  }
  return new Response(null, { status: 204 });
}`,
          },
        ],
      },
      {
        id: "review-and-curation",
        heading: "Review and curation",
        blocks: [
          {
            type: "list",
            style: "steps",
            items: [
              "**Triage:** a reviewer reads the trace and decides whether the answer was actually wrong, or the user just disliked a correct answer.",
              "**Categorise:** assign a failure category (these counts feed error analysis).",
              "**Write the expectation:** use the user's correction as a draft, but an expert confirms the expected output.",
              "**Add to the golden set:** with a tag such as `source: feedback` and the date, after removing personal details.",
              "**Close the loop:** when a fix ships, the new case must pass in CI, and the feedback rate for that category should drop.",
            ],
          },
          {
            type: "callout",
            tone: "warn",
            title: "Feedback is user data",
            text: "Corrections and conversations can contain names, addresses or health details. Tell users how feedback is used, get consent where required, and redact personal information before a case enters a dataset that many people and tools will read.",
          },
        ],
      },
      {
        id: "reading-rates",
        heading: "Reading feedback rates as an online metric",
        blocks: [
          {
            type: "p",
            text: "Feedback rates per prompt or model version are a useful online quality signal, especially during A/B tests. Read them with care: compare rates (thumbs-down per 1,000 answers), not raw counts, because traffic changes; compare within the same feature and user group; and remember that a UI change (moving the thumb buttons) can change rates without any change in quality. Rising regenerate or rephrase rates after a deployment are often the earliest sign of a regression, well before anyone files a bug.",
          },
          {
            type: "list",
            style: "dont",
            items: [
              "Add every thumbs-down to the test set automatically; many are not real failures.",
              "Use users' corrections as expected outputs without expert review.",
              "Rely only on explicit feedback; most users never click.",
            ],
          },
        ],
      },
    ],
    takeaways: [
      "Feedback loops turn real production failures into permanent regression tests.",
      "Collect explicit signals (thumbs, corrections) and implicit ones (regenerate, rephrase, escalation).",
      "Link every feedback event to the exact trace through its trace id.",
      "Review before curating, and remove personal data from cases.",
      "Track feedback rates per version as an online quality metric.",
    ],
  },
};

export default deepDives;
