import { RouteProp } from '@react-navigation/native'
import { act, fireEvent, waitFor } from '@testing-library/react-native'
import React from 'react'
import { Image, View } from 'react-native'

import { BottomSheetProps } from '../../../components/BottomSheet'
import { StandardExerciseKeys } from '../../../constants/data'
import { RoutesParams } from '../../../navigation/NavigationTypes'
import { trackEvent } from '../../../services/AnalyticsService'
import { RepetitionService } from '../../../services/RepetitionService'
import { StorageCache } from '../../../services/Storage'
import { getLabels } from '../../../services/helpers'
import VocabularyItemBuilder from '../../../testing/VocabularyItemBuilder'
import createNavigationMock from '../../../testing/createNavigationPropMock'
import { renderWithStorageCache } from '../../../testing/render'
import WordChoiceExerciseScreen from '../WordChoiceExerciseScreen'

jest.mock('../../../components/FavoriteButton', () => {
  const Text = require('react-native').Text
  return () => <Text>FavoriteButton</Text>
})

jest.mock('../../../components/CheatMode', () => {
  const Text = require('react-native').Text
  return () => <Text>CheatMode</Text>
})

jest.mock('../../../services/helpers', () => ({
  ...jest.requireActual('../../../services/helpers'),
  shuffleArray: jest.fn(it => it),
}))

jest.mock('../../../components/AudioPlayer', () => {
  const Text = require('react-native').Text
  return () => <Text>AudioPlayer</Text>
})

// The bottom sheet is difficult to test due to its animations
jest.mock(
  '../../../components/BottomSheet',
  () =>
    ({ visible, children }: BottomSheetProps) =>
      visible ? <View>{children}</View> : null,
)

jest.spyOn(Image, 'prefetch').mockResolvedValue(true)

jest.mock('react-native/Libraries/LogBox/Data/LogBoxData')

jest.mock('../../../services/storageUtils', () => ({
  ...jest.requireActual('../../../services/storageUtils'),
  saveExerciseProgress: jest.fn().mockResolvedValue(undefined),
}))

jest.mock('../../../services/AnalyticsService', () => ({
  trackEvent: jest.fn(),
}))

jest.mock('../../../services/SessionService', () => ({
  getCurrentSessionId: jest.fn(() => 'test-session-id'),
}))

describe('WordChoiceExerciseScreen', () => {
  // at least 4 vocabularyItems are needed to generate sufficient false answers
  const vocabularyItems = new VocabularyItemBuilder(4).build()

  const navigation = createNavigationMock<'WordChoiceExercise'>()
  const route: RouteProp<RoutesParams, 'WordChoiceExercise'> = {
    key: '',
    name: 'WordChoiceExercise',
    params: {
      contentType: 'standard',
      vocabularyItems,
      unitId: { id: 1, type: 'standard' },
      unitTitle: 'TestTitel',
    },
  }

  const repetitionRoute: RouteProp<RoutesParams, 'WordChoiceExercise'> = {
    key: '',
    name: 'WordChoiceExercise',
    params: {
      contentType: 'repetition',
      unitId: null,
      vocabularyItems,
      unitTitle: 'TestTitel',
    },
  }

  let storageCache: StorageCache
  let repetitionService: RepetitionService

  beforeEach(() => {
    jest.clearAllMocks()
    storageCache = StorageCache.createDummy()
    repetitionService = RepetitionService.fromStorageCache(storageCache)
  })

  const renderScreen = () =>
    renderWithStorageCache(storageCache, <WordChoiceExerciseScreen route={route} navigation={navigation} />)

  const selectAnswerAndPressNext = (getByText: ReturnType<typeof renderScreen>['getByText'], word: string) => {
    fireEvent.press(getByText(word))
    fireEvent.press(getByText(getLabels().exercises.next))
  }

  it('should render initially with the first word and tryLater button', () => {
    const { getByText, queryByText } = renderScreen()

    expect(getByText('Spachtel')).toBeVisible()
    expect(getByText(getLabels().exercises.tryLater)).toBeVisible()
    expect(queryByText(getLabels().exercises.next)).toBeNull()
  })

  it('should show Next button in the bottom sheet and hide tryLater after selecting an answer', () => {
    const { getByText, queryByText } = renderScreen()

    fireEvent.press(getByText('Spachtel'))

    expect(getByText(getLabels().exercises.next)).toBeVisible()
    expect(queryByText(getLabels().exercises.tryLater)).toBeNull()
  })

  it('should offer to add a note once an answer was given, right or wrong', async () => {
    const { getByText, queryByText } = renderScreen()
    expect(queryByText(getLabels().notes.add)).toBeNull()

    fireEvent.press(getByText('Auto'))

    await waitFor(() => {
      expect(getByText(getLabels().exercises.solution)).toBeVisible()
    })
    expect(getByText(getLabels().notes.add)).toBeVisible()
  })

  it('should show solution in the bottom sheet when answer is incorrect', async () => {
    const { getByText } = renderScreen()

    fireEvent.press(getByText('Auto'))

    await waitFor(() => {
      expect(getByText(getLabels().exercises.solution)).toBeVisible()
    })
  })
  it('should not show tryLater button on last word', () => {
    const { getByText, queryByText } = renderScreen()

    selectAnswerAndPressNext(getByText, 'Spachtel')
    selectAnswerAndPressNext(getByText, 'Auto')
    selectAnswerAndPressNext(getByText, 'Hose')

    expect(queryByText(getLabels().exercises.tryLater)).toBeNull()
  })

  it('should navigate to ExerciseFinished after completing all words', async () => {
    const { getByText } = renderScreen()

    selectAnswerAndPressNext(getByText, 'Spachtel')
    selectAnswerAndPressNext(getByText, 'Auto')
    selectAnswerAndPressNext(getByText, 'Hose')
    fireEvent.press(getByText('Helm'))

    expect(getByText(getLabels().exercises.showResults)).toBeVisible()
    fireEvent.press(getByText(getLabels().exercises.showResults))

    await waitFor(() => expect(navigation.popTo).toHaveBeenCalledWith('ExerciseFinished', expect.anything()))
  })

  it('should repeat a word after an incorrect answer', async () => {
    const { getByText } = renderScreen()

    // Click a wrong answer for Spachtel, moving it to the end of the queue
    fireEvent.press(getByText('Auto'))
    fireEvent.press(getByText(getLabels().exercises.next))

    // Complete the remaining words correctly
    selectAnswerAndPressNext(getByText, 'Auto')
    selectAnswerAndPressNext(getByText, 'Hose')
    selectAnswerAndPressNext(getByText, 'Helm')

    // Spachtel was answered incorrectly, so the exercise is not done yet
    expect(navigation.popTo).not.toHaveBeenCalled()

    // Answer the repeated Spachtel correctly to finish
    fireEvent.press(getByText('Spachtel'))
    fireEvent.press(getByText(getLabels().exercises.showResults))

    await waitFor(() => expect(navigation.popTo).toHaveBeenCalledWith('ExerciseFinished', expect.anything()))
  })

  it('should allow to skip an exercise and try it out later', () => {
    const { getByText, queryByText } = renderScreen()

    fireEvent.press(getByText(getLabels().exercises.tryLater))
    selectAnswerAndPressNext(getByText, 'Auto')
    selectAnswerAndPressNext(getByText, 'Hose')
    selectAnswerAndPressNext(getByText, 'Helm')

    expect(queryByText(getLabels().exercises.tryLater)).toBeNull()
    fireEvent.press(getByText('Spachtel'))
    expect(getByText(getLabels().exercises.showResults)).toBeVisible()
  })

  describe('repetition service', () => {
    it('does not add a word to the repetition service when the answer was correct', async () => {
      const { getByText } = renderScreen()

      fireEvent.press(getByText('Spachtel'))

      await waitFor(() => expect(repetitionService.getWordNodeCards()).toHaveLength(0))
    })

    it('adds a word to the repetition service when the answer was incorrect', async () => {
      const { getByText } = renderScreen()

      fireEvent.press(getByText('Auto'))

      await waitFor(() => expect(repetitionService.getWordNodeCards()).toHaveLength(1))
    })
  })

  it('should show the answer as incorrect after answering wrong NUMBER_OF_MAX_RETRIES times', async () => {
    const { getByText } = renderScreen()

    // Answer Spachtel wrong once - moves to end of queue (index 3)
    await act(async () => {
      fireEvent.press(getByText('Auto'))
    })
    fireEvent.press(getByText(getLabels().exercises.next))

    // Complete the remaining words correctly so Spachtel is reached again
    selectAnswerAndPressNext(getByText, 'Auto')
    selectAnswerAndPressNext(getByText, 'Hose')
    selectAnswerAndPressNext(getByText, 'Helm')

    // Answer Spachtel wrong a second time - still at end of queue, numberOfTries=2
    await act(async () => {
      fireEvent.press(getByText('Auto'))
    })
    fireEvent.press(getByText(getLabels().exercises.next))

    // Answer Spachtel wrong a third time, reaching NUMBER_OF_MAX_RETRIES
    await act(async () => {
      fireEvent.press(getByText('Auto'))
    })

    // The result indicator must still show "incorrect", not "correct"
    expect(getByText(getLabels().exercises.training.sentence.incorrect)).toBeVisible()
  })
  describe('repetition exercise', () => {
    const renderRepetitionScreen = () =>
      renderWithStorageCache(storageCache, <WordChoiceExerciseScreen route={repetitionRoute} navigation={navigation} />)

    it('moves word card to the next section after a correct answer', async () => {
      await repetitionService.addWordToFirstSection(vocabularyItems[0]!)
      expect(repetitionService.getWordNodeCards()[0]!.section).toBe(0)

      const { getByText } = renderRepetitionScreen()
      fireEvent.press(getByText('Spachtel'))

      await waitFor(() => expect(repetitionService.getWordNodeCards()[0]!.section).toBe(1))
    })
  })

  it('should track module duration on unmount', () => {
    const { unmount } = renderScreen()

    expect(trackEvent).not.toHaveBeenCalledWith(storageCache, expect.objectContaining({ type: 'module_duration' }))
    unmount()
    expect(trackEvent).toHaveBeenCalledWith(storageCache, {
      type: 'module_duration',
      duration_seconds: expect.any(Number),
      exercise_key: { type: 'exercise', exercise_type: StandardExerciseKeys.wordChoiceExercise, unit_id: 1 },
    })
  })

  describe('dropout tracking', () => {
    // beforeRemove is fired by React Navigation when the screen is removed from the stack,
    // either via the user manually leaving or by them completing the exercise
    let beforeRemoveHandler: (() => void) | null = null

    beforeEach(() => {
      beforeRemoveHandler = null
      jest.mocked(navigation.addListener).mockImplementation((event, callback) => {
        if (event === 'beforeRemove') {
          beforeRemoveHandler = callback as () => void
        }
        return jest.fn()
      })
    })

    it('should track exercise_dropout when screen is removed before completion', () => {
      renderScreen()

      act(() => beforeRemoveHandler!())

      expect(trackEvent).toHaveBeenCalledWith(storageCache, {
        type: 'exercise_dropout',
        exercise_key: { type: 'exercise', exercise_type: StandardExerciseKeys.wordChoiceExercise, unit_id: 1 },
        position: 1,
        total: 4,
        vocabulary_item_id: null,
      })
    })

    it('should track the current position when the screen is removed after answering a word', () => {
      const { getByText } = renderScreen()
      selectAnswerAndPressNext(getByText, 'Spachtel')

      act(() => beforeRemoveHandler!())

      expect(trackEvent).toHaveBeenCalledWith(storageCache, expect.objectContaining({ position: 2, total: 4 }))
    })

    it('should not listen for navigation events for repetition exercises without a unit_id', () => {
      renderWithStorageCache(storageCache, <WordChoiceExerciseScreen route={repetitionRoute} navigation={navigation} />)

      expect(navigation.addListener).not.toHaveBeenCalledWith('beforeRemove', expect.anything())
    })

    it('should not track exercise_dropout when exercise is completed normally', async () => {
      const { getByText } = renderScreen()

      selectAnswerAndPressNext(getByText, 'Spachtel')
      selectAnswerAndPressNext(getByText, 'Auto')
      selectAnswerAndPressNext(getByText, 'Hose')
      fireEvent.press(getByText('Helm'))
      fireEvent.press(getByText(getLabels().exercises.showResults))

      await waitFor(() => expect(navigation.popTo).toHaveBeenCalled())

      act(() => beforeRemoveHandler!())

      expect(trackEvent).not.toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({ type: 'exercise_dropout' }),
      )
    })
  })
})
