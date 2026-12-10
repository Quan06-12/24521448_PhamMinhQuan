// Pure reducer: no fetch, no DOM, no Date.now(); always returns a new object.
export const initialState = {
  theme: 'dark',
  reels: [],
  filters: { player: '', stage: '' },
  endorsedIds: [], // reels this voter has signed (from 201 or 409 responses)
};

export function appReducer(state, action) {
  switch (action.type) {
    case 'TOGGLE_THEME':
      return { ...state, theme: state.theme === 'dark' ? 'light' : 'dark' };
    case 'SET_REELS':
      return { ...state, reels: action.payload };
    case 'SET_FILTER':
      return { ...state, filters: { ...state.filters, [action.key]: action.value } };
    case 'REEL_UPDATED':
      return { ...state, reels: state.reels.map((r) => (r._id === action.payload._id ? action.payload : r)) };
    case 'MARK_ENDORSED':
      if (state.endorsedIds.includes(action.id)) return state;
      return { ...state, endorsedIds: [...state.endorsedIds, action.id] };
    default:
      return state;
  }
}