export const initialState = {
  theme: 'dark', view: 'dashboard', player: '', tournamentStage: '', page: 1,
  reels: [], loadStatus: 'loading', loadError: '', reloadToken: 0,
  endorsements: {}
};

export function appReducer(state, action) {
  switch (action.type) {
    case 'theme/toggle':
      return { ...state, theme: state.theme === 'dark' ? 'light' : 'dark' };
    case 'view/set':
      return { ...state, view: action.view };
    case 'filter/player':
      return { ...state, player: action.value, page: 1 };
    case 'filter/stage':
      return { ...state, tournamentStage: action.value, page: 1 };
    case 'page/set':
      return { ...state, page: action.page };
    case 'load/retry':
      return { ...state, reloadToken: state.reloadToken + 1 };
    case 'load/start':
      return { ...state, loadStatus: 'loading', loadError: '' };
    case 'load/success':
      return {
        ...state, loadStatus: 'success', reels: action.reels,
        tournamentStage: action.reels.some(reel => reel.tournamentStage === state.tournamentStage)
          ? state.tournamentStage : ''
      };
    case 'load/error':
      return { ...state, loadStatus: 'error', loadError: action.message };
    case 'endorse/start':
      return { ...state, endorsements: { ...state.endorsements, [action.id]: { status: 'pending', message: '' } } };
    case 'endorse/success':
      return {
        ...state,
        reels: state.reels.map(reel => reel._id === action.reel._id ? action.reel : reel),
        endorsements: { ...state.endorsements, [action.reel._id]: { status: 'success', message: 'Endorsement recorded.' } }
      };
    case 'endorse/error':
      return { ...state, endorsements: { ...state.endorsements, [action.id]: {
        status: action.conflict ? 'conflict' : 'error', message: action.message
      } } };
    case 'endorse/cancel':
      return { ...state, endorsements: { ...state.endorsements, [action.id]: { status: 'idle', message: '' } } };
    default:
      return state;
  }
}

export const PAGE_SIZE = 6;
export function selectEvidence(state) {
  const stages = [...new Set(state.reels.map(reel => reel.tournamentStage))].sort();
  const filtered = state.reels.filter(reel =>
    (!state.player || reel.player === state.player) &&
    (!state.tournamentStage || reel.tournamentStage === state.tournamentStage)
  );
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const page = Math.min(Math.max(1, state.page), totalPages);
  const visibleItems = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  return { stages, filtered, totalPages, page, visibleItems };
}

export function telemetryStatus(fps) {
  if (!Number.isFinite(fps) || fps < 0) return 'UNKNOWN';
  if (fps >= 59.4) return 'NOMINAL';
  return fps >= 55 ? 'MARGINAL' : 'DESYNC';
}
