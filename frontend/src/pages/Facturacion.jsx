import { useEffect, useMemo, useRef, useState } from 'react'
import Icon from '../components/ui/Icon.jsx'
import EmptyState from '../components/ui/EmptyState.jsx'
import ErrorState from '../components/ui/ErrorState.jsx'
import CreateInvoiceModal from '../components/work/CreateInvoiceModal.jsx'
import InvoiceDetailModal from '../components/work/InvoiceDetailModal.jsx'
import BillingCompanyCard from '../components/work/BillingCompanyCard.jsx'
import InvoiceList from '../components/work/InvoiceList.jsx'
import { getCompanies, getRoutes } from '../lib/api.js'
import {
  createInvoice,
  groupPendingByCompany,
  invoiceStatusCounts,
  nextInvoiceNumber,
  sortInvoices,
  updateInvoiceStatus,
} from '../lib/billing.js'
import { loadInvoices, saveInvoices } from '../lib/invoiceStorage.js'
import {
  formatCount,
  formatCurrency,
  formatMonth,
  shiftMonth,
  toInputDate,
  toInputMonth,
} from '../lib/format.js'

import '../styles/work.css'

export default function Facturacion() {
  const currentMonth = toInputMonth()
  const [month, setMonth] = useState(currentMonth)
  const [companies, setCompanies] = useState([])
  const [routes, setRoutes] = useState([])
  const [status, setStatus] = useState('loading')
  const [error, setError] = useState(null)
  const [invoices, setInvoices] = useState(() => loadInvoices())
  const [createModalOpen, setCreateModalOpen] = useState(false)
  const [createCompanyId, setCreateCompanyId] = useState('')
  const [generateError, setGenerateError] = useState(null)
  const [detailInvoiceId, setDetailInvoiceId] = useState('')
  const [reloadToken, setReloadToken] = useState(0)
  const requestRef = useRef(0)

  useEffect(() => {
    const requestId = ++requestRef.current

    Promise.all([getCompanies(), getRoutes({ month })])
      .then(([loadedCompanies, loadedRoutes]) => {
        if (requestId !== requestRef.current) return
        setCompanies(loadedCompanies)
        setRoutes(loadedRoutes)
        setStatus('ready')
        setError(null)
      })
      .catch((err) => {
        if (requestId !== requestRef.current) return
        setStatus('error')
        setError(err)
      })
  }, [month, reloadToken])

  const startLoad = () => {
    setStatus('loading')
    setError(null)
    setRoutes([])
    setCompanies([])
  }

  const selectMonth = (value) => {
    if (!value || value === month) return
    startLoad()
    setMonth(value)
  }

  const retry = () => {
    startLoad()
    setReloadToken((token) => token + 1)
  }

  const pendingGroups = useMemo(
    () => groupPendingByCompany(routes, companies, invoices),
    [routes, companies, invoices],
  )

  const orderedInvoices = useMemo(() => sortInvoices(invoices), [invoices])

  const detailInvoice = useMemo(
    () =>
      orderedInvoices.find((invoice) => invoice.id === detailInvoiceId) ?? null,
    [orderedInvoices, detailInvoiceId],
  )

  const monthInvoices = useMemo(
    () => orderedInvoices.filter((invoice) => invoice.period === month),
    [orderedInvoices, month],
  )

  const statusCounts = useMemo(
    () => invoiceStatusCounts(monthInvoices),
    [monthInvoices],
  )

  const pendingTotal = pendingGroups.reduce(
    (sum, group) => sum + group.total,
    0,
  )
  const pendingLines = pendingGroups.reduce(
    (sum, group) => sum + group.lineCount,
    0,
  )
  const sentTotal = monthInvoices
    .filter((invoice) => invoice.status === 'SENT')
    .reduce((sum, invoice) => sum + invoice.total, 0)
  const paidTotal = monthInvoices
    .filter((invoice) => invoice.status === 'PAID')
    .reduce((sum, invoice) => sum + invoice.total, 0)
  const draftTotal = monthInvoices
    .filter((invoice) => invoice.status === 'DRAFT')
    .reduce((sum, invoice) => sum + invoice.total, 0)

  const periodLabel = formatMonth(month)

  const changeMonth = (offset) => {
    selectMonth(shiftMonth(month || currentMonth, offset))
  }

  const openCreateModal = (companyId = '') => {
    setGenerateError(null)
    setCreateCompanyId(companyId)
    setCreateModalOpen(true)
  }

  const closeCreateModal = () => {
    setCreateModalOpen(false)
    setCreateCompanyId('')
    setGenerateError(null)
  }

  const handleCreateInvoice = ({ group, lines }) => {
    if (!group || !lines?.length) return

    try {
      const invoice = createInvoice({
        company: group,
        lines,
        period: month,
        invoiceDate: toInputDate(),
        number: nextInvoiceNumber(invoices),
      })

      setInvoices((current) => {
        const next = [...current, invoice]
        saveInvoices(next)
        return next
      })
      closeCreateModal()
    } catch (err) {
      setGenerateError(err)
    }
  }

  const updateInvoiceById = (invoiceId, updater) => {
    setInvoices((current) => {
      const updated = current.map((item) =>
        item.id === invoiceId ? updater(item) : item,
      )
      saveInvoices(updated)
      return updated
    })
  }

  const handleMarkSent = (invoice) => {
    updateInvoiceById(invoice.id, (item) =>
      updateInvoiceStatus(item, 'SENT'),
    )
  }

  const handleMarkPaid = (invoice) => {
    updateInvoiceById(invoice.id, (item) =>
      updateInvoiceStatus(item, 'PAID'),
    )
  }

  const handleSaveInvoice = (invoiceId, changes) => {
    updateInvoiceById(invoiceId, (item) => ({
      ...item,
      ...changes,
      updatedAt: new Date().toISOString(),
    }))
  }

  const openInvoiceDetail = (invoice) => {
    setDetailInvoiceId(invoice.id)
  }

  const closeInvoiceDetail = () => {
    setDetailInvoiceId('')
  }

  const pendingEmptyText =
    routes.length === 0
      ? `No hay rutas registradas para ${periodLabel}. Registra rutas para poder facturarlas.`
      : `Todas las rutas de ${periodLabel} ya están incluidas en una factura.`

  return (
    <>
      <div className="page-head">
        <div>
          <p className="page-head__eyebrow">Trabajo</p>
          <h1 className="page-head__title">Facturación</h1>
          <p className="page-head__desc">
            Revisa lo que falta facturar de {periodLabel} y actualiza el estado
            de tus facturas.
          </p>
        </div>

        <div className="billing-head__actions">
          <div className="billing-period" role="group" aria-label="Selector de mes">
            <button
              type="button"
              className="icon-button billing-period__nav"
              onClick={() => changeMonth(-1)}
              aria-label="Mes anterior"
            >
              <Icon name="chevronLeft" size={16} />
            </button>
            <input
              className="input billing-period__input"
              type="month"
              value={month}
              onChange={(event) => selectMonth(event.target.value)}
              aria-label="Mes a facturar"
            />
            <button
              type="button"
              className="icon-button billing-period__nav"
              onClick={() => changeMonth(1)}
              aria-label="Mes siguiente"
            >
              <Icon name="chevronRight" size={16} />
            </button>
            {month !== currentMonth ? (
              <button
                type="button"
                className="button button--ghost billing-period__today"
                onClick={() => selectMonth(currentMonth)}
              >
                Mes actual
              </button>
            ) : null}
          </div>

          <button
            type="button"
            className="button button--primary"
            onClick={() => openCreateModal()}
            disabled={status !== 'ready' || pendingGroups.length === 0}
          >
            <Icon name="plus" size={16} />
            Nueva factura
          </button>
        </div>
      </div>

      <div className="stats-grid billing-stats">
        <div className="stat stat--brand">
          <span className="stat__label">
            <Icon name="invoice" size={14} />
            Por facturar
          </span>
          <span className="stat__value">{formatCurrency(pendingTotal)}</span>
          <span className="stat__hint">
            {formatCount(pendingLines)} rutas ·{' '}
            {formatCount(pendingGroups.length)} empresas
          </span>
        </div>

        <div className="stat">
          <span className="stat__label">
            <Icon name="edit" size={14} />
            Borradores
          </span>
          <span className="stat__value">{formatCurrency(draftTotal)}</span>
          <span className="stat__hint">
            {formatCount(statusCounts.DRAFT)} facturas sin enviar
          </span>
        </div>

        <div className="stat stat--warning">
          <span className="stat__label">
            <Icon name="send" size={14} />
            Por cobrar
          </span>
          <span className="stat__value">{formatCurrency(sentTotal)}</span>
          <span className="stat__hint">
            {formatCount(statusCounts.SENT)} facturas enviadas
          </span>
        </div>

        <div className="stat stat--success">
          <span className="stat__label">
            <Icon name="check" size={14} />
            Cobrado
          </span>
          <span className="stat__value">{formatCurrency(paidTotal)}</span>
          <span className="stat__hint">
            {formatCount(statusCounts.PAID)} facturas pagadas
          </span>
        </div>
      </div>

      <section className="work-section">
        <div className="work-section__head">
          <div>
            <h2 className="work-section__title">Empresas por facturar</h2>
            <p className="work-section__subtitle">
              Detalle de las rutas pendientes de facturar en {periodLabel}.
            </p>
          </div>
          <span className="results-count">
            {formatCount(pendingGroups.length)} empresas
          </span>
        </div>

        {status === 'loading' ? (
          <p className="card card__subtitle billing-loading" role="status">
            Cargando rutas y empresas…
          </p>
        ) : status === 'error' ? (
          <ErrorState
            error={error}
            title="No se pudo cargar la facturación"
            onRetry={retry}
          />
        ) : pendingGroups.length > 0 ? (
          <div className="billing-grid">
            {pendingGroups.map((group) => (
              <BillingCompanyCard
                key={group.id}
                group={group}
                onGenerate={(selected) => openCreateModal(selected.companyId)}
              />
            ))}
          </div>
        ) : (
          <EmptyState
            icon="invoice"
            title="Sin rutas por facturar"
            text={pendingEmptyText}
          />
        )}
      </section>

      <section className="work-section">
        <div className="work-section__head">
          <div>
            <h2 className="work-section__title">Facturas</h2>
            <p className="work-section__subtitle">
              Facturas actuales y pasadas, de la más reciente a la más antigua.
            </p>
          </div>
          <span className="results-count">
            {formatCount(orderedInvoices.length)} facturas
          </span>
        </div>

        <p className="billing-note">
          Las facturas se guardan en este dispositivo. El servidor todavía no
          expone un módulo de facturación.
        </p>

        {orderedInvoices.length > 0 ? (
          <InvoiceList invoices={orderedInvoices} onOpen={openInvoiceDetail} />
        ) : (
          <EmptyState
            icon="invoice"
            title="Aún no hay facturas"
            text="Genera una factura desde las empresas pendientes para empezar a llevar su estado."
          />
        )}
      </section>
      <CreateInvoiceModal
        open={createModalOpen}
        onClose={closeCreateModal}
        onCreate={handleCreateInvoice}
        groups={pendingGroups}
        periodLabel={periodLabel}
        initialCompanyId={createCompanyId}
        error={generateError}
      />
      <InvoiceDetailModal
        open={Boolean(detailInvoice)}
        invoice={detailInvoice}
        onClose={closeInvoiceDetail}
        onMarkSent={handleMarkSent}
        onMarkPaid={handleMarkPaid}
        onSave={handleSaveInvoice}
      />
    </>
  )
}
