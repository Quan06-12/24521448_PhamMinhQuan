// Pure reducer: no fetch, no DOM, no Date.now(); always returns a new object.
export const initialState = {
  theme: 'dark',
  reels: [],
  filters: { player: '', stage: '' },
  endorsedIds: [], // reels this voter has signed (from 201 or 409 responses)
  agentLog: [], // WebMCP tool calls, newest first (shown to the human)
  appeals: [], // this user's staged drafts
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
    case 'AGENT_LOG':
      return { ...state, agentLog: [action.payload, ...state.agentLog].slice(0, 20) };
    case 'SET_APPEALS':
      return { ...state, appeals: action.payload };
    case 'APPEAL_ADDED':
      return { ...state, appeals: [action.payload, ...state.appeals] };
    default:
      return state;
  }
}