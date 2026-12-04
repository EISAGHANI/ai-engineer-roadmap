import { beforeEach, describe, expect, it } from "vitest";
import { getContent } from "@/content/localized";
import { buildConceptView } from "@/lib/views";
import { sanitizeBuildSteps, stepKey, useBuildSteps } from "@/lib/build-steps-store";

describe("stepKey", () => {
  it("produces stable colon-delimited keys for every step group", () => {
    expect(stepKey("llm-11", "setup", 0)).toBe("llm-11:setup:0");
    expect(stepKey("llm-11", "impl", 2)).toBe("llm-11:impl:2");
    expect(stepKey("llm-11", "test", 0)).toBe("llm-11:test:0");
    expect(stepKey("llm-11", "commit", 0)).toBe("llm-11:commit:0");
  });
});

describe("useBuildSteps", () => {
  beforeEach(() => {
    useBuildSteps.setState({ done: {} });
  });

  it("toggles a step to true and removes it on second toggle", () => {
    const key = stepKey("llm-11", "impl", 0);
    expect(Boolean(useBuildSteps.getState().done[key])).toBe(false);

    useBuildSteps.getState().toggleStep(key);
    expect(useBuildSteps.getState().done[key]).toBe(true);

    useBuildSteps.getState().toggleStep(key);
    expect(Boolean(useBuildSteps.getState().done[key])).toBe(false);
    expect(key in useBuildSteps.getState().done).toBe(false);
  });

  it("resets only the targeted concept prefix while leaving sibling concepts intact", () => {
    const k11Setup = stepKey("llm-11", "setup", 0);
    const k11Impl = stepKey("llm-11", "impl", 1);
    const k11Commit = stepKey("llm-11", "commit", 0);
    const k12Impl = stepKey("llm-12", "impl", 0);
    const k12Test = stepKey("llm-12", "test", 0);

    const { toggleStep, resetConcept } = useBuildSteps.getState();
    toggleStep(k11Setup);
    toggleStep(k11Impl);
    toggleStep(k11Commit);
    toggleStep(k12Impl);
    toggleStep(k12Test);

    resetConcept("llm-11:");

    const afterPrefixReset = useBuildSteps.getState().done;
    expect(afterPrefixReset[k11Setup]).toBeUndefined();
    expect(afterPrefixReset[k11Impl]).toBeUndefined();
    expect(afterPrefixReset[k11Commit]).toBeUndefined();
    expect(afterPrefixReset[k12Impl]).toBe(true);
    expect(afterPrefixReset[k12Test]).toBe(true);

    // Also normalize concept ID without trailing colon.
    toggleStep(k11Impl);
    resetConcept("llm-11");

    const afterIdReset = useBuildSteps.getState().done;
    expect(afterIdReset[k11Impl]).toBeUndefined();
    expect(afterIdReset[k12Impl]).toBe(true);
    expect(afterIdReset[k12Test]).toBe(true);
  });
});

describe("buildConceptView buildProject metadata", () => {
  it("attaches buildProject only for production concepts 11-20 with start/finale flags", async () => {
    const content = getContent("en");

    const llm01 = content.getConcept("llm-01")!;
    const llm10 = content.getConcept("llm-10")!;
    const llm11 = content.getConcept("llm-11")!;
    const llm12 = content.getConcept("llm-12")!;
    const llm20 = content.getConcept("llm-20")!;

    const [v01, v10, v11, v12, v20] = await Promise.all([
      buildConceptView(content, llm01),
      buildConceptView(content, llm10),
      buildConceptView(content, llm11),
      buildConceptView(content, llm12),
      buildConceptView(content, llm20),
    ]);

    expect(v01.buildProject).toBeUndefined();
    expect(v10.buildProject).toBeUndefined();

    expect(v11.buildProject).toMatchObject({
      projectName: "DocExtract",
      repo: "docextract",
      stageNumber: 11,
      stageIndex: 1,
      isStart: true,
      isFinale: false,
    });
    expect(v11.buildProject?.goal.length).toBeGreaterThan(0);
    expect(v11.buildProject?.commit).toMatch(/^feat\(llm-11\): /);

    expect(v12.buildProject).toMatchObject({
      projectName: "DocExtract",
      repo: "docextract",
      stageNumber: 12,
      stageIndex: 2,
      isStart: false,
      isFinale: false,
    });

    expect(v20.buildProject).toMatchObject({
      projectName: "DocExtract",
      repo: "docextract",
      stageNumber: 20,
      stageIndex: 10,
      isStart: false,
      isFinale: true,
    });
  });
});

describe("build steps reset and import", () => {
  beforeEach(() => {
    useBuildSteps.setState({ done: {} });
  });

  it("resetAll clears every concept's steps", () => {
    const { toggleStep, resetAll } = useBuildSteps.getState();
    toggleStep(stepKey("llm-11", "impl", 0));
    toggleStep(stepKey("rag-15", "test", 1));
    resetAll();
    expect(useBuildSteps.getState().done).toEqual({});
  });

  it("replaceAll keeps only well-formed checked keys from untrusted data", () => {
    useBuildSteps.getState().toggleStep(stepKey("llm-11", "impl", 0));
    useBuildSteps.getState().replaceAll({
      "rag-12:impl:2": true,
      "system-design-20:commit:0": true,
      "rag-12:impl:3": false,
      "rag-12:other:0": true,
      "not a key": true,
      "rag-13:test:0": "yes",
    });
    expect(useBuildSteps.getState().done).toEqual({
      "rag-12:impl:2": true,
      "system-design-20:commit:0": true,
    });
  });

  it("sanitizeBuildSteps returns an empty map for non-object input", () => {
    expect(sanitizeBuildSteps(null)).toEqual({});
    expect(sanitizeBuildSteps("x")).toEqual({});
    expect(sanitizeBuildSteps(["llm-11:impl:0"])).toEqual({});
  });
});
