import { createStore } from 'redux'
import queueReducer from './queueReducer'

export const store = createStore(queueReducer)

