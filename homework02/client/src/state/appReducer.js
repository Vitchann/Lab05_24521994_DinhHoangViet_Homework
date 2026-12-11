export const initialAppState = {
  reels: [],
  banTimeline: [],
  status: 'idle',
  error: null,
  filters: { player: '', tournamentStage: '', verificationStatus: '' },
  page: 1,
  pageSize: 12,
  selectedReelId: null,
};

export function appReducer(state, action) {
  switch (action.type) {
    case 'evidence/load-started':
      return { ...state, status: 'loading', error: null };
    case 'evidence/load-succeeded':
      return {
        ...state,
        reels: action.reels,
        banTimeline: action.banTimeline,
        status: 'ready',
        error: null,
        selectedReelId: action.reels.some((reel) => reel._id === state.selectedReelId)
          ? state.selectedReelId
          : action.reels[0]?._id ?? null,
      };
    case 'evidence/load-failed':
      return { ...state, status: 'error', error: action.message };
    case 'filters/changed':
      return { ...state, filters: { ...state.filters, [action.name]: action.value }, page: 1 };
    case 'page/changed':
      return { ...state, page: Math.max(1, action.page) };
    case 'reel/selected':
      return { ...state, selectedReelId: action.id };
    case 'error/cleared':
      return { ...state, error: null };
    default:
      return state;
  }
}
