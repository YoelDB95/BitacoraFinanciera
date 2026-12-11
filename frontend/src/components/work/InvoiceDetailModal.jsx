import { useState } from 'react'
import Modal from '../ui/Modal.jsx'
import Icon from '../ui/Icon.jsx'
import FormErrors from '../ui/FormErrors.jsx'
import {
  formatCount,
  formatCurrency,
  formatDate,
  formatMonth,
} from '../../lib/format.js'
import { invoiceStatusMeta } from '../../lib/billing.js'
import { downloadInvoice } from '../../lib/invoiceDownload.js'

function itemMeta(item) {
  return [
    item.routeType || item.routingType,
    item.routeCode,
    `${formatCount(item.packagesReceived)} pzs`,
    Number(item.packagesUndelivered) > 0
      ? `${formatCount(item.packagesUndelivered)} no entregados`
      : null,
  ]
    .filter(Boolean)
    .join(' · ')
}

export default function InvoiceDetailModal({
  open,
  onClose,
  invoice,
  onMarkSent,
  onMarkPaid,
  onSave,
}) {
  const [editing, setEditing] = useState(false)

  if (!invoice) return null

  const meta = invoiceStatusMeta(invoice.status)
  const items = Array.isArray(invoice.items) ? invoice.items : []
  const packages = items.reduce(
    (sum, item) => sum + (Number(item.packagesReceived) || 0),
    0,
  )
  const isSent = meta.value !== 'DRAFT'
  const isPaid = meta.value === 'PAID'

  const handleClose = () => {
    setEditing(false)
    onClose()
  }

  const handleSave = (changes) => {
    onSave?.(invoice.id, changes)
    setEditing(false)
  }

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title={invoice.number || 'Factura sin folio'}
      description={
        editing
          ? 'Edita los datos generales de la factura.'
          : 'Detalle, estado y acciones de la factura.'
      }
      icon="invoice"
      footer={
        editing ? (
          <div className="invoice-detail__actions">
            <span className="invoice-detail__actions-spacer" />
            <button
              type="button"
              className="button button--ghost"
              onClick={() => setEditing(false)}
            >
              Cancelar
            </button>
            <button
              type="submit"
              form="invoice-edit-form"
              className="button button--primary"
            >
              <Icon name="check" size={16} />
              Guardar cambios
            </button>
          </div>
        ) : (
          <div className="invoice-detail__actions">
            <button
              type="button"
              className="button button--ghost"
              onClick={() => downloadInvoice(invoice)}
            >
              <Icon name="download" size={16} />
              Descargar
            </button>
            <button
              type="button"
              className="button button--ghost"
              onClick={() => setEditing(true)}
            >
              <Icon name="edit" size={16} />
              Editar
            </button>
            <span className="invoice-detail__actions-spacer" />
            <button
              type="button"
              className="button button--ghost"
              onClick={() => onMarkSent?.(invoice)}
              disabled={isSent}
            >
              <Icon name="send" size={16} />
              {isSent ? 'Enviada' : 'Marcar enviada'}
            </button>
            <button
              type="button"
              className="button button--primary"
              onClick={() => onMarkPaid?.(invoice)}
              disabled={isPaid}
            >
              <Icon name="check" size={16} />
              {isPaid ? 'Pagada' : 'Marcar pagada'}
            </button>
          </div>
        )
      }
    >
      {editing ? (
        <InvoiceEditForm
          key={invoice.id}
          invoice={invoice}
          onSave={handleSave}
        />
      ) : (
        <div className="invoice-view">
          <div className="invoice-view__hero">
            <div className="invoice-view__hero-main">
              <span className="invoice-view__eyebrow">Factura</span>
              <span className="invoice-view__number">
                {invoice.number || 'Sin folio'}
              </span>
              <span className="invoice-view__company">
                {invoice.companyName || 'Empresa'}
              </span>
            </div>
            <span className={`badge badge--${meta.tone}`}>
              <Icon name={meta.icon} size={12} />
              {meta.label}
            </span>
          </div>

          <dl className="invoice-view__meta">
            <div className="invoice-view__meta-item">
              <dt>Mes de facturación</dt>
              <dd>{formatMonth(invoice.period) || '—'}</dd>
            </div>
            <div className="invoice-view__meta-item">
              <dt>Fecha de emisión</dt>
              <dd>{formatDate(invoice.invoiceDate) || '—'}</dd>
            </div>
            <div className="invoice-view__meta-item">
              <dt>Rutas</dt>
              <dd>{formatCount(items.length)}</dd>
            </div>
            <div className="invoice-view__meta-item">
              <dt>Paquetes</dt>
              <dd>{formatCount(packages)}</dd>
            </div>
          </dl>

          <section className="invoice-view__section">
            <div className="invoice-view__section-head">
              <h3 className="invoice-view__section-title">
                Paquetes y rutas
              </h3>
              <span className="invoice-view__section-count">
                {formatCount(items.length)}{' '}
                {items.length === 1 ? 'ruta' : 'rutas'}
              </span>
            </div>

            {items.length > 0 ? (
              <ul className="invoice-view__items">
                {items.map((item, index) => (
                  <li
                    className="invoice-view__item"
                    key={item.key || item.routeCompanyId || index}
                  >
                    <span className="invoice-view__item-date">
                      {formatDate(item.date) || 'Sin fecha'}
                    </span>
                    <span className="invoice-view__item-main">
                      <span className="invoice-view__item-city">
                        {item.city || 'Sin ciudad'}
                      </span>
                      <span className="invoice-view__item-meta">
                        {itemMeta(item) || 'Ruta'}
                      </span>
                    </span>
                    <span className="invoice-view__item-amount">
                      {formatCurrency(item.amount)}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="invoice-view__empty">
                Esta factura no tiene rutas asociadas.
              </p>
            )}
          </section>

          {invoice.notes ? (
            <p className="invoice-view__notes">{invoice.notes}</p>
          ) : null}

          <div className="invoice-view__total">
            <span>Total</span>
            <strong>{formatCurrency(invoice.total)}</strong>
          </div>
        </div>
      )}
    </Modal>
  )
}

function InvoiceEditForm({ invoice, onSave }) {
  const [form, setForm] = useState({
    number: invoice.number ?? '',
    period: invoice.period ?? '',
    invoiceDate: invoice.invoiceDate ?? '',
    notes: invoice.notes ?? '',
  })
  const [errors, setErrors] = useState({})

  const update = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }))
    setErrors((current) => ({ ...current, [field]: undefined }))
  }

  const handleSubmit = (event) => {
    event.preventDefault()

    const nextErrors = {}
    if (!form.number.trim()) {
      nextErrors.number = 'Ingresa el número de la factura.'
    }
    if (!form.period) {
      nextErrors.period = 'Selecciona el mes de facturación.'
    }
    if (!form.invoiceDate) {
      nextErrors.invoiceDate = 'Selecciona la fecha de emisión.'
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors)
      return
    }

    onSave({
      number: form.number.trim(),
      period: form.period,
      invoiceDate: form.invoiceDate,
      notes: form.notes.trim(),
    })
  }

  return (
    <form id="invoice-edit-form" onSubmit={handleSubmit} noValidate>
      <FormErrors
        errors={errors}
        title="No se pudo guardar la factura"
        description="Corregí los campos marcados para continuar."
      />

      <div className="modal__grid" style={{ marginBottom: 16 }}>
        <div className="field">
          <label className="field__label" htmlFor="invoice-edit-number">
            Número de factura <span>*</span>
          </label>
          <input
            id="invoice-edit-number"
            className="input"
            value={form.number}
            onChange={(event) => update('number', event.target.value)}
            placeholder="FAC-2026-001"
            aria-invalid={Boolean(errors.number)}
          />
          {errors.number && (
            <span className="field__error">
              <Icon name="alert" size={13} />
              {errors.number}
            </span>
          )}
        </div>

        <div className="field">
          <label className="field__label" htmlFor="invoice-edit-date">
            Fecha de emisión <span>*</span>
          </label>
          <input
            id="invoice-edit-date"
            className="input"
            type="date"
            value={form.invoiceDate}
            onChange={(event) => update('invoiceDate', event.target.value)}
            aria-invalid={Boolean(errors.invoiceDate)}
          />
          {errors.invoiceDate && (
            <span className="field__error">
              <Icon name="alert" size={13} />
              {errors.invoiceDate}
            </span>
          )}
        </div>
      </div>

      <div className="field" style={{ marginBottom: 16 }}>
        <label className="field__label" htmlFor="invoice-edit-period">
          Mes de facturación <span>*</span>
        </label>
        <input
          id="invoice-edit-period"
          className="input"
          type="month"
          value={form.period}
          onChange={(event) => update('period', event.target.value)}
          aria-invalid={Boolean(errors.period)}
        />
        {errors.period && (
          <span className="field__error">
            <Icon name="alert" size={13} />
            {errors.period}
          </span>
        )}
      </div>

      <div className="field">
        <label className="field__label" htmlFor="invoice-edit-notes">
          Notas
        </label>
        <textarea
          id="invoice-edit-notes"
          className="textarea"
          rows={3}
          value={form.notes}
          onChange={(event) => update('notes', event.target.value)}
          placeholder="Notas internas sobre la factura"
        />
      </div>

      <p className="invoice-view__edit-hint">
        La empresa y las rutas facturadas no se modifican desde este formulario.
      </p>
    </form>
  )
}
