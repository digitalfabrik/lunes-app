import { useCallback } from 'react'

import { StandardJob } from '../models/Job'
import { StandardVocabularyItem } from '../models/VocabularyItem'
import { getWordsByJob } from '../services/CmsApi'
import useLoadAsync, { Return } from './useLoadAsync'

const useLoadWordsByJob = (job: StandardJob): Return<StandardVocabularyItem[]> =>
  useLoadAsync(useCallback(() => getWordsByJob(job), [job]))

export default useLoadWordsByJob
