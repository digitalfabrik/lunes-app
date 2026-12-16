import { moveFile, unlink } from '@dr.pogodin/react-native-fs'
import { RouteProp } from '@react-navigation/native'
import { StackNavigationProp } from '@react-navigation/stack'
import React, { ReactElement, useState } from 'react'
import { Platform } from 'react-native'
import styled, { useTheme } from 'styled-components/native'

import { ImageCircleIcon } from '../../../assets/images'
import AudioRecorder from '../../components/AudioRecorder'
import Button from '../../components/Button'
import CustomTextInput from '../../components/CustomTextInput'
import Dropdown from '../../components/Dropdown'
import RouteWrapper from '../../components/RouteWrapper'
import Title from '../../components/Title'
import { ContentError } from '../../components/text/Content'
import { HintText } from '../../components/text/Hint'
import { ARTICLES, ArticleTypeExtended, BUTTONS_THEME, getArticleWithLabel } from '../../constants/data'
import { useStorageCache } from '../../hooks/useStorage'
import { UserVocabularyId, UserVocabularyItem } from '../../models/VocabularyItem'
import { RoutesParams } from '../../navigation/NavigationTypes'
import { getUserVocabularyFileUri, StorageCache } from '../../services/Storage'
import { getLabels } from '../../services/helpers'
import { reportError } from '../../services/sentry'
import {
  addUserVocabularyItem,
  editUserVocabularyItem,
  incrementNextUserVocabularyId,
} from '../../services/storageUtils'
import ImageSelectionOverlay from './components/ImageSelectionOverlay'
import Thumbnail from './components/Thumbnail'

const Root = styled.ScrollView`
  padding: ${props => props.theme.spacings.md};
  flex: 1;
`

const SaveButton = styled(Button)`
  margin: ${props => props.theme.spacings.lg} 0;
  align-self: center;
`

const AddImageButton = styled(Button)`
  margin-bottom: 0;
  margin-top: ${props => props.theme.spacings.sm};
  justify-content: flex-start;
  padding: 0;
`

const StyledHintText = styled(HintText)`
  margin-left: ${props => props.theme.spacings.xxl};
`

const ThumbnailContainer = styled.View`
  flex-direction: row;
`

const StyledTitle = styled(Title)`
  margin-top: 0;
`

type UserVocabularyItemInput = {
  itemToEdit: UserVocabularyItem | undefined
  word: string
  article: ArticleTypeExtended
  images: string[]
  recordingPath: string | null
  locallyDeletedImages: string[]
}

const saveUserVocabularyItem = async (
  storageCache: StorageCache,
  { itemToEdit, word, article, images, recordingPath, locallyDeletedImages }: UserVocabularyItemInput,
): Promise<void> => {
  let id: UserVocabularyId
  if (itemToEdit) {
    id = itemToEdit.id
    const originalImages = itemToEdit.images
    const imagesToBeDeletedInStorage = locallyDeletedImages.filter(image => originalImages.includes(image))
    await Promise.all(
      imagesToBeDeletedInStorage.map(async image => {
        await unlink(image)
      }),
    )
    if (itemToEdit.audio && recordingPath !== itemToEdit.audio) {
      await unlink(itemToEdit.audio)
    }
  } else {
    id = await incrementNextUserVocabularyId(storageCache)
  }

  const imagePaths = await Promise.all(
    images.map(async (image, index) => {
      let path: string
      const imageHasBeenSavedPreviously = itemToEdit?.images.includes(image)
      if (imageHasBeenSavedPreviously) {
        path = image
      } else {
        const timestamp = Date.now()
        path = getUserVocabularyFileUri(`image-${id.index}-${index}-${timestamp}.jpg`)
        await moveFile(image, path)
      }
      return path
    }),
  )

  const audioPath = getUserVocabularyFileUri(`audio-${id.index}`)
  const audioPathWithFormat = Platform.OS === 'ios' ? `${audioPath}.m4a` : `${audioPath}.mp4`
  const hasNewRecording = recordingPath !== null && recordingPath !== itemToEdit?.audio

  if (hasNewRecording) {
    await moveFile(recordingPath, audioPathWithFormat)
  }

  const itemToSave = {
    id,
    word,
    article: ARTICLES.find(articleType => articleType.id === article.id) ?? null,
    images: imagePaths,
    audio: hasNewRecording ? audioPathWithFormat : recordingPath,
    alternatives: [],
  }

  if (itemToEdit) {
    await editUserVocabularyItem(storageCache, itemToSave)
  } else {
    await addUserVocabularyItem(storageCache, itemToSave)
  }
}

type UserVocabularyProcessScreenProps = {
  navigation: StackNavigationProp<RoutesParams, 'UserVocabularyProcess'>
  route: RouteProp<RoutesParams, 'UserVocabularyProcess'>
}

const UserVocabularyProcessScreen = ({ navigation, route }: UserVocabularyProcessScreenProps): ReactElement => {
  const { itemToEdit } = route.params
  const storageCache = useStorageCache()
  const [images, setImages] = useState<string[]>(itemToEdit?.images ?? [])
  const [word, setWord] = useState<string>(itemToEdit?.word ?? '')
  const [article, setArticle] = useState<ArticleTypeExtended | null>(
    () => getArticleWithLabel().find(item => item.id === itemToEdit?.article?.id) ?? null,
  )
  const [hasWordErrorMessage, setHasWordErrorMessage] = useState<boolean>(false)
  const [hasArticleErrorMessage, setHasArticleErrorMessage] = useState<boolean>(false)
  const [hasImageErrorMessage, setHasImageErrorMessage] = useState<boolean>(false)
  const [showImageSelectionOverlay, setShowImageSelectionOverlay] = useState<boolean>(false)
  const [recordingPath, setRecordingPath] = useState<string | null>(itemToEdit?.audio ?? null)
  const [locallyDeletedImages, setLocallyDeletedImages] = useState<string[]>([])

  const {
    headline,
    addImage,
    wordPlaceholder,
    articlePlaceholder,
    errorMessage,
    saveButton,
    maxPictureUpload,
    requiredFields,
  } = getLabels().userVocabulary.creation
  const theme = useTheme()

  const resetFields = () => {
    setWord('')
    setArticle(null)
    setImages([])
    setRecordingPath(null)
    setHasWordErrorMessage(false)
    setHasArticleErrorMessage(false)
    setHasImageErrorMessage(false)
    setShowImageSelectionOverlay(false)
  }

  const onSave = async (): Promise<void> => {
    const hasError = word.length === 0 || !article || images.length === 0
    if (hasError) {
      setHasWordErrorMessage(word.length === 0)
      setHasArticleErrorMessage(!article)
      setHasImageErrorMessage(images.length === 0 || images.length > 3)
      return
    }

    try {
      await saveUserVocabularyItem(storageCache, {
        itemToEdit,
        word,
        article,
        images,
        recordingPath,
        locallyDeletedImages,
      })
      navigation.navigate('UserVocabularyList')
      resetFields()
    } catch (e) {
      reportError(e)
    }
  }

  const pushImage = (uri: string): void => setImages(old => [...old, uri])
  const deleteImage = (uri: string): void => {
    setImages(images => images.filter(image => image !== uri))
    setLocallyDeletedImages([...locallyDeletedImages, uri])
  }

  if (showImageSelectionOverlay) {
    return <ImageSelectionOverlay setVisible={setShowImageSelectionOverlay} pushImage={pushImage} />
  }

  return (
    <RouteWrapper>
      <Root keyboardShouldPersistTaps='handled'>
        <StyledTitle title={itemToEdit ? getLabels().userVocabulary.editing.headline : headline} />
        <CustomTextInput
          clearable
          value={word}
          onChangeText={setWord}
          placeholder={wordPlaceholder}
          errorMessage={hasWordErrorMessage ? errorMessage : ''}
        />
        <Dropdown
          data={getArticleWithLabel()}
          setValue={setArticle}
          value={article}
          errorMessage={hasArticleErrorMessage ? errorMessage : ''}
          placeholder={articlePlaceholder}
        />
        <ThumbnailContainer>
          {images.map(item => (
            <Thumbnail key={item} image={item} deleteImage={() => deleteImage(item)} />
          ))}
        </ThumbnailContainer>
        <AddImageButton
          onPress={() => setShowImageSelectionOverlay(true)}
          disabled={images.length >= 3}
          label={addImage}
          buttonTheme={BUTTONS_THEME.text}
          iconLeft={ImageCircleIcon}
          iconSize={theme.spacingsPlain.xl}
        />
        <StyledHintText>{maxPictureUpload}</StyledHintText>
        {hasImageErrorMessage && <ContentError>{getLabels().userVocabulary.creation.imageErrorMessage}</ContentError>}
        <AudioRecorder recordingPath={recordingPath} setRecordingPath={setRecordingPath} />
        <HintText>{requiredFields}</HintText>
        <SaveButton onPress={onSave} label={saveButton} buttonTheme={BUTTONS_THEME.contained} />
      </Root>
    </RouteWrapper>
  )
}

export default UserVocabularyProcessScreen
