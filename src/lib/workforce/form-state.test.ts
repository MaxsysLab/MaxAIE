import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { briefFromForm, SAMPLE_BUSINESS } from "./form";
import {
  directionOf,
  formReducer,
  INITIAL_FORM,
  type FormAction,
  type FormState,
} from "./form-state";
import { generateWorkforce } from "./generate";
import { planFromBusiness } from "./plan";
import { getPreset } from "./presets";

const MODEL_NOTICE = "A model rewrote the brief. Review it before you generate the folder.";

function after(form: FormState, ...actions: FormAction[]) {
  return actions.reduce(formReducer, form);
}

/** A model's reply to the form as it was when "Draft the brief" was clicked. */
function reply(asked: FormState): FormAction {
  return {
    type: "drafted",
    version: asked.version,
    mode: "model",
    notice: MODEL_NOTICE,
    brief: {
      ...planFromBusiness(asked.intake),
      mission: "The model's mission.",
      audience: "The model's audience",
      domains: ["model domain"],
    },
  };
}

const bakery = after(INITIAL_FORM, {
  type: "business",
  field: "offer",
  value: "bakes bread and cakes",
});

describe("a late reply to Draft the brief", () => {
  it("does not overwrite what was typed while it was on its way", () => {
    for (const typed of [
      { type: "business", field: "services", value: "bread" },
      { type: "business", field: "tone", value: "Warm." },
      { type: "direction", field: "mission", value: "My own mission." },
      { type: "preset", preset: "consulting" },
    ] as FormAction[]) {
      const newer = after(bakery, typed);
      const settled = after(newer, reply(bakery));
      assert.deepEqual({ ...settled, notice: null }, { ...newer, notice: null });
      assert.match(settled.notice ?? "", /was not used/);
    }
  });
});

describe("Draft the brief and the owner's own words", () => {
  it("changes only the error when it fails", () => {
    const drafted = after(bakery, reply(bakery), {
      type: "direction",
      field: "audience",
      value: "Neighbours",
    });
    const failed = after(drafted, { type: "error", message: "The model request failed." });
    assert.deepEqual(failed, { ...drafted, error: "The model request failed." });
  });

  it("keeps what was typed, and says so", () => {
    const typed = after(bakery, { type: "direction", field: "mission", value: "Feed the street." });
    const drafted = after(typed, reply(typed));
    assert.deepEqual(directionOf(drafted), {
      mission: "Feed the street.",
      audience: "The model's audience",
      domains: "model domain",
    });
    assert.match(drafted.notice ?? "", /What you typed in Mission was kept/);
  });

  it("fills a box the owner has emptied", () => {
    const emptied = after(bakery, { type: "direction", field: "mission", value: "" });
    const drafted = after(emptied, reply(emptied));
    assert.equal(directionOf(drafted).mission, "The model's mission.");
    assert.equal(drafted.notice, MODEL_NOTICE);
  });

  it("stops saying a model wrote the brief once its wording is gone", () => {
    const drafted = after(bakery, reply(bakery));
    assert.equal(drafted.notice, MODEL_NOTICE);
    for (const change of [
      { type: "business", field: "services", value: "bread" },
      { type: "preset", preset: "consulting" },
    ] as FormAction[]) {
      const changed = after(drafted, change);
      assert.equal(changed.drafted, null);
      assert.equal(changed.notice, null);
    }
  });
});

describe("picking another preset", () => {
  it("leaves none of the sample shop in that preset's folder", () => {
    for (const id of ["consulting", "support", "software", "operations", "research"]) {
      const form = after(INITIAL_FORM, { type: "preset", preset: id });
      const result = generateWorkforce(briefFromForm(form.intake, form.preset, directionOf(form)));
      const preset = getPreset(id);
      assert.ok(result.brief.mission.startsWith(preset.defaultMission), result.brief.mission);
      assert.deepEqual(result.brief.domains, preset.defaultDomains);
      assert.doesNotMatch(
        result.files.map((file) => file.content).join("\n"),
        /appliance|visit time|Neighborhood Shop/,
        id,
      );
    }
  });

  it("brings the sample back with the local business preset", () => {
    const back = after(
      INITIAL_FORM,
      { type: "preset", preset: "software" },
      { type: "preset", preset: "local-business" },
    );
    assert.deepEqual(back.intake, SAMPLE_BUSINESS);
  });

  it("keeps what the owner typed", () => {
    const named = after(bakery, { type: "business", field: "name", value: "Sunrise Bakery" });
    const switched = after(named, { type: "preset", preset: "consulting" });
    assert.deepEqual(switched.intake, named.intake);
  });

  it("is not undone by drafting a brief with nothing described", () => {
    const software = after(INITIAL_FORM, { type: "preset", preset: "software" });
    const drafted = after(software, {
      type: "drafted",
      version: software.version,
      mode: "offline",
      notice: null,
      brief: planFromBusiness(software.intake),
    });
    assert.equal(drafted.preset, "software");
  });
});
