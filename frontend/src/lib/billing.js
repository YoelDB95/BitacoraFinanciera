import { routeAmount } from './work.js'
import { companyLabel } from './routeDisplay.js'

export const INVOICE_STATUS = {
  DRAFT: 'DRAFT',
  SENT: 'SENT',
  PAID: 'PAID',
}

export const INVOICE_STATUS_META = {
  DRAFT: { value: 'DRAFT', label: 'Borrador', tone: 'draft', icon: 'invoice' },
  SENT: { value: 'SENT', label: 'Enviada', tone: 'sent', icon: 'send' },
  PAID: { value: 'PAID', label: 'Pagada', tone: 'paid', icon: 'check' },
}

export const INVOICE_STATUS_OPTIONS = Object.values(INVOICE_STATUS_META)

const NEXT_STATUS = {
  DRAFT: 'SENT',
  SENT: 'PAID',
  PAID: null,
}

export function invoiceStatusMeta(status) {
  const key = String(status ?? '').toUpperCase()
  return INVOICE_STATUS_META[key] ?? INVOICE_STATUS_META.DRAFT
}

export function nextInvoiceStatus(status) {
  const key = String(status ?? '').toUpperCase()
  return NEXT_STATUS[key] ?? null
}

export function billingLineKey(route) {
  return route?.routeCompanyId ?? route?.id ?? ''
}

function createInvoiceId() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return `inv-${crypto.randomUUID()}`
  }
  return `inv-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

function sortLinesByDateDesc(lines = []) {
  return [...lines].sort((a, b) => {
    const dateOrder = String(b.date ?? '').localeCompare(String(a.date ?? ''))
    if (dateOrder !== 0) return dateOrder
    return String(b.key ?? '').localeCompare(String(a.key ?? ''))
  })
}

function indexCompanies(companies = []) {
  const index = new Map()
  for (const company of companies) {
    if (company?.id) index.set(company.id, company)
  }
  return index
}

export function billingLineFromRoute(route, company) {
  const entry = route?.empresas?.[0] ?? {}
  const explicitAmount = routeAmount(route)
  const packagesReceived = Number(entry.paquetes) || 0
  const amount =
    explicitAmount != null
      ? Number(explicitAmount)
      : packagesReceived * (Number(company?.tarifa) || 0)

  return {
    key: billingLineKey(route),
    routeId: route?.routeId ?? '',
    routeCompanyId: route?.routeCompanyId ?? route?.id ?? '',
    companyId: entry.companyId ?? '',
    companyName: entry.companyName ?? companyLabel(company),
    date: route?.fecha ?? '',
    city: route?.city ?? '',
    routeCode: route?.routeCode ?? '',
    routingType: entry.routingType ?? company?.routingType ?? '',
    routeType: entry.routeTypeName || entry.routeTypeCode || '',
    packagesReceived,
    packagesUndelivered: Number(entry.noEntregados) || 0,
    amount: Number.isFinite(amount) ? amount : 0,
  }
}

export function billingLinesFromRoutes(routes = [], companies = []) {
  const index = indexCompanies(companies)
  return routes
    .map((route) => billingLineFromRoute(route, index.get(route?.empresas?.[0]?.companyId)))
    .filter((line) => line.key)
}

export function invoicedLineKeys(invoices = []) {
  const keys = new Set()

  for (const invoice of invoices) {
    for (const item of invoice?.items ?? []) {
      const key = item?.key ?? item?.routeCompanyId
      if (key) keys.add(String(key))
    }
  }

  return keys
}

export function pendingBillingLines(routes = [], companies = [], invoices = []) {
  const invoiced = invoicedLineKeys(invoices)
  return billingLinesFromRoutes(routes, companies).filter(
    (line) => !invoiced.has(String(line.key)),
  )
}

export function groupPendingByCompany(routes = [], companies = [], invoices = []) {
  const index = indexCompanies(companies)
  const groups = new Map()

  for (const line of pendingBillingLines(routes, companies, invoices)) {
    const company = index.get(line.companyId)
    const groupId = line.companyId || line.companyName || 'sin-empresa'

    if (!groups.has(groupId)) {
      groups.set(groupId, {
        id: groupId,
        companyId: line.companyId,
        companyName: company ? companyLabel(company) : line.companyName || 'Empresa',
        company: company ?? null,
        routingType: company?.routingType ?? line.routingType ?? '',
        lines: [],
        lineCount: 0,
        total: 0,
        packagesReceived: 0,
        packagesUndelivered: 0,
      })
    }

    const group = groups.get(groupId)
    group.lines.push(line)
    group.total += line.amount
    group.packagesReceived += line.packagesReceived
    group.packagesUndelivered += line.packagesUndelivered
  }

  return [...groups.values()]
    .map((group) => ({
      ...group,
      lineCount: group.lines.length,
      lines: sortLinesByDateDesc(group.lines),
    }))
    .sort((a, b) => a.companyName.localeCompare(b.companyName))
}

export function invoiceTotals(items = []) {
  const subtotal = items.reduce(
    (sum, item) => sum + (Number(item?.amount) || 0),
    0,
  )
  return { subtotal, total: subtotal }
}

export function nextInvoiceNumber(invoices = [], year = new Date().getFullYear()) {
  const prefix = `FAC-${year}-`
  let max = 0

  for (const invoice of invoices) {
    const number = String(invoice?.number ?? '')
    if (!number.startsWith(prefix)) continue

    const sequence = Number.parseInt(number.slice(prefix.length), 10)
    if (Number.isInteger(sequence) && sequence > max) max = sequence
  }

  return `${prefix}${String(max + 1).padStart(3, '0')}`
}

export function createInvoice({
  company,
  lines = [],
  period = '',
  invoiceDate = '',
  number = '',
  id,
} = {}) {
  const { subtotal, total } = invoiceTotals(lines)
  const now = new Date().toISOString()

  return {
    id: id ?? createInvoiceId(),
    number,
    companyId: company?.companyId ?? company?.id ?? '',
    companyName: company?.companyName ?? companyLabel(company?.company),
    period,
    invoiceDate,
    status: INVOICE_STATUS.DRAFT,
    subtotal,
    total,
    notes: '',
    createdAt: now,
    updatedAt: now,
    sentAt: null,
    paidAt: null,
    items: lines.map((line) => ({ ...line })),
  }
}

export function updateInvoiceStatus(invoice, status, at = new Date().toISOString()) {
  const meta = invoiceStatusMeta(status)

  return {
    ...invoice,
    status: meta.value,
    updatedAt: at,
    sentAt: meta.value === 'SENT' ? (invoice.sentAt ?? at) : (invoice.sentAt ?? null),
    paidAt: meta.value === 'PAID' ? (invoice.paidAt ?? at) : (invoice.paidAt ?? null),
  }
}

export function advanceInvoice(invoice, at = new Date().toISOString()) {
  const next = nextInvoiceStatus(invoice?.status)
  if (!next) return invoice
  return updateInvoiceStatus(invoice, next, at)
}

export function sortInvoices(invoices = []) {
  return [...invoices].sort((a, b) => {
    const periodOrder = String(b?.period ?? '').localeCompare(
      String(a?.period ?? ''),
    )
    if (periodOrder !== 0) return periodOrder

    const dateOrder = String(b?.invoiceDate ?? '').localeCompare(
      String(a?.invoiceDate ?? ''),
    )
    if (dateOrder !== 0) return dateOrder

    return String(b?.number ?? '').localeCompare(String(a?.number ?? ''))
  })
}

export function invoiceStatusCounts(invoices = []) {
  const counts = { DRAFT: 0, SENT: 0, PAID: 0 }

  for (const invoice of invoices) {
    const { value } = invoiceStatusMeta(invoice?.status)
    if (value in counts) counts[value] += 1
  }

  return counts
}
