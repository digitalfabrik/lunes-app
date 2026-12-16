import { useCallback } from 'react'

import { JobId, StandardJob } from '../models/Job'
import { getJob } from '../services/CmsApi'
import { tokenForJob } from '../services/storageUtils'
import { Return, useLoadAsync } from './useLoadAsync'
import useStorage from './useStorage'

const useLoadJob = (jobId: JobId): Return<StandardJob> => {
  const [selectedJobs] = useStorage('selectedJobs')
  const token = jobId.type === 'standard' ? tokenForJob(selectedJobs, jobId) : undefined
  const { type } = jobId
  const standardId = jobId.type === 'standard' ? jobId.id : 0
  const apiKey = jobId.type === 'load-protected' ? jobId.apiKey : ''

  return useLoadAsync(
    useCallback(() => {
      const id: JobId = type === 'standard' ? { type, id: standardId } : { type, apiKey }
      return getJob({ id, token })
    }, [type, standardId, apiKey, token]),
  )
}

export default useLoadJob
