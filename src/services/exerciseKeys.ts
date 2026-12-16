import {
  ExerciseKeyPayload,
  StandardExerciseKey,
  StandardExerciseKeyPayload,
  TrainingExerciseKey,
  TrainingExerciseKeyPayload,
} from '../constants/data'
import { StandardUnitId } from '../models/Unit'

export const getStandardExerciseKey = (
  exerciseType: StandardExerciseKey,
  unitId: StandardUnitId | null,
): StandardExerciseKeyPayload | null => {
  if (unitId === null) {
    return null
  }
  return { type: 'exercise', exercise_type: exerciseType, unit_id: unitId.id }
}

export const getTrainingExerciseKey = (
  exerciseType: TrainingExerciseKey,
  jobId: number,
): TrainingExerciseKeyPayload => ({ type: 'training', exercise_type: exerciseType, job_id: jobId })

export const serializeExerciseKey = (exerciseKey: ExerciseKeyPayload | null): string | null => {
  if (exerciseKey === null) {
    return null
  }
  if (exerciseKey.type === 'exercise') {
    return `exercise:${exerciseKey.exercise_type}:${exerciseKey.unit_id}`
  }
  return `training:${exerciseKey.exercise_type}:${exerciseKey.job_id}`
}
