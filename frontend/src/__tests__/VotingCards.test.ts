import { describe, it, expect } from "vitest";
import { mount } from "@vue/test-utils";
import VotingCards from "../components/game/VotingCards.vue";

describe("VotingCards", () => {
  it("renders cards correctly", () => {
    const cards = ["1", "2", "3"];
    const wrapper = mount(VotingCards, {
      props: { cards, selected: null, disabled: false },
    });

    const buttons = wrapper.findAll("button");
    expect(buttons).toHaveLength(3);
    expect(buttons[0].text()).toBe("1");
    expect(buttons[1].text()).toBe("2");
    expect(buttons[2].text()).toBe("3");
  });

  it("emits select event on card click", async () => {
    const cards = ["1", "2"];
    const wrapper = mount(VotingCards, {
      props: { cards, selected: null, disabled: false },
    });

    await wrapper.findAll("button")[0].trigger("click");

    expect(wrapper.emitted("select")).toBeTruthy();
    expect(wrapper.emitted("select")![0]).toEqual(["1"]);
  });

  it("applies selected class when card is selected", () => {
    const cards = ["1", "2"];
    const wrapper = mount(VotingCards, {
      props: { cards, selected: "1", disabled: false },
    });

    const firstButton = wrapper.findAll("button")[0];
    expect(firstButton.classes()).toContain("voting-cards__card--selected");
  });

  it("disables buttons when disabled prop is true", () => {
    const cards = ["1", "2"];
    const wrapper = mount(VotingCards, {
      props: { cards, selected: null, disabled: true },
    });

    const buttons = wrapper.findAll("button");
    buttons.forEach((button) => {
      expect(button.attributes("disabled")).toBeDefined();
      expect(button.classes()).toContain("voting-cards__card--disabled");
    });
  });

  it("shows spectator message when disabled", () => {
    const cards = ["1"];
    const wrapper = mount(VotingCards, {
      props: { cards, selected: null, disabled: true },
    });

    expect(wrapper.text()).toContain("You are spectating this round.");
  });
});
