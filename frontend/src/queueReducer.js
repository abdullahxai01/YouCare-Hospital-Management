export const emptyQueue = { scope: null, patients: [], loading: false, error: '', lastUpdated: null }

export default function queueReducer(state = emptyQueue, action) {
  switch (action.type) {
    case 'QUEUE_LOADING':
      return { ...(state.scope === action.scope ? state : emptyQueue), scope: action.scope, loading: true }
    case 'QUEUE_SUCCESS':
      return state.scope === action.scope ? { ...state, patients: action.patients, lastUpdated: action.lastUpdated, loading: false, error: '' } : state
    case 'QUEUE_ERROR':
      return state.scope === action.scope ? { ...state, loading: false, error: action.error } : state
    default:
      return state
  }
}

