import { fireEvent } from '@testing-library/react-native'
import React from 'react'

import useGrantPermissions from '../../../../hooks/useGrantPermissions'
import { getLabels } from '../../../../services/helpers'
import render from '../../../../testing/render'
import AudioRecordOverlay from '../AudioRecordOverlay'

jest.mock('../../../../hooks/useGrantPermissions')
jest.mock('react-native-permissions', () => require('react-native-permissions/mock'))
jest.mock('react-native-nitro-sound', () => ({
  createSound: () => ({
    setSubscriptionDuration: jest.fn(),
    mmss: () => '00:00',
    startRecorder: jest.fn(async () => 'recording.m4a'),
    stopRecorder: jest.fn(async () => 'recording.m4a'),
    addRecordBackListener: jest.fn(),
    removeRecordBackListener: jest.fn(),
  }),
}))

describe('AudioRecordOverlay', () => {
  const { hold, talk } = getLabels().general.audio

  beforeEach(() => {
    jest.mocked(useGrantPermissions).mockReturnValue({ permissionGranted: true, permissionRequested: true })
  })

  it('should name the record button after what to do next', async () => {
    const { getByRole, findByRole } = render(
      <AudioRecordOverlay onClose={jest.fn()} onAudioRecorded={jest.fn()} setShowAudioRecordOverlay={jest.fn()} />,
    )

    fireEvent(getByRole('button', { name: hold }), 'pressIn')

    expect(await findByRole('button', { name: talk })).toBeDefined()
  })
})
