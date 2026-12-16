import { renderHook, waitFor } from '@testing-library/react-native'
import { mocked } from 'jest-mock'
import React, { ReactElement, ReactNode } from 'react'

import { JobId } from '../../models/Job'
import { getJob } from '../../services/CmsApi'
import { StorageCache, StorageCacheContext } from '../../services/Storage'
import { mockJobs } from '../../testing/mockJob'
import useLoadJob from '../useLoadJob'

jest.mock('../../services/CmsApi')

describe('useLoadJob', () => {
  let storageCache: StorageCache

  const wrapper = ({ children }: { children: ReactNode }): ReactElement =>
    React.createElement(StorageCacheContext.Provider, { value: storageCache }, children)

  beforeEach(async () => {
    storageCache = StorageCache.createDummy()
    mocked(getJob).mockResolvedValue(mockJobs()[0]!)
    await storageCache.setItem('selectedJobs', [{ id: 42, token: 'telc_token' }, { id: 1 }])
  })

  it('should load a job of a content area with the token stored for it', async () => {
    renderHook(() => useLoadJob({ type: 'standard', id: 42 }), { wrapper })

    await waitFor(() => expect(getJob).toHaveBeenCalledWith({ id: { type: 'standard', id: 42 }, token: 'telc_token' }))
  })

  it('should load a public job without a token', async () => {
    renderHook(() => useLoadJob({ type: 'standard', id: 1 }), { wrapper })

    await waitFor(() => expect(getJob).toHaveBeenCalledWith({ id: { type: 'standard', id: 1 }, token: undefined }))
  })

  it('should not load the job again when rerendered with the same job', async () => {
    const jobId: JobId = { type: 'standard', id: 1 }
    const { result, rerender } = renderHook(({ id }: { id: JobId }) => useLoadJob(id), {
      wrapper,
      initialProps: { id: jobId },
    })
    await waitFor(() => expect(result.current.loading).toBe(false))

    rerender({ id: jobId })

    expect(getJob).toHaveBeenCalledTimes(1)
  })

  it('should not load the job again when rerendered with an equal job id', async () => {
    const jobId: JobId = { type: 'standard', id: 1 }
    const { result, rerender } = renderHook(({ id }: { id: JobId }) => useLoadJob(id), {
      wrapper,
      initialProps: { id: jobId },
    })
    await waitFor(() => expect(result.current.loading).toBe(false))

    rerender({ id: { ...jobId } })

    expect(getJob).toHaveBeenCalledTimes(1)
    expect(result.current.loading).toBe(false)
  })
})
