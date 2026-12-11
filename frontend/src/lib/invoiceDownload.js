import { invoiceStatusMeta } from './billing.js'
import {
  formatCount,
  formatCurrency,
  formatDate,
  formatMonth,
} from './format.js'

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function safeFileName(value) {
  const name = String(value ?? '').trim() || 'factura'
  return name.replace(/[^\w.-]+/g, '-')
}

function itemMeta(item) {
  const parts = [
    item.routeType || item.routingType,
    item.routeCode,
    `${formatCount(item.packagesReceived)} pzs`,
  ].filter(Boolean)

  if (Number(item.packagesUndelivered) > 0) {
    parts.push(`${formatCount(item.packagesUndelivered)} no entregados`)
  }

  return parts.join(' · ')
}

function itemRow(item) {
  return `
          <tr>
            <td class="date">${escapeHtml(formatDate(item.date) || 'Sin fecha')}</td>
            <td>
              <strong>${escapeHtml(item.city || 'Sin ciudad')}</strong>
              <span>${escapeHtml(itemMeta(item))}</span>
            </td>
            <td class="amount">${escapeHtml(formatCurrency(item.amount))}</td>
          </tr>`
}

export function buildInvoiceHtml(invoice) {
  const status = invoiceStatusMeta(invoice?.status)
  const items = Array.isArray(invoice?.items) ? invoice.items : []
  const number = invoice?.number || 'Sin folio'
  const companyName = invoice?.companyName || 'Empresa'
  const period = formatMonth(invoice?.period) || 'Sin período'
  const invoiceDate = formatDate(invoice?.invoiceDate) || 'Sin fecha'
  const total = formatCurrency(invoice?.total)

  return `<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Factura ${escapeHtml(number)}</title>
  <style>
    :root { color-scheme: light; }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 40px 24px;
      background: #f4f5f9;
      color: #131722;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif;
      line-height: 1.5;
    }
    .invoice {
      width: 100%;
      max-width: 760px;
      margin: 0 auto;
      padding: 32px;
      border-radius: 16px;
      background: #fff;
      box-shadow: 0 16px 40px -24px rgba(15, 23, 42, 0.45);
    }
    header {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 16px;
      padding-bottom: 20px;
      border-bottom: 1px solid #e6e8ef;
    }
    .eyebrow {
      margin: 0 0 4px;
      color: #6b7280;
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 0.12em;
      text-transform: uppercase;
    }
    h1 { margin: 0; font-size: 24px; letter-spacing: -0.02em; }
    .company { margin: 4px 0 0; color: #6b7280; font-size: 14px; }
    .status {
      display: inline-flex;
      align-items: center;
      padding: 5px 12px;
      border-radius: 999px;
      background: #eef2ff;
      color: #4338ca;
      font-size: 12px;
      font-weight: 700;
      white-space: nowrap;
    }
    .meta {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 14px;
      margin: 22px 0;
      padding: 16px;
      border-radius: 12px;
      background: #f8f9fc;
    }
    .meta dt {
      margin: 0;
      color: #6b7280;
      font-size: 10px;
      font-weight: 700;
      letter-spacing: 0.09em;
      text-transform: uppercase;
    }
    .meta dd { margin: 4px 0 0; font-size: 14px; font-weight: 650; }
    table { width: 100%; border-collapse: collapse; }
    thead th {
      padding: 8px 10px;
      border-bottom: 1px solid #e6e8ef;
      color: #6b7280;
      font-size: 10px;
      font-weight: 700;
      letter-spacing: 0.09em;
      text-align: left;
      text-transform: uppercase;
    }
    thead th.amount, tbody td.amount { text-align: right; }
    tbody td {
      padding: 11px 10px;
      border-bottom: 1px solid #f0f1f5;
      vertical-align: top;
      font-size: 13px;
    }
    tbody tr:last-child td { border-bottom: 0; }
    tbody td.date { color: #6b7280; white-space: nowrap; }
    tbody td strong { display: block; font-size: 13px; }
    tbody td span { color: #6b7280; font-size: 11px; }
    tbody td.amount { font-weight: 700; white-space: nowrap; }
    .total {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      margin-top: 20px;
      padding: 16px 18px;
      border-radius: 12px;
      background: #ecfdf3;
      border: 1px solid #bbf7d0;
    }
    .total span { color: #166534; font-size: 12px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; }
    .total strong { color: #15803d; font-size: 24px; letter-spacing: -0.02em; }
    .notes {
      margin: 18px 0 0;
      padding: 14px 16px;
      border-radius: 12px;
      background: #f8f9fc;
      color: #4b5563;
      font-size: 13px;
      white-space: pre-wrap;
    }
    .empty { margin: 0; padding: 16px; color: #6b7280; font-size: 13px; }
    footer {
      margin-top: 26px;
      padding-top: 16px;
      border-top: 1px solid #e6e8ef;
      color: #9ca3af;
      font-size: 11px;
      text-align: center;
    }
    @media (max-width: 560px) {
      body { padding: 16px; }
      .invoice { padding: 20px; }
      header { flex-direction: column; }
      .meta { grid-template-columns: 1fr; }
    }
    @media print {
      body { padding: 0; background: #fff; }
      .invoice { max-width: none; padding: 0; box-shadow: none; }
    }
  </style>
</head>
<body>
  <main class="invoice">
    <header>
      <div>
        <p class="eyebrow">Factura</p>
        <h1>${escapeHtml(number)}</h1>
        <p class="company">${escapeHtml(companyName)}</p>
      </div>
      <span class="status">${escapeHtml(status.label)}</span>
    </header>

    <dl class="meta">
      <div>
        <dt>Mes de facturación</dt>
        <dd>${escapeHtml(period)}</dd>
      </div>
      <div>
        <dt>Fecha de emisión</dt>
        <dd>${escapeHtml(invoiceDate)}</dd>
      </div>
      <div>
        <dt>Rutas</dt>
        <dd>${escapeHtml(formatCount(items.length))}</dd>
      </div>
    </dl>

    ${
      items.length > 0
        ? `<table>
      <thead>
        <tr>
          <th>Fecha</th>
          <th>Ruta / paquetes</th>
          <th class="amount">Importe</th>
        </tr>
      </thead>
      <tbody>${items.map(itemRow).join('')}
      </tbody>
    </table>`
        : '<p class="empty">Esta factura no tiene rutas asociadas.</p>'
    }

    <div class="total">
      <span>Total</span>
      <strong>${escapeHtml(total)}</strong>
    </div>

    ${
      invoice?.notes
        ? `<p class="notes">${escapeHtml(invoice.notes)}</p>`
        : ''
    }

    <footer>Documento generado desde Bitácora financiera.</footer>
  </main>
</body>
</html>
`
}

export function downloadInvoice(invoice) {
  if (
    !invoice ||
    typeof document === 'undefined' ||
    typeof Blob === 'undefined' ||
    typeof URL === 'undefined' ||
    typeof URL.createObjectURL !== 'function'
  ) {
    return false
  }

  const html = buildInvoiceHtml(invoice)
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')

  link.href = url
  link.download = `${safeFileName(invoice.number)}.html`
  link.rel = 'noopener'
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)

  return true
}
