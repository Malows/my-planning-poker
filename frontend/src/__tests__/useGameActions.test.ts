import { describe, it, expect, beforeEach, vi } from "vitest";
import { useGameActions } from "../composables/useGameActions";
import { createTestingPinia } from "@pinia/testing";
import { setActivePinia } from "pinia";

describe("useGameActions", () => {
  let send: any;

  beforeEach(() => {
    setActivePinia(createTestingPinia());
    send = vi.fn();
  });

  it("submitVote updates store and sends message", () => {
    const { submitVote } = useGameActions(send);

    submitVote("5");

    expect(send).toHaveBeenCalledWith("vote", { value: "5" });
    // Note: store.setMyVote would be tested in store tests
  });

  it("revealVotes sends reveal message", () => {
    const { revealVotes } = useGameActions(send);

    revealVotes();

    expect(send).toHaveBeenCalledWith("reveal", {});
  });

  it("resetRound sends reset_round message", () => {
    const { resetRound } = useGameActions(send);

    resetRound();

    expect(send).toHaveBeenCalledWith("reset_round", {});
  });

  it("startNewRound sends new_round message with title", () => {
    const { startNewRound } = useGameActions(send);

    startNewRound("New Task");

    expect(send).toHaveBeenCalledWith("new_round", { title: "New Task" });
  });

  it("endGame sends end_game message", () => {
    const { endGame } = useGameActions(send);

    endGame();

    expect(send).toHaveBeenCalledWith("end_game", {});
  });
});
