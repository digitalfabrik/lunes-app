import { useEffect, useEffectEvent } from 'react'

import { ExerciseKeyPayload } from '../constants/data'
import { trackEvent } from '../services/AnalyticsService'
import { getCurrentSessionId } from '../services/SessionService'
import { serializeExerciseKey } from '../services/exerciseKeys'
import { useStorageCache } from './useStorage'

const useTrackExerciseRepetition = (exerciseKey: ExerciseKeyPayload | null): void => {
  const storageCache = useStorageCache()
  const serializedExerciseKey = serializeExerciseKey(exerciseKey)

  const trackRepetition = useEffectEvent((): void => {
    if (exerciseKey === null) {
      return
    }
    trackEvent(storageCache, {
      type: 'exercise_repetition',
      exercise_key: exerciseKey,
      session_id: getCurrentSessionId(),
    })
  })

  useEffect(() => {
    trackRepetition()
  }, [serializedExerciseKey])
}

export default useTrackExerciseRepetition
