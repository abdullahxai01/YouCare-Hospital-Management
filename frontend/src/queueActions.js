export const queueLoading = scope => ({ type: 'QUEUE_LOADING', scope })
export const queueSuccess = (scope, patients) => ({ type: 'QUEUE_SUCCESS', scope, patients, lastUpdated: Date.now() })
export const queueError = (scope, error) => ({ type: 'QUEUE_ERROR', scope, error })

