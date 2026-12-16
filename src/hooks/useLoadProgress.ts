import { useCallback } from 'react'

import Job from '../models/Job'
import { getProgress } from '../services/helpers'
import { Return, useLoadAsync } from './useLoadAsync'
import useStorage from './useStorage'

const useLoadProgress = (job: Job): Return<number> => {
  const [progress] = useStorage('progress')
  return useLoadAsync(useCallback(() => getProgress(progress, job), [progress, job]))
}

export default useLoadProgress
