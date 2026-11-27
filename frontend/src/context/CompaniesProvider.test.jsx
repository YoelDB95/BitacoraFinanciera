import { useContext } from 'react'
import { render, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { CompaniesProvider } from './CompaniesProvider.jsx'
import { AuthContext } from './AuthContext.js'
import { CompaniesContext } from './CompaniesContext.js'
import { getCompanies } from '../lib/api.js'

vi.mock('../lib/api.js', () => ({
  createCompany: vi.fn(),
  getCompanies: vi.fn(),
  fromApiCompany: (company) => company,
}))

function Probe() {
  const { companies } = useContext(CompaniesContext)
  return <output data-testid="count">{companies.length}</output>
}

function renderWithAuth(isAuthenticated) {
  return render(
    <AuthContext.Provider value={{ isAuthenticated }}>
      <CompaniesProvider>
        <Probe />
      </CompaniesProvider>
    </AuthContext.Provider>,
  )
}

describe('CompaniesProvider', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.clearAllMocks()
    getCompanies.mockResolvedValue([])
  })

  it('does not request companies while unauthenticated', async () => {
    renderWithAuth(false)

    await waitFor(() => expect(getCompanies).not.toHaveBeenCalled())
  })

  it('loads companies once the session is authenticated', async () => {
    const { rerender } = renderWithAuth(false)
    expect(getCompanies).not.toHaveBeenCalled()

    rerender(
      <AuthContext.Provider value={{ isAuthenticated: true }}>
        <CompaniesProvider>
          <Probe />
        </CompaniesProvider>
      </AuthContext.Provider>,
    )

    await waitFor(() => expect(getCompanies).toHaveBeenCalledTimes(1))
  })
})
