import React, { ReactElement, useRef } from 'react'
import { Platform, Pressable } from 'react-native'
import { launchImageLibrary } from 'react-native-image-picker'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Camera, useCameraDevice } from 'react-native-vision-camera'
import styled, { useTheme } from 'styled-components/native'

import { CircleIcon, ImageIcon } from '../../../../assets/images'
import CameraOverlay from '../../../components/CameraOverlay'
import PressableOpacity from '../../../components/PressableOpacity'
import useAppState from '../../../hooks/useAppState'
import { reportError } from '../../../services/sentry'

const GALLERY_ICON_SIZE = 30
const TAKE_IMAGE_ICON_SIZE = 70

const StyledCamera = styled(Camera)`
  flex: 1;
`

const TakeImageButtonContainer = styled.View`
  flex: 2;
  align-items: center;
  margin-right: ${GALLERY_ICON_SIZE}px;
`

const Container = styled(SafeAreaView)`
  flex-direction: row;
  opacity: 0.5;
  position: absolute;
  justify-content: center;
  align-items: center;
  width: 100%;
  bottom: 0;
  padding: ${props => props.theme.spacings.lg};
  background-color: ${props => props.theme.colors.black};
`

const takePhotoWithCamera = async (camera: Camera): Promise<string> => {
  const file = await camera.takePhoto()
  return Platform.OS === 'ios' ? file.path : `file://${file.path}`
}

const pickImageFromGallery = async (): Promise<string | undefined> => {
  const { assets } = await launchImageLibrary({ mediaType: 'photo' })
  return assets?.[0]?.uri
}

type ImageSelectionOverlayProps = {
  setVisible: (visible: boolean) => void
  pushImage: (imageUri: string) => void
}

const ImageSelectionOverlay = ({ setVisible, pushImage }: ImageSelectionOverlayProps): ReactElement | null => {
  const device = useCameraDevice('back')
  const camera = useRef<Camera>(null)
  const { inForeground } = useAppState()
  const theme = useTheme()

  const takePhoto = async (): Promise<void> => {
    const currentCamera = camera.current
    if (currentCamera === null) {
      return
    }
    try {
      const filePath = await takePhotoWithCamera(currentCamera)
      pushImage(filePath)
      setVisible(false)
    } catch (error) {
      reportError(error)
    }
  }

  const openGallery = async (): Promise<void> => {
    try {
      const imageUri = await pickImageFromGallery()
      if (imageUri !== undefined) {
        pushImage(imageUri)
        setVisible(false)
      }
    } catch (error) {
      reportError(error)
    }
  }

  return (
    <CameraOverlay setVisible={setVisible}>
      {device && (
        <StyledCamera
          ref={camera}
          device={device}
          photo
          photoQualityBalance='speed'
          isActive={inForeground}
          testID='camera'
        />
      )}
      <Container>
        <PressableOpacity onPress={openGallery}>
          <ImageIcon
            width={GALLERY_ICON_SIZE}
            height={GALLERY_ICON_SIZE}
            color={theme.colors.backgroundAccent}
            testID='gallery-icon'
          />
        </PressableOpacity>
        <TakeImageButtonContainer>
          <Pressable onPress={takePhoto}>
            <CircleIcon
              width={TAKE_IMAGE_ICON_SIZE}
              height={TAKE_IMAGE_ICON_SIZE}
              color={theme.colors.backgroundAccent}
              testID='take-image-icon'
            />
          </Pressable>
        </TakeImageButtonContainer>
      </Container>
    </CameraOverlay>
  )
}

export default ImageSelectionOverlay
