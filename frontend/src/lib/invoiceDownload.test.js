import { describe, expect, it } from 'vitest'
import { buildInvoiceHtml } from './invoiceDownload.js'

const INVOICE = {
  id: 'inv-1',
  number: 'FAC-2026-001',
  companyName: 'Acme & Cía <S.A.>',
  period: '2026-11',
  invoiceDate: '2026-11-30',
  status: 'SENT',
  total: 800,
  notes: 'Pago a 30 días',
  items: [
    {
      key: 'rc-1',
      date: '2026-11-02',
      city: 'Monterrey',
      routeType: 'PNU',
      packagesReceived: 12,
      packagesUndelivered: 1,
      amount: 500,
    },
  ],
}

describe('invoiceDownload', () => {
  it('genera un documento con los datos de la factura', () => {
    const html = buildInvoiceHtml(INVOICE)

    expect(html).toContain('FAC-2026-001')
    expect(html).toContain('Acme &amp; Cía &lt;S.A.&gt;')
    expect(html).toContain('noviembre')
    expect(html).toContain('Monterrey')
    expect(html).toContain('$800.00')
    expect(html).toContain('Enviada')
    expect(html).toContain('Pago a 30 días')
  })

  it('escapa el contenido para que no se interprete como HTML', () => {
    const html = buildInvoiceHtml({
      ...INVOICE,
      number: '<script>alert(1)</script>',
      notes: 'Nota <b>importante</b>',
    })

    expect(html).not.toContain('<script>alert(1)</script>')
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;')
    expect(html).toContain('Nota &lt;b&gt;importante&lt;/b&gt;')
  })
})
