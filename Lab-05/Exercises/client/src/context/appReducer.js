import { SAMPLE_CLIPS } from '../data/sampleClips';

// Fixtures are initial state, so no "load on mount" effect is needed.
export const initialState = {
  theme: 'dark',
  activeTab: 'reels',
  activeRoom: 'appeal-hub',
  evidenceList: SAMPLE_CLIPS,
  filterTag: '',
  currentPage: 1,
  pageSize: 6,
  messages: [],
};

// Pure reducer: no fetch, no DOM access, no Date.now(), always returns a new object.
export function appReducer(state, action) {
  switch (action.type) {
    case 'TOGGLE_THEME':
      return { ...state, theme: state.theme === 'dark' ? 'light' : 'dark' };
    case 'SET_TAB':
      return { ...state, activeTab: action.payload };
    case 'SET_FILTER':
      return { ...state, filterTag: action.payload, currentPage: 1 };
    case 'SET_PAGE':
      return { ...state, currentPage: action.payload };
    case 'SET_EVIDENCE':
      return { ...state, evidenceList: action.payload, currentPage: 1 };
    case 'SET_ROOM':
      return { ...state, activeRoom: action.payload, messages: [] };
    case 'SET_MESSAGES':
      return { ...state, messages: action.payload };
    case 'APPEND_MESSAGE':
      // Drop duplicates: the sender may receive its own message from both POST and Pusher.
      if (state.messages.some((m) => m._id === action.payload._id)) return state;
      return { ...state, messages: [...state.messages, action.payload] };
    default:
      return state;
  }
}
