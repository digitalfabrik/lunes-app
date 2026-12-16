import { useCallback } from 'react'

import { StandardUnit } from '../models/Unit'
import VocabularyItem from '../models/VocabularyItem'
import { getWordsByUnit } from '../services/CmsApi'
import useLoadAsync, { Return } from './useLoadAsync'

const useLoadWordsByUnit = (unit: StandardUnit): Return<VocabularyItem[]> =>
  useLoadAsync(useCallback(() => getWordsByUnit(unit), [unit]))

export default useLoadWordsByUnit
