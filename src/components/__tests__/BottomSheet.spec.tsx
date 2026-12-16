import { waitFor } from '@testing-library/react-native'
import React, { ReactElement } from 'react'
import { Text } from 'react-native'

import render from '../../testing/render'
import BottomSheet from '../BottomSheet'

describe('BottomSheet', () => {
  const content = 'Sheet content'

  const sheet = (visible: boolean, text: string = content): ReactElement => (
    <BottomSheet visible={visible}>
      <Text>{text}</Text>
    </BottomSheet>
  )

  it('should show the content while visible and hide it again once closed', async () => {
    const { queryByText, rerender } = render(sheet(true))
    expect(queryByText(content)).toBeTruthy()

    // The sheet stays mounted until the closing animation completed, so it only disappears afterwards
    rerender(sheet(false))

    await waitFor(() => expect(queryByText(content)).toBeNull())
  })

  it('should keep showing the last visible content while closing', async () => {
    const newContent = 'New content'

    const { queryByText, rerender } = render(sheet(true))
    rerender(sheet(false, newContent))

    expect(queryByText(content)).toBeTruthy()
    expect(queryByText(newContent)).toBeNull()
    await waitFor(() => expect(queryByText(content)).toBeNull())
  })
})
