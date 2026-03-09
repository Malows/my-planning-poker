import { defineStore } from "pinia";
import { computed, ref } from "vue";
import type { Player, Round, Vote, ConnectionStatus, VoteStats, GameStatus } from "../types";

export const useGameStore = defineStore("game", () => {
  // ---- State ----
  const gameId = ref<string | null>(null);
  const gameName = ref("");
  const gameStatus = ref<GameStatus>("WAITING");
  const inviteCode = ref("");
  const players = ref<Record<string, Player>>({});
  const currentRound = ref<Round | null>(null);
  const votes = ref<Record<string, string>>({});
  const myPlayerId = ref<string | null>(null);
  const isHost = ref(false);
  const connectionStatus = ref<ConnectionStatus>("disconnected");
  const deck = ref<string[]>([]);
  const myVote = ref<string | null>(null);
  const stats = ref<VoteStats | null>(null);
  const lastError = ref<string | null>(null);

  // ---- Getters ----
  const playerList = computed(() => Object.values(players.value));

  const activePlayers = computed(() => playerList.value.filter((p) => !p.is_spectator));

  const allVoted = computed(
    () =>
      activePlayers.value.length > 0 &&
      activePlayers.value.every((p) => !p.is_online || p.has_voted),
  );

  const isVotingPhase = computed(() => currentRound.value?.status === "VOTING");

  const isRevealedPhase = computed(() => currentRound.value?.status === "REVEALED");

  const voteResults = computed<Vote[]>(() =>
    Object.entries(votes.value).map(([player_id, value]) => ({
      player_id,
      value,
    })),
  );

  // ---- Mutations ----

  function setConnectionStatus(status: ConnectionStatus) {
    connectionStatus.value = status;
  }

  function clearError() {
    lastError.value = null;
  }

  function setError(message: string) {
    lastError.value = message;
  }

  interface GameStateData {
    gameId: string;
    gameName: string;
    gameStatus: GameStatus;
    inviteCode: string;
    myPlayerId: string;
    isHost: boolean;
    deck: string[];
    myVote: string | null;
    stats: VoteStats | null;
    currentRound: Round | null;
    players: Player[];
    votes: Vote[];
  }

  function setGameState(data: GameStateData) {
    gameId.value = data.gameId;
    gameName.value = data.gameName;
    gameStatus.value = data.gameStatus;
    inviteCode.value = data.inviteCode;
    myPlayerId.value = data.myPlayerId;
    isHost.value = data.isHost;
    deck.value = data.deck;
    myVote.value = data.myVote;
    stats.value = data.stats;
    currentRound.value = data.currentRound;

    const p: Record<string, Player> = {};
    for (const pl of data.players) {
      p[pl.id] = pl;
    }
    players.value = p;

    const v: Record<string, string> = {};
    for (const vote of data.votes) {
      v[vote.player_id] = vote.value;
    }
    votes.value = v;
  }

  function upsertPlayer(player: Player) {
    players.value[player.id] = player;
  }

  function setPlayerOffline(playerId: string) {
    const player = players.value[playerId];
    if (player) {
      player.is_online = false;
    }
  }

  function markPlayerVoted(playerId: string) {
    const player = players.value[playerId];
    if (player) {
      player.has_voted = true;
    }
  }

  interface RevealData {
    result: string | null;
    votes: Vote[];
    stats: VoteStats;
  }

  function revealVotes(data: RevealData) {
    if (currentRound.value) {
      currentRound.value.status = "REVEALED";
      currentRound.value.result = data.result;
    }

    const v: Record<string, string> = {};
    for (const vote of data.votes) {
      v[vote.player_id] = vote.value;
    }
    votes.value = v;
    stats.value = data.stats;
  }

  interface NewRoundData {
    roundId: string;
    title: string;
    sequenceNumber: number;
  }

  function startNewRound(data: NewRoundData) {
    currentRound.value = {
      id: data.roundId,
      title: data.title,
      status: "VOTING",
      sequence_number: data.sequenceNumber,
      result: null,
      votes: [],
    };

    _clearVoteTracking();
  }

  function resetCurrentRound() {
    if (currentRound.value) {
      currentRound.value.status = "VOTING";
      currentRound.value.result = null;
    }

    _clearVoteTracking();
  }

  function endGame() {
    gameStatus.value = "FINISHED";
  }

  function setMyVote(value: string) {
    myVote.value = value;
    if (myPlayerId.value && players.value[myPlayerId.value]) {
      players.value[myPlayerId.value].has_voted = true;
    }
  }

  /** Reset all per-round vote state */
  function _clearVoteTracking() {
    votes.value = {};
    myVote.value = null;
    stats.value = null;
    for (const pid of Object.keys(players.value)) {
      players.value[pid].has_voted = false;
    }
  }

  function $reset() {
    gameId.value = null;
    gameName.value = "";
    gameStatus.value = "WAITING";
    inviteCode.value = "";
    players.value = {};
    currentRound.value = null;
    votes.value = {};
    myPlayerId.value = null;
    isHost.value = false;
    deck.value = [];
    myVote.value = null;
    stats.value = null;
    lastError.value = null;
    connectionStatus.value = "disconnected";
  }

  return {
    // State (read-only for consumers)
    gameId,
    gameName,
    gameStatus,
    inviteCode,
    players,
    currentRound,
    votes,
    myPlayerId,
    isHost,
    connectionStatus,
    deck,
    myVote,
    stats,
    lastError,
    // Getters
    playerList,
    activePlayers,
    allVoted,
    isVotingPhase,
    isRevealedPhase,
    voteResults,
    // Mutations
    setConnectionStatus,
    clearError,
    setError,
    setGameState,
    upsertPlayer,
    setPlayerOffline,
    markPlayerVoted,
    revealVotes,
    startNewRound,
    resetCurrentRound,
    endGame,
    setMyVote,
    $reset,
  };
});
