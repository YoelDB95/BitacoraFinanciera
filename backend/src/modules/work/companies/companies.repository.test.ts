import { beforeEach, describe, expect, it, vi } from 'vitest'

const { dbMock } = vi.hoisted(() => {
  type AnyCallback = (...args: unknown[]) => unknown
  const all = vi.fn()
  const include = vi.fn((_relation: string, _callback: AnyCallback) => ({ all }))
  const where = vi.fn((_callback: AnyCallback) => ({ include }))
  return {
    dbMock: {
      orm: { public: { Companies: { where } } },
      all,
      include,
      where,
    },
  }
})

const { andMock } = vi.hoisted(() => ({
  andMock: vi.fn((...args: unknown[]) => ({ and: args })),
}))

vi.mock('../../../prisma/db.js', () => ({ db: dbMock }))
vi.mock('@prisma/orm-postgres/orm-client', () => ({ and: andMock }))

import companiesRepository from './companies.repository.js'

describe('companies.repository.getPackageRates', () => {
  beforeEach(() => vi.clearAllMocks())

  it('filtra por usuario/empresa activa y mapea companyId ordenando por vigencia', async () => {
    dbMock.all.mockResolvedValue([
      {
        id: 'company-2',
        companyRates: [
          { id: 'rate-old', name: 'Paquete', unit: 'unidad', amount: '100', validFrom: '2025-01-01', validTo: null },
          { id: 'rate-new', name: 'Paquete', unit: 'unidad', amount: '150', validFrom: '2026-01-01', validTo: null },
        ],
      },
      {
        id: 'company-1',
        companyRates: [
          { id: 'rate-1', name: 'Caja', unit: 'caja', amount: '200', validFrom: '2025-06-01', validTo: '2025-12-31' },
        ],
      },
    ])

    const result = await companiesRepository.getPackageRates('user-1')

    // Verifica el filtro por userId + active
    const whereCallback = dbMock.where.mock.calls[0][0]
    const companyFilter = {
      userId: { eq: vi.fn((value: string) => ({ field: 'userId', value })) },
      active: { eq: vi.fn((value: boolean) => ({ field: 'active', value })) },
    }
    whereCallback(companyFilter)
    expect(companyFilter.userId.eq).toHaveBeenCalledWith('user-1')
    expect(companyFilter.active.eq).toHaveBeenCalledWith(true)
    expect(andMock).toHaveBeenCalled()

    // Verifica los campos seleccionados de companyRates
    const select = vi.fn()
    dbMock.include.mock.calls[0][1]({ select })
    expect(select).toHaveBeenCalledWith(
      'id',
      'companyId',
      'name',
      'unit',
      'amount',
      'validFrom',
      'validTo',
    )

    expect(result).toEqual([
      { id: 'rate-new', companyId: 'company-2', name: 'Paquete', unit: 'unidad', amount: '150', validFrom: '2026-01-01', validTo: null },
      { id: 'rate-1', companyId: 'company-1', name: 'Caja', unit: 'caja', amount: '200', validFrom: '2025-06-01', validTo: '2025-12-31' },
      { id: 'rate-old', companyId: 'company-2', name: 'Paquete', unit: 'unidad', amount: '100', validFrom: '2025-01-01', validTo: null },
    ])
  })

  it('devuelve [] si el usuario no tiene empresas', async () => {
    dbMock.all.mockResolvedValue([])
    await expect(companiesRepository.getPackageRates('user-2')).resolves.toEqual([])
  })

  it('devuelve [] si una empresa no tiene companyRates', async () => {
    dbMock.all.mockResolvedValue([{ id: 'company-3', companyRates: null }])
    await expect(companiesRepository.getPackageRates('user-3')).resolves.toEqual([])
  })
})