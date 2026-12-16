import { StandardExerciseKeys, TrainingExerciseKeys } from '../../constants/data'
import { getStandardExerciseKey, getTrainingExerciseKey, serializeExerciseKey } from '../exerciseKeys'

describe('exerciseKeys', () => {
  describe('getStandardExerciseKey', () => {
    it('should build the standard exercise key payload', () => {
      expect(getStandardExerciseKey(StandardExerciseKeys.wordChoiceExercise, { type: 'standard', id: 42 })).toEqual({
        type: 'exercise',
        exercise_type: 'word_choice',
        unit_id: 42,
      })
    })

    it('should return null when there is no unit', () => {
      expect(getStandardExerciseKey(StandardExerciseKeys.wordChoiceExercise, null)).toBeNull()
    })
  })

  describe('getTrainingExerciseKey', () => {
    it('should build the training exercise key payload', () => {
      expect(getTrainingExerciseKey(TrainingExerciseKeys.image, 7)).toEqual({
        type: 'training',
        exercise_type: 'image',
        job_id: 7,
      })
    })
  })

  describe('serializeExerciseKey', () => {
    it('should serialize equal keys to the same value', () => {
      const firstKey = getTrainingExerciseKey(TrainingExerciseKeys.image, 7)
      const secondKey = getTrainingExerciseKey(TrainingExerciseKeys.image, 7)

      expect(serializeExerciseKey(firstKey)).toBe(serializeExerciseKey(secondKey))
    })

    it('should serialize keys of different jobs differently', () => {
      const firstKey = getTrainingExerciseKey(TrainingExerciseKeys.image, 7)
      const secondKey = getTrainingExerciseKey(TrainingExerciseKeys.image, 8)

      expect(serializeExerciseKey(firstKey)).not.toBe(serializeExerciseKey(secondKey))
    })

    it('should return null without a key', () => {
      expect(serializeExerciseKey(null)).toBeNull()
    })
  })
})
