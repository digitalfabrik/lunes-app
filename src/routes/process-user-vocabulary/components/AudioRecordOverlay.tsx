import React, { ReactElement, useMemo, useState } from 'react'
import { Modal as RNModal, Platform, Pressable } from 'react-native'
import { createSound } from 'react-native-nitro-sound'
import { PERMISSIONS } from 'react-native-permissions'
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context'
import styled, { useTheme } from 'styled-components/native'

import { CloseIcon, MicrophoneIcon } from '../../../../assets/images'
import NotAuthorisedView from '../../../components/NotAuthorisedView'
import { HeadingText } from '../../../components/text/Heading'
import useGrantPermissions from '../../../hooks/useGrantPermissions'
import { getLabels } from '../../../services/helpers'
import { reportError } from '../../../services/sentry'

const RECORD_BUTTON_SIZE = 96

const Container = styled(SafeAreaView)`
  flex: 1;
  background-color: ${props => props.theme.colors.backgroundAccent};
`

const Icon = styled.Pressable`
  align-self: flex-end;
  margin: ${props => `${props.theme.spacings.xs} ${props.theme.spacings.md}`};
`

const RecordIcon = styled(Pressable)<{ isPressed: boolean }>`
  width: ${RECORD_BUTTON_SIZE}px;
  height: ${RECORD_BUTTON_SIZE}px;
  align-self: center;
  align-items: center;
  justify-content: center;
  border-radius: 100px;
  background-color: ${props =>
    props.isPressed ? props.theme.colors.audioRecordingActive : props.theme.colors.disabled};
`

const Content = styled.View`
  margin-top: ${RECORD_BUTTON_SIZE}px;
  margin-bottom: ${props => props.theme.spacings.xxl};
  flex: 1;
  justify-content: space-between;
`

const Heading = styled(HeadingText)`
  text-align: center;
  font-size: ${props => props.theme.fonts.displayFontSize};
  line-height: ${props => props.theme.fonts.lineHeightDisplay};
`

const HeadingContainer = styled.View`
  min-height: ${RECORD_BUTTON_SIZE}px;
`

const RecordingInfo = styled.Text`
  font-size: ${props => props.theme.fonts.displayFontSize};
  text-align: center;
`

const MeteringInfo = styled.View`
  flex-direction: row;
  align-self: center;
  min-height: ${RECORD_BUTTON_SIZE}px;
`

const MeteringBar = styled.View<{ height: number }>`
  min-height: ${props => props.theme.spacings.xxs};
  height: ${props => `${props.height * 2}`}px;
  width: ${props => props.theme.spacings.xxs};
  background-color: ${props => props.theme.colors.audioRecordingActive};
  border-radius: 50px;
  align-self: center;
  margin: 0 1px;
`

const InfoContainer = styled.View`
  justify-content: flex-end;
`

type AudioRecordOverlayProps = {
  onClose: () => void
  onAudioRecorded: (recordingPath: string) => void
  setShowAudioRecordOverlay: (showAudioRecordOverlay: boolean) => void
}

const factor = 1000
// Power recording levels for metering differ between android and ios
// https://github.com/ziscloud/sound_recorder/blob/46544fc23b71e6f929b372fad0313c70b0301371/android/src/main/java/com/neuronbit/sound_recorder/SoundRecorderPlugin.java#L375
const androidFactor = 0.25
const maxRecordingTime = 5000
const minRecordingTime = 250

// Zero alignment of values with the minimum metering value
const cleanUpMeteringResults = (meteringResults: number[]): number[] =>
  meteringResults
    .filter(el => el !== Math.min(...meteringResults))
    .map((el, _, filteredResults) => el + Math.abs(Math.min(...filteredResults)))

const getCurrentMetering = (metering = 0): number => (Platform.OS === 'android' ? metering * androidFactor : metering)

const accuracy = 0.1
const audioRecorderPlayer = createSound()
audioRecorderPlayer.setSubscriptionDuration(accuracy)

const AudioRecordOverlay = ({
  onClose,
  setShowAudioRecordOverlay,
  onAudioRecorded,
}: AudioRecordOverlayProps): ReactElement => {
  const [meteringResults, setMeteringResults] = useState<number[]>([])
  const [recordingTime, setRecordingTime] = useState<number>(0)
  const [isPressed, setIsPressed] = useState<boolean>(false)
  const { permissionGranted, permissionRequested } = useGrantPermissions(
    Platform.OS === 'ios' ? PERMISSIONS.IOS.MICROPHONE : PERMISSIONS.ANDROID.RECORD_AUDIO,
  )
  const { hold, talk } = getLabels().general.audio
  const { description } = getLabels().general.audio.noAuthorization
  const theme = useTheme()
  const stringifiedRecordingTime = audioRecorderPlayer.mmss(Math.floor(recordingTime / factor))

  const cleanedMetering = useMemo(() => cleanUpMeteringResults(meteringResults), [meteringResults])

  const onStopRecording = async (): Promise<void> => {
    audioRecorderPlayer.removeRecordBackListener()
    if (recordingTime < minRecordingTime) {
      // If the button is just tapped and the recording is stopped to fast, an error is thrown from which it is not possible to recover
      // https://github.com/hyochan/react-native-nitro-sound/issues/490
      setIsPressed(false)
      setTimeout(() => {
        audioRecorderPlayer.stopRecorder().catch(reportError)
        setRecordingTime(0)
      }, minRecordingTime)
      return
    }
    try {
      const recordingPath = await audioRecorderPlayer.stopRecorder()
      if (recordingPath.includes('file://')) {
        onAudioRecorded(recordingPath)
        setShowAudioRecordOverlay(false)
      } else {
        setRecordingTime(0)
      }
    } catch (e) {
      reportError(e)
    }
    setIsPressed(false)
  }

  const onStartRecording = async (): Promise<void> => {
    if (recordingTime !== 0) {
      return
    }
    try {
      setMeteringResults([])
      await audioRecorderPlayer.startRecorder(undefined, undefined, true)
      audioRecorderPlayer.addRecordBackListener(async e => {
        setMeteringResults(oldMeteringResults => [
          ...oldMeteringResults,
          Math.floor(getCurrentMetering(e.currentMetering)),
        ])
        setRecordingTime(e.currentPosition)
        if (e.currentPosition > maxRecordingTime) {
          await onStopRecording()
        }
      })
    } catch (error) {
      reportError(error)
    }
    setIsPressed(true)
  }

  return (
    <RNModal visible transparent animationType='fade' onRequestClose={onClose} accessibilityViewIsModal>
      <SafeAreaProvider>
        <Container>
          <Icon onPress={onClose} accessibilityRole='button' accessibilityLabel={getLabels().general.close}>
            <CloseIcon width={theme.spacingsPlain.lg} height={theme.spacingsPlain.lg} color={theme.colors.primary} />
          </Icon>
          <>
            {permissionGranted && (
              <Content>
                <HeadingContainer>
                  <Heading>{isPressed ? talk : hold}</Heading>
                </HeadingContainer>
                <InfoContainer>
                  <MeteringInfo>
                    {cleanedMetering.map((element, index) => (
                      // eslint-disable-next-line react/no-array-index-key -- no better key available and order of items doesn't change
                      <MeteringBar key={index} height={element} />
                    ))}
                  </MeteringInfo>
                  <RecordingInfo>{stringifiedRecordingTime.slice(1, stringifiedRecordingTime.length)}</RecordingInfo>
                </InfoContainer>
                <RecordIcon
                  onPressIn={onStartRecording}
                  onPressOut={onStopRecording}
                  isPressed={isPressed}
                  accessibilityRole='button'
                  accessibilityLabel={isPressed ? talk : hold}
                  testID='record-audio-button'
                >
                  <MicrophoneIcon width={theme.spacingsPlain.xxl} height={theme.spacingsPlain.xxl} />
                </RecordIcon>
              </Content>
            )}
          </>
          {permissionRequested && !permissionGranted && (
            <NotAuthorisedView description={description} setVisible={setShowAudioRecordOverlay} />
          )}
        </Container>
      </SafeAreaProvider>
    </RNModal>
  )
}

export default AudioRecordOverlay
