import { describe, expect, it } from 'vitest'
import {
  advanceInvoice,
  createInvoice,
  groupPendingByCompany,
  invoiceStatusCounts,
  invoicedLineKeys,
  nextInvoiceNumber,
  pendingBillingLines,
  sortInvoices,
  updateInvoiceStatus,
} from './billing.js'

const COMPANIES = [
  {
    id: 'company-a',
    legalName: 'Acme',
    nombre: 'Acme',
    routingType: 'ROUTE',
    tarifa: 10,
  },
  {
    id: 'company-b',
    legalName: 'Beta',
    nombre: 'Beta',
    routingType: 'PACKAGE',
    tarifa: 5,
  },
]

const ROUTES = [
  {
    id: 'rc-1',
    routeId: 'route-1',
    routeCompanyId: 'rc-1',
    fecha: '2026-11-02',
    city: 'Monterrey',
    routeCode: 'RT-101',
    billingAmount: null,
    rateAmount: 500,
    empresas: [
      {
        companyId: 'company-a',
        companyName: 'Acme',
        routingType: 'ROUTE',
        routeTypeName: 'PNU',
        paquetes: 12,
        noEntregados: 1,
      },
    ],
  },
  {
    id: 'rc-2',
    routeId: 'route-2',
    routeCompanyId: 'rc-2',
    fecha: '2026-11-05',
    city: 'Guadalupe',
    routeCode: 'RT-102',
    billingAmount: null,
    rateAmount: null,
    empresas: [
      {
        companyId: 'company-b',
        companyName: 'Beta',
        routingType: 'PACKAGE',
        routeTypeName: 'Ruta A',
        paquetes: 4,
        noEntregados: 0,
      },
    ],
  },
  {
    id: 'rc-3',
    routeId: 'route-3',
    routeCompanyId: 'rc-3',
    fecha: '2026-11-09',
    city: 'Saltillo',
    routeCode: 'RT-103',
    billingAmount: 300,
    rateAmount: 700,
    empresas: [
      {
        companyId: 'company-a',
        companyName: 'Acme',
        routingType: 'ROUTE',
        routeTypeName: 'Ruta B',
        paquetes: 8,
        noEntregados: 2,
      },
    ],
  },
]

describe('billing', () => {
  it('agrupa las rutas pendientes por empresa y suma sus montos', () => {
    const groups = groupPendingByCompany(ROUTES, COMPANIES, [])
    const acme = groups.find((group) => group.id === 'company-a')
    const beta = groups.find((group) => group.id === 'company-b')

    expect(groups).toHaveLength(2)
    expect(acme).toMatchObject({
      companyName: 'Acme',
      lineCount: 2,
      total: 800,
      packagesReceived: 20,
      packagesUndelivered: 3,
    })
    expect(acme.lines.map((line) => line.key)).toEqual(['rc-3', 'rc-1'])

    // Sin tarifa explícita se usa la tarifa de la empresa por paquete.
    expect(beta).toMatchObject({ lineCount: 1, total: 20 })
  })

  it('excluye las rutas que ya pertenecen a una factura', () => {
    const invoices = [
      {
        id: 'inv-1',
        items: [{ key: 'rc-2', routeCompanyId: 'rc-2' }],
      },
    ]

    expect(invoicedLineKeys(invoices)).toEqual(new Set(['rc-2']))
    expect(
      pendingBillingLines(ROUTES, COMPANIES, invoices).map((line) => line.key),
    ).toEqual(['rc-1', 'rc-3'])

    const groups = groupPendingByCompany(ROUTES, COMPANIES, invoices)
    expect(groups.map((group) => group.id)).toEqual(['company-a'])
  })

  it('numera las facturas por año tomando el mayor consecutivo', () => {
    expect(nextInvoiceNumber([], 2026)).toBe('FAC-2026-001')
    expect(
      nextInvoiceNumber(
        [
          { number: 'FAC-2026-001' },
          { number: 'FAC-2026-007' },
          { number: 'FAC-2025-099' },
        ],
        2026,
      ),
    ).toBe('FAC-2026-008')
  })

  it('crea un borrador con el detalle y los totales de las rutas', () => {
    const invoice = createInvoice({
      company: { companyId: 'company-a', companyName: 'Acme' },
      lines: [
        { key: 'rc-1', amount: 500 },
        { key: 'rc-3', amount: 300 },
      ],
      period: '2026-11',
      invoiceDate: '2026-11-30',
      number: 'FAC-2026-001',
      id: 'inv-test',
    })

    expect(invoice).toMatchObject({
      id: 'inv-test',
      status: 'DRAFT',
      companyId: 'company-a',
      companyName: 'Acme',
      period: '2026-11',
      invoiceDate: '2026-11-30',
      subtotal: 800,
      total: 800,
      sentAt: null,
      paidAt: null,
    })
    expect(invoice.items).toHaveLength(2)
  })

  it('avanza el estado de borrador a enviada y pagada', () => {
    const draft = createInvoice({
      company: { companyId: 'company-a', companyName: 'Acme' },
      lines: [{ key: 'rc-1', amount: 500 }],
      period: '2026-11',
      invoiceDate: '2026-11-30',
      number: 'FAC-2026-001',
      id: 'inv-test',
    })

    const sent = advanceInvoice(draft, '2026-12-01T10:00:00.000Z')
    expect(sent.status).toBe('SENT')
    expect(sent.sentAt).toBe('2026-12-01T10:00:00.000Z')
    expect(sent.paidAt).toBeNull()

    const paid = advanceInvoice(sent, '2026-12-05T10:00:00.000Z')
    expect(paid.status).toBe('PAID')
    expect(paid.sentAt).toBe('2026-12-01T10:00:00.000Z')
    expect(paid.paidAt).toBe('2026-12-05T10:00:00.000Z')

    expect(advanceInvoice(paid)).toBe(paid)
  })

  it('permite actualizar el estado directamente sin perder fechas', () => {
    const sent = updateInvoiceStatus(
      { id: 'inv-1', status: 'DRAFT', sentAt: null, paidAt: null },
      'SENT',
      '2026-12-01T10:00:00.000Z',
    )
    const paid = updateInvoiceStatus(sent, 'PAID', '2026-12-05T10:00:00.000Z')

    expect(paid).toMatchObject({
      status: 'PAID',
      sentAt: '2026-12-01T10:00:00.000Z',
      paidAt: '2026-12-05T10:00:00.000Z',
    })
  })

  it('ordena las facturas de la más reciente a la más antigua', () => {
    const ordered = sortInvoices([
      { id: 'a', period: '2026-09', invoiceDate: '2026-09-30', number: 'FAC-2026-001' },
      { id: 'b', period: '2026-11', invoiceDate: '2026-11-15', number: 'FAC-2026-003' },
      { id: 'c', period: '2026-11', invoiceDate: '2026-11-30', number: 'FAC-2026-002' },
    ])

    expect(ordered.map((invoice) => invoice.id)).toEqual(['c', 'b', 'a'])
  })

  it('cuenta las facturas por estado', () => {
    expect(
      invoiceStatusCounts([
        { status: 'DRAFT' },
        { status: 'DRAFT' },
        { status: 'SENT' },
        { status: 'PAID' },
        { status: 'PAID' },
        { status: 'UNKNOWN' },
      ]),
    ).toEqual({ DRAFT: 3, SENT: 1, PAID: 2 })
  })
})
