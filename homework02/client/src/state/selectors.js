export function selectEvidence(state) {
  const filtered = state.reels.filter((reel) => (
    (!state.filters.player || reel.player === state.filters.player)
    && (!state.filters.tournamentStage || reel.tournamentStage === state.filters.tournamentStage)
    && (!state.filters.verificationStatus || reel.verificationStatus === state.filters.verificationStatus)
  ));
  const totalPages = Math.max(1, Math.ceil(filtered.length / state.pageSize));
  const page = Math.min(state.page, totalPages);
  const start = (page - 1) * state.pageSize;
  return { filtered, totalPages, page, visibleItems: filtered.slice(start, start + state.pageSize) };
}
