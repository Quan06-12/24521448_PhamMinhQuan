// Pure reducer: no fetch, no DOM, no Date.now(); always returns a new object.
export const initialState = {
  theme: 'dark',
  rooms: [],
  activeRoom: 'appeal-hub',
  messages: [],
  drawerOpen: false, // only matters below 600px (container query)
};

export function appReducer(state, action) {
  switch (action.type) {
    case 'TOGGLE_THEME':
      return { ...state, theme: state.theme === 'dark' ? 'light' : 'dark' };
    case 'SET_ROOMS':
      return { ...state, rooms: action.payload };
    case 'SET_ROOM':
      // Switching rooms clears the old history and closes the narrow-screen drawer.
      if (action.payload === state.activeRoom) return { ...state, drawerOpen: false };
      return { ...state, activeRoom: action.payload, messages: [], drawerOpen: false };
    case 'TOGGLE_DRAWER':
      return { ...state, drawerOpen: !state.drawerOpen };
    case 'CLOSE_DRAWER':
      return state.drawerOpen ? { ...state, drawerOpen: false } : state;
    case 'SET_MESSAGES':
      return { ...state, messages: action.payload };
    case 'APPEND_MESSAGE':
      // The sender receives its own message from both the POST response and Pusher.
      if (state.messages.some((m) => m._id === action.payload._id)) return state;
      return { ...state, messages: [...state.messages, action.payload] };
    default:
      return state;
  }
}