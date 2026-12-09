import { beforeEach, describe, expect, it, vi } from 'vitest'

const { repositoryMock, routesRepositoryMock } = vi.hoisted(() => ({
  repositoryMock: {
    createCompany: vi.fn(),
    createCompanyBillingContact: vi.fn(),
    getAllCompanies: vi.fn(),
    getPackageRates: vi.fn(),
  },
  routesRepositoryMock: { getRouteRates: vi.fn() },
}))

vi.mock('./companies.repository', () => ({ default: repositoryMock }))
vi.mock('../routes/routes.repository', () => ({ default: routesRepositoryMock }))

import companiesService from './companies.service.js'

describe('companies.service', () => {
  beforeEach(() => vi.clearAllMocks())

  it('getCompanies delega en el repositorio con el userId', async () => {
    repositoryMock.getAllCompanies.mockResolvedValue([{ id: '1' }])
    const result = await companiesService.getCompanies('user-1')
    expect(repositoryMock.getAllCompanies).toHaveBeenCalledWith('user-1')
    expect(result).toEqual([{ id: '1' }])
  })

  it('getCompanyRates usa tarifas de ruta para ROUTE', async () => {
    routesRepositoryMock.getRouteRates.mockResolvedValue([{ amount: '100' }])
    const result = await companiesService.getCompanyRates('ROUTE', 'user-1')
    expect(routesRepositoryMock.getRouteRates).toHaveBeenCalledOnce()
    expect(repositoryMock.getPackageRates).not.toHaveBeenCalled()
    expect(result).toEqual({
      routingType: 'ROUTE',
      companyRate: [{ amount: '100' }],
    })
  })

  it('getCompanyRates pasa el userId a las tarifas de paquete', async () => {
    repositoryMock.getPackageRates.mockResolvedValue([{ amount: '200' }])
    const result = await companiesService.getCompanyRates('PACKAGE', 'user-1')
    expect(repositoryMock.getPackageRates).toHaveBeenCalledWith('user-1')
    expect(routesRepositoryMock.getRouteRates).not.toHaveBeenCalled()
    expect(result).toEqual({
      routingType: 'PACKAGE',
      companyRate: [{ amount: '200' }],
    })
  })

  it('getCompanyRates devuelve lista vacía si el usuario no tiene tarifas', async () => {
    repositoryMock.getPackageRates.mockResolvedValue([])
    const result = await companiesService.getCompanyRates('PACKAGE', 'user-1')
    expect(result).toEqual({ routingType: 'PACKAGE', companyRate: [] })
  })

  it('getCompanyRates normaliza null a lista vacía', async () => {
    repositoryMock.getPackageRates.mockResolvedValue(null)
    const result = await companiesService.getCompanyRates('PACKAGE', 'user-1')
    expect(result).toEqual({ routingType: 'PACKAGE', companyRate: [] })
  })

  it('createCompany crea empresa y contacto y formatea fechas', async () => {
    repositoryMock.createCompany.mockResolvedValue({
      id: 'company-1',
      createdAt: '2026-01-01T00:00:00Z',
      updatedAt: '2026-01-02T00:00:00Z',
      legalName: 'Acme',
    })
    repositoryMock.createCompanyBillingContact.mockResolvedValue({
      id: 'contact-1',
      companyId: 'company-1',
      createdAt: '2026-01-01T00:00:00Z',
      updatedAt: '2026-01-02T00:00:00Z',
    })

    const result = await companiesService.createCompany(
      { cuit: '1', legalName: 'Acme' },
      'user-1',
    )

    expect(repositoryMock.createCompany).toHaveBeenCalledWith(
      { cuit: '1', legalName: 'Acme' },
      'user-1',
    )
    expect(repositoryMock.createCompanyBillingContact).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'company-1' }),
      { cuit: '1', legalName: 'Acme' },
    )
    expect(result).toEqual({
      company: {
        id: 'company-1',
        createdAt: '2026-01-01T00:00:00Z',
        updatedAt: '2026-01-02T00:00:00Z',
        legalName: 'Acme',
      },
      billingContact: {
        id: 'contact-1',
        companyId: 'company-1',
        createdAt: '2026-01-01T00:00:00Z',
        updatedAt: '2026-01-02T00:00:00Z',
      },
    })
  })

  it('createCompany devuelve billingContact null si no se crea', async () => {
    repositoryMock.createCompany.mockResolvedValue({
      id: 'company-1',
      createdAt: '2026-01-01T00:00:00Z',
      updatedAt: '2026-01-01T00:00:00Z',
    })
    repositoryMock.createCompanyBillingContact.mockResolvedValue(null)

    const result = await companiesService.createCompany(
      { cuit: '1', legalName: 'Acme' },
      'user-1',
    )
    expect(result.billingContact).toBeNull()
  })
})