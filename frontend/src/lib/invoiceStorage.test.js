import { beforeEach, describe, expect, it } from 'vitest'
import {
  STORAGE_KEY,
  loadInvoices,
  normalizeInvoices,
  saveInvoices,
} from './invoiceStorage.js'

const SAMPLE = {
  id: 'inv-1',
  number: 'FAC-2026-001',
  companyId: 'company-a',
  companyName: 'Acme',
  period: '2026-11',
  invoiceDate: '2026-11-30',
  status: 'SENT',
  subtotal: 800,
  total: 800,
  notes: '',
  createdAt: '2026-11-30T10:00:00.000Z',
  updatedAt: '2026-12-01T10:00:00.000Z',
  sentAt: '2026-12-01T10:00:00.000Z',
  paidAt: null,
  items: [
    {
      key: 'rc-1',
      routeCompanyId: 'rc-1',
      date: '2026-11-02',
      city: 'Monterrey',
      amount: 500,
    },
  ],
}

describe('invoiceStorage', () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  it('devuelve una lista vacía cuando no hay datos', () => {
    expect(loadInvoices()).toEqual([])
  })

  it('tolera JSON corrupto', () => {
    window.localStorage.setItem(STORAGE_KEY, '{no-es-json')
    expect(loadInvoices()).toEqual([])
  })

  it('ignora valores que no son una lista', () => {
    expect(normalizeInvoices(null)).toEqual([])
    expect(normalizeInvoices({ id: 'inv-1' })).toEqual([])
  })

  it('descarta registros inválidos y normaliza los montos', () => {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify([
        null,
        { id: '', companyId: 'company-b', items: [] },
        { id: 'inv-2', companyId: 'company-c' },
        {
          id: 'inv-1',
          companyId: 'company-a',
          items: [{ key: 'rc-1', amount: '120.5' }],
          subtotal: '120.5',
          total: '120.5',
        },
      ]),
    )

    const invoices = loadInvoices()
    expect(invoices).toHaveLength(1)
    expect(invoices[0]).toMatchObject({
      id: 'inv-1',
      total: 120.5,
      subtotal: 120.5,
      status: 'DRAFT',
    })
    expect(invoices[0].items[0]).toMatchObject({
      key: 'rc-1',
      routeCompanyId: 'rc-1',
      amount: 120.5,
    })
  })

  it('guarda y recupera las facturas', () => {
    saveInvoices([SAMPLE])

    expect(loadInvoices()).toHaveLength(1)
    expect(loadInvoices()[0]).toMatchObject({
      id: 'inv-1',
      number: 'FAC-2026-001',
      companyName: 'Acme',
      status: 'SENT',
      total: 800,
      sentAt: '2026-12-01T10:00:00.000Z',
    })
    expect(loadInvoices()[0].items[0]).toMatchObject({
      key: 'rc-1',
      amount: 500,
    })
  })
})
