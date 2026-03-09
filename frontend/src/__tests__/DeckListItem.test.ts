import { describe, it, expect } from "vitest";
import { mount } from "@vue/test-utils";
import DeckListItem from "../components/decks/DeckListItem.vue";

const deck = {
  id: "1",
  name: "Fibonacci",
  cards: ["1", "2", "3", "5", "8"],
};

describe("DeckListItem", () => {
  it("renders deck name and cards", () => {
    const wrapper = mount(DeckListItem, {
      props: {
        deck,
        modelValue: null,
      },
    });

    expect(wrapper.find(".deck-item__name").text()).toBe("Fibonacci");
    expect(wrapper.find(".deck-item__cards").text()).toBe("1 · 2 · 3 · 5 · 8");
  });

  it("applies selected class when model matches deck id", () => {
    const wrapper = mount(DeckListItem, {
      props: {
        deck,
        modelValue: "1",
      },
    });

    expect(wrapper.find(".deck-item").classes()).toContain("deck-item--selected");
  });

  it("does not apply selected class when not selected", () => {
    const wrapper = mount(DeckListItem, {
      props: {
        deck,
        modelValue: "2",
      },
    });

    expect(wrapper.find(".deck-item").classes()).not.toContain("deck-item--selected");
  });

  it("has radio input with correct value", () => {
    const wrapper = mount(DeckListItem, {
      props: {
        deck,
        modelValue: null,
      },
    });

    const input = wrapper.find("input");
    expect(input.attributes("type")).toBe("radio");
    expect(input.attributes("value")).toBe("1");
    expect(input.attributes("name")).toBe("deck");
  });

  it("updates model on radio change", async () => {
    const wrapper = mount(DeckListItem, {
      props: {
        deck,
        modelValue: null,
      },
    });

    const input = wrapper.find("input");
    await input.setValue();

    expect(wrapper.emitted("update:modelValue")).toBeTruthy();
    expect(wrapper.emitted("update:modelValue")![0]).toEqual(["1"]);
  });
});
