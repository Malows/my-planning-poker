import { describe, it, expect } from "vitest";
import { mount } from "@vue/test-utils";
import RoundInfo from "../components/game/RoundInfo.vue";

const round = {
  id: "1",
  title: "Test Round",
  status: "VOTING" as const,
  sequence_number: 1,
  result: null,
  votes: [],
};

describe("RoundInfo", () => {
  it("renders round title and status", () => {
    const wrapper = mount(RoundInfo, {
      props: {
        round,
        isHost: false,
        allVoted: false,
      },
    });

    expect(wrapper.find(".round-info__title").text()).toBe("Test Round");
    expect(wrapper.find(".round-info__status").text()).toBe("VOTING");
    expect(wrapper.find(".round-info__status").classes()).toContain("round-info__status--voting");
  });

  it("shows waiting message for non-host during voting", () => {
    const wrapper = mount(RoundInfo, {
      props: {
        round,
        isHost: false,
        allVoted: false,
      },
    });

    expect(wrapper.find(".round-info__waiting").text()).toBe("Waiting for votes…");
  });

  it("shows reveal button for host when all voted", () => {
    const wrapper = mount(RoundInfo, {
      props: {
        round,
        isHost: true,
        allVoted: true,
      },
    });

    const revealBtn = wrapper.findAll("button").find((btn) => btn.text() === "Reveal Votes");
    expect(revealBtn).toBeDefined();
    expect(revealBtn!.attributes("disabled")).toBeUndefined();
  });

  it("disables reveal button when not all voted", () => {
    const wrapper = mount(RoundInfo, {
      props: {
        round,
        isHost: true,
        allVoted: false,
      },
    });

    const revealBtn = wrapper.findAll("button").find((btn) => btn.text() === "Reveal Votes");
    expect(revealBtn!.attributes("disabled")).toBeDefined();
  });

  it("shows reset button for host during voting", () => {
    const wrapper = mount(RoundInfo, {
      props: {
        round,
        isHost: true,
        allVoted: false,
      },
    });

    expect(wrapper.findAll("button").some((btn) => btn.text() === "Reset")).toBe(true);
  });

  it("shows new round button for host when revealed", () => {
    const revealedRound = { ...round, status: "REVEALED" as const };
    const wrapper = mount(RoundInfo, {
      props: {
        round: revealedRound,
        isHost: true,
        allVoted: false,
      },
    });

    expect(wrapper.findAll("button").some((btn) => btn.text() === "New Round")).toBe(true);
  });

  it("shows new round form when new round clicked", async () => {
    const revealedRound = { ...round, status: "REVEALED" as const };
    const wrapper = mount(RoundInfo, {
      props: {
        round: revealedRound,
        isHost: true,
        allVoted: false,
      },
    });

    await wrapper.find("button").trigger("click"); // New Round

    expect(wrapper.find(".round-info__new-form").exists()).toBe(true);
  });

  it("emits new-round on form submit", async () => {
    const revealedRound = { ...round, status: "REVEALED" as const };
    const wrapper = mount(RoundInfo, {
      props: {
        round: revealedRound,
        isHost: true,
        allVoted: false,
      },
    });

    await wrapper.find("button").trigger("click"); // New Round
    await wrapper.find("input").setValue("New Task");
    await wrapper.find("form").trigger("submit");

    expect(wrapper.emitted("new-round")).toBeTruthy();
    expect(wrapper.emitted("new-round")![0]).toEqual(["New Task"]);
  });

  it("emits reveal on reveal button click", async () => {
    const wrapper = mount(RoundInfo, {
      props: {
        round,
        isHost: true,
        allVoted: true,
      },
    });

    await wrapper.find("button").trigger("click"); // Reveal Votes

    expect(wrapper.emitted("reveal")).toBeTruthy();
  });

  it("emits reset on reset button click", async () => {
    const wrapper = mount(RoundInfo, {
      props: {
        round,
        isHost: true,
        allVoted: false,
      },
    });

    const resetBtn = wrapper.findAll("button").find((btn) => btn.text() === "Reset");
    await resetBtn!.trigger("click");

    expect(wrapper.emitted("reset")).toBeTruthy();
  });

  it("cancels new round form on cancel click", async () => {
    const revealedRound = { ...round, status: "REVEALED" as const };
    const wrapper = mount(RoundInfo, {
      props: {
        round: revealedRound,
        isHost: true,
        allVoted: false,
      },
    });

    await wrapper.find("button").trigger("click"); // New Round
    expect(wrapper.find(".round-info__new-form").exists()).toBe(true);

    const cancelBtn = wrapper.findAll("button").find((btn) => btn.text() === "Cancel");
    await cancelBtn!.trigger("click");

    expect(wrapper.find(".round-info__new-form").exists()).toBe(false);
  });

  it("emits end-game on end game button click", async () => {
    const revealedRound = { ...round, status: "REVEALED" as const };
    const wrapper = mount(RoundInfo, {
      props: {
        round: revealedRound,
        isHost: true,
        allVoted: false,
      },
    });

    const endBtn = wrapper.findAll("button").find((btn) => btn.text() === "End Game");
    await endBtn!.trigger("click");

    expect(wrapper.emitted("end-game")).toBeTruthy();
  });
});
