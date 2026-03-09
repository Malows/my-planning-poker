import { describe, it, expect } from "vitest";
import { mount } from "@vue/test-utils";
import PlayerList from "../components/game/PlayerList.vue";

describe("PlayerList", () => {
  const players = [
    { id: "1", display_name: "Alice", is_online: true, has_voted: true, is_spectator: false },
    { id: "2", display_name: "Bob", is_online: false, has_voted: false, is_spectator: false },
    { id: "3", display_name: "Charlie", is_online: true, has_voted: false, is_spectator: true },
  ];

  it("renders player count in title", () => {
    const wrapper = mount(PlayerList, {
      props: {
        players,
        myPlayerId: null,
        votes: {},
        isRevealed: false,
      },
    });

    expect(wrapper.find(".player-list__title").text()).toBe("Players (2/3)");
  });

  it("renders players with correct status dots", () => {
    const wrapper = mount(PlayerList, {
      props: {
        players,
        myPlayerId: null,
        votes: {},
        isRevealed: false,
      },
    });

    const items = wrapper.findAll(".player-list__item");

    // Alice: voted (green dot)
    expect(items[0].find(".player-list__dot--voted").exists()).toBe(true);
    expect(items[0].find(".player-list__name").text()).toContain("Alice");

    // Bob: offline (gray dot)
    expect(items[1].find(".player-list__dot--offline").exists()).toBe(true);
    expect(items[1].classes()).toContain("player-list__item--offline");

    // Charlie: spectator, waiting (yellow dot)
    expect(items[2].find(".player-list__dot--waiting").exists()).toBe(true);
    expect(items[2].find(".player-list__name").text()).toContain("👁️");
  });

  it("shows (you) badge for current player", () => {
    const wrapper = mount(PlayerList, {
      props: {
        players,
        myPlayerId: "1",
        votes: {},
        isRevealed: false,
      },
    });

    expect(wrapper.find(".player-list__name").text()).toContain("(you)");
    expect(wrapper.find(".player-list__item--me").exists()).toBe(true);
  });

  it("shows votes when revealed", () => {
    const votes = { "1": "5", "2": "8" };
    const wrapper = mount(PlayerList, {
      props: {
        players,
        myPlayerId: null,
        votes,
        isRevealed: true,
      },
    });

    expect(wrapper.find(".player-list__vote").text()).toBe("5");
  });

  it("shows checkmark for voted players when not revealed", () => {
    const wrapper = mount(PlayerList, {
      props: {
        players,
        myPlayerId: null,
        votes: {},
        isRevealed: false,
      },
    });

    // Alice has voted
    expect(wrapper.find(".player-list__check").text()).toBe("✓");
  });

  it("does not show checkmark for spectators", () => {
    const wrapper = mount(PlayerList, {
      props: {
        players: [
          {
            id: "3",
            display_name: "Charlie",
            is_online: true,
            has_voted: true,
            is_spectator: true,
          },
        ],
        myPlayerId: null,
        votes: {},
        isRevealed: false,
      },
    });

    expect(wrapper.find(".player-list__check").exists()).toBe(false);
  });
});
