import { beforeEach, describe, expect, it, vi } from 'vitest'

const { serviceMock } = vi.hoisted(() => ({
  serviceMock: {
    getCompanies: vi.fn(),
    createCompany: vi.fn(),
    getCompanyRates: vi.fn(),
  },
}))

vi.mock('./companies.service', () => ({ default: serviceMock }))

import companiesController from './companies.controller.js'

const createRes = () => {
  const res: any = {}
  res.status = vi.fn().mockReturnValue(res)
  res.json = vi.fn().mockReturnValue(res)
  return res
}
const createReq = (overrides: any = {}) => ({ body: {}, params: {}, ...overrides })
const expectErrorResponse = (res: any, status: number, body: object) => {
  expect({
    status: res.status.mock.lastCall?.[0],
    body: res.json.mock.lastCall?.[0],
  }).toEqual({ status, body })
}

describe('companies.controller', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  it('getCompanies mapea tarifa activa y contactos', async () => {
    serviceMock.getCompanies.mockResolvedValue([
      {
        id: 'company-1',
        cuit: '20-123',
        legalName: 'Acme',
        businessName: 'Acme SA',
        billingAddress: 'Calle 1',
        billingNotes: null,
        active: true,
        createdAt: '2026-01-01T00:00:00Z',
        updatedAt: '2026-01-02T00:00:00Z',
        routingType: 'ROUTE',
        companyRates: [{ amount: '1000', validFrom: new Date('2000-01-01'), validTo: null }],
        companyBillingContacts: [
          { id: 'c1', name: 'Ana', email: 'a@a.com', notes: null, isPrimary: true },
        ],
      },
    ])
    const res = createRes()

    await companiesController.getCompanies(createReq(), res)

    expect(serviceMock.getCompanies).toHaveBeenCalledWith('')
    expect(res.json).toHaveBeenCalledWith([
      expect.objectContaining({
        id: 'company-1',
        tarifa: 1000,
        routingType: 'ROUTE',
        billingContacts: [
          { id: 'c1', name: 'Ana', email: 'a@a.com', notes: null, isPrimary: true },
        ],
      }),
    ])
  })

  it('getCompanies responde 500 con un mensaje estable si el service falla', async () => {
    serviceMock.getCompanies.mockRejectedValue(new Error('boom'))
    const res = createRes()

    await companiesController.getCompanies(createReq(), res)

    expectErrorResponse(res, 500, {
      error: 'No se pudieron obtener las empresas',
    })
  })

  it('createCompany devuelve 400 y el mensaje de campos obligatorios', async () => {
    const res = createRes()

    await companiesController.createCompany(createReq({ body: { cuit: '1' } }), res)

    expectErrorResponse(res, 400, {
      error: 'cuit, legalName, email y nombre del contacto de facturación son obligatorios',
    })
    expect(serviceMock.createCompany).not.toHaveBeenCalled()
  })

  it('createCompany devuelve 400 con el mensaje de validación del service', async () => {
    serviceMock.createCompany.mockRejectedValue(new Error('CUIT inválido'))
    const res = createRes()
    const body = {
      cuit: '1',
      legalName: 'Acme',
      billingContactEmail: 'a@a.com',
      billingContactName: 'Ana',
    }

    await companiesController.createCompany(createReq({ body }), res)

    expectErrorResponse(res, 400, { error: 'CUIT inválido' })
  })

  it('createCompany crea con datos válidos', async () => {
    serviceMock.createCompany.mockResolvedValue({ company: { id: '1' } })
    const body = {
      cuit: '1',
      legalName: 'Acme',
      billingContactEmail: 'a@a.com',
      billingContactName: 'Ana',
    }
    const res = createRes()

    await companiesController.createCompany(createReq({ body, user: { id: 'user-123' } }), res)

    expect(serviceMock.createCompany).toHaveBeenCalledWith(body, 'user-123')
    expect(res.status).toHaveBeenCalledWith(201)
  })

  it('getCompanyRates devuelve las tarifas', async () => {
    serviceMock.getCompanyRates.mockResolvedValue({ routingType: 'ROUTE', companyRate: [] })
    const res = createRes()

    await companiesController.getCompanyRates(
      createReq({ params: { routingType: 'ROUTE' } }),
      res,
    )

    expect(serviceMock.getCompanyRates).toHaveBeenCalledWith('ROUTE', '')
    expect(res.json).toHaveBeenCalledWith({ routingType: 'ROUTE', companyRate: [] })
  })

  it('getCompanyRates responde 500 con un mensaje estable si el service falla', async () => {
    serviceMock.getCompanyRates.mockRejectedValue(new Error('boom'))
    const res = createRes()

    await companiesController.getCompanyRates(createReq({ params: { routingType: 'PACKAGE' } }), res)

    expectErrorResponse(res, 500, {
      error: 'No se pudieron obtener las tarifas de la compania',
    })
  })

  it('getCompanyRates transmite el ID del usuario autenticado', async () => {
    serviceMock.getCompanyRates.mockResolvedValue({
      routingType: 'PACKAGE',
      companyRate: [],
    })
    const res = createRes()

    await companiesController.getCompanyRates(
      createReq({ params: { routingType: 'PACKAGE' }, user: { id: 'user-123' } }),
      res,
    )

    expect(serviceMock.getCompanyRates).toHaveBeenCalledWith('PACKAGE', 'user-123')
    expect(res.json).toHaveBeenCalledWith({ routingType: 'PACKAGE', companyRate: [] })
  })
})