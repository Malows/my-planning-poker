import { describe, it, expect } from "vitest";
import { mount } from "@vue/test-utils";
import VoteResults from "../components/game/VoteResults.vue";

describe("VoteResults", () => {
  const votes = [
    { player_id: "1", value: "5" },
    { player_id: "2", value: "8" },
    { player_id: "3", value: "5" },
  ];

  const players = {
    "1": { id: "1", display_name: "Alice", is_online: true, has_voted: true, is_spectator: false },
    "2": { id: "2", display_name: "Bob", is_online: true, has_voted: true, is_spectator: false },
    "3": {
      id: "3",
      display_name: "Charlie",
      is_online: true,
      has_voted: true,
      is_spectator: false,
    },
  };

  const stats = {
    average: 6,
    mode: ["5"],
    total_votes: 3,
    distribution: { "5": 2, "8": 1 },
  };

  it("renders stats when provided", () => {
    const wrapper = mount(VoteResults, {
      props: {
        votes,
        players,
        stats,
      },
    });

    expect(wrapper.find(".vote-results__stat-value").text()).toBe("6"); // average
    expect(wrapper.text()).toContain("Most Common");
    expect(wrapper.text()).toContain("Total Votes");
    expect(wrapper.text()).toContain("3");
  });

  it("renders vote cards", () => {
    const wrapper = mount(VoteResults, {
      props: {
        votes,
        players,
        stats: null,
      },
    });

    const cards = wrapper.findAll(".vote-results__card");
    expect(cards).toHaveLength(3);
    expect(cards[0].find(".vote-results__card-value").text()).toBe("5");
    expect(cards[0].find(".vote-results__card-name").text()).toBe("Alice");
  });

  it("renders distribution bars", () => {
    const wrapper = mount(VoteResults, {
      props: {
        votes,
        players,
        stats,
      },
    });

    const bars = wrapper.findAll(".vote-results__dist-bar");
    expect(bars).toHaveLength(2); // 5 and 8

    // Check height calculation (5 has 2 votes out of 3 = ~66%)
    const fill = bars[0].find(".vote-results__dist-fill");
    expect(fill.attributes("style")).toContain("height: 66.");
  });

  it("shows Unknown for missing player", () => {
    const wrapper = mount(VoteResults, {
      props: {
        votes: [{ player_id: "999", value: "3" }],
        players: {},
        stats: null,
      },
    });

    expect(wrapper.find(".vote-results__card-name").text()).toBe("Unknown");
  });

  it("does not render stats section when no stats", () => {
    const wrapper = mount(VoteResults, {
      props: {
        votes,
        players,
        stats: null,
      },
    });

    expect(wrapper.find(".vote-results__stats").exists()).toBe(false);
  });

  it("does not render average when null", () => {
    const wrapper = mount(VoteResults, {
      props: {
        votes,
        players,
        stats: { ...stats, average: null },
      },
    });

    const averageStat = wrapper
      .findAll(".vote-results__stat")
      .find((stat) => stat.text().includes("Average"));
    expect(averageStat).toBeUndefined();
  });

  it("does not render mode when empty", () => {
    const wrapper = mount(VoteResults, {
      props: {
        votes,
        players,
        stats: { ...stats, mode: null },
      },
    });

    const modeStat = wrapper
      .findAll(".vote-results__stat")
      .find((stat) => stat.text().includes("Most Common"));
    expect(modeStat).toBeUndefined();
  });
});
