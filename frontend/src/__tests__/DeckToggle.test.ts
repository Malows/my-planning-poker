import { describe, it, expect } from "vitest";
import { mount } from "@vue/test-utils";
import DeckToggle from "../components/decks/DeckToggle.vue";

describe("DeckToggle", () => {
  it("defaults to prebuilt", () => {
    const wrapper = mount(DeckToggle);

    const prebuiltBtn = wrapper.findAll("button")[0];
    const customBtn = wrapper.findAll("button")[1];

    expect(prebuiltBtn.classes()).toContain("btn--primary");
    expect(customBtn.classes()).toContain("btn--ghost");
  });

  it("highlights custom when true", async () => {
    const wrapper = mount(DeckToggle, {
      props: {
        modelValue: true,
      },
    });

    const prebuiltBtn = wrapper.findAll("button")[0];
    const customBtn = wrapper.findAll("button")[1];

    expect(prebuiltBtn.classes()).toContain("btn--ghost");
    expect(customBtn.classes()).toContain("btn--primary");
  });

  it("clicking prebuilt sets to false", async () => {
    const wrapper = mount(DeckToggle, {
      props: {
        modelValue: true,
      },
    });

    await wrapper.findAll("button")[0].trigger("click");

    expect(wrapper.emitted("update:modelValue")).toBeTruthy();
    expect(wrapper.emitted("update:modelValue")![0]).toEqual([false]);
  });

  it("clicking custom sets to true", async () => {
    const wrapper = mount(DeckToggle);

    await wrapper.findAll("button")[1].trigger("click");

    expect(wrapper.emitted("update:modelValue")).toBeTruthy();
    expect(wrapper.emitted("update:modelValue")![0]).toEqual([true]);
  });
});
