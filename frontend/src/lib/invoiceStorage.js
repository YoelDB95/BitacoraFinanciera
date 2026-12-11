const STORAGE_KEY = 'bitacora.facturacion.v1'

function isValidInvoice(value) {
  if (!value || typeof value !== 'object') return false
  const id = value.id
  if (typeof id !== 'string' && typeof id !== 'number') return false
  if (String(id).trim() === '') return false
  return Array.isArray(value.items)
}

function normalizeItem(item = {}) {
  return {
    key: String(item.key ?? item.routeCompanyId ?? ''),
    routeId: String(item.routeId ?? ''),
    routeCompanyId: String(item.routeCompanyId ?? item.key ?? ''),
    companyId: String(item.companyId ?? ''),
    companyName: String(item.companyName ?? ''),
    date: String(item.date ?? ''),
    city: String(item.city ?? ''),
    routeCode: String(item.routeCode ?? ''),
    routingType: String(item.routingType ?? ''),
    routeType: String(item.routeType ?? ''),
    packagesReceived: Number(item.packagesReceived) || 0,
    packagesUndelivered: Number(item.packagesUndelivered) || 0,
    amount: Number(item.amount) || 0,
  }
}

export function normalizeInvoices(raw) {
  if (!Array.isArray(raw)) return []

  return raw.filter(isValidInvoice).map((invoice) => ({
    id: String(invoice.id),
    number: String(invoice.number ?? ''),
    companyId: String(invoice.companyId ?? ''),
    companyName: String(invoice.companyName ?? 'Empresa'),
    period: String(invoice.period ?? ''),
    invoiceDate: String(invoice.invoiceDate ?? ''),
    status: String(invoice.status ?? 'DRAFT'),
    subtotal: Number(invoice.subtotal) || 0,
    total: Number(invoice.total) || 0,
    notes: String(invoice.notes ?? ''),
    createdAt: invoice.createdAt ?? null,
    updatedAt: invoice.updatedAt ?? null,
    sentAt: invoice.sentAt ?? null,
    paidAt: invoice.paidAt ?? null,
    items: invoice.items
      .filter((item) => item && typeof item === 'object')
      .map(normalizeItem),
  }))
}

export function loadInvoices() {
  if (typeof window === 'undefined') return []

  try {
    const stored = window.localStorage.getItem(STORAGE_KEY)
    if (!stored) return []
    return normalizeInvoices(JSON.parse(stored))
  } catch {
    return []
  }
}

export function saveInvoices(invoices) {
  if (typeof window === 'undefined') return

  try {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(normalizeInvoices(invoices)),
    )
  } catch {
    // storage unavailable — keep state in memory only
  }
}

export { STORAGE_KEY }
