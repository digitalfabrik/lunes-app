import { renderHook, RenderHookResult, waitFor } from '@testing-library/react-native'

import { loadAsync, Return, useLoadAsync } from '../useLoadAsync'

describe('loadAsync', () => {
  const setData = jest.fn()
  const setError = jest.fn()
  const setLoading = jest.fn()

  it('should set everything correctly if loading succeeds', async () => {
    const request = async (): Promise<string> => 'myData'

    await loadAsync(request, setData, setError, setLoading)

    expect(setError).toHaveBeenCalledTimes(1)
    expect(setError).toHaveBeenCalledWith(null)
    expect(setData).toHaveBeenCalledTimes(1)
    expect(setData).toHaveBeenCalledWith('myData')
  })

  it('should set everything correctly if loading throws an error', async () => {
    const error = new Error('myError')
    const request = async (): Promise<void> => Promise.reject(error)
    await loadAsync(request, setData, setError, setLoading)
    expect(setError).toHaveBeenCalledTimes(1)
    expect(setError).toHaveBeenCalledWith(error)
    expect(setData).toHaveBeenCalledTimes(1)
    expect(setData).toHaveBeenCalledWith(null)
  })
})

describe('useLoadAsync', () => {
  type Props = { request: () => Promise<string> }

  const firstRequest = jest.fn(async (): Promise<string> => 'first data')
  const secondRequest = jest.fn(async (): Promise<string> => 'second data')

  const renderWithRequest = (request: Props['request']): RenderHookResult<Return<string>, Props> =>
    renderHook(({ request: currentRequest }: Props) => useLoadAsync(currentRequest), { initialProps: { request } })

  beforeEach(() => {
    firstRequest.mockClear()
    secondRequest.mockClear()
  })

  it('should load the data', async () => {
    const { result } = renderWithRequest(firstRequest)

    await waitFor(() => expect(result.current.data).toBe('first data'))
    expect(result.current.loading).toBe(false)
  })

  it('should not reload or change refresh when rerendered with the same request', async () => {
    const { result, rerender } = renderWithRequest(firstRequest)
    await waitFor(() => expect(result.current.loading).toBe(false))
    const firstRefresh = result.current.refresh

    rerender({ request: firstRequest })

    expect(result.current.refresh).toBe(firstRefresh)
    expect(firstRequest).toHaveBeenCalledTimes(1)
  })

  it('should reload when the request changes', async () => {
    const { result, rerender } = renderWithRequest(firstRequest)
    await waitFor(() => expect(result.current.data).toBe('first data'))

    rerender({ request: secondRequest })

    await waitFor(() => expect(result.current.data).toBe('second data'))
    expect(firstRequest).toHaveBeenCalledTimes(1)
    expect(secondRequest).toHaveBeenCalledTimes(1)
  })
})
