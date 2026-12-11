import { useMemo, useState } from 'react'
import Modal from '../ui/Modal.jsx'
import Icon from '../ui/Icon.jsx'
import ErrorNotice from '../ui/ErrorNotice.jsx'
import { formatCount, formatCurrency, formatDate } from '../../lib/format.js'

export default function CreateInvoiceModal({
  open,
  onClose,
  onCreate,
  groups = [],
  periodLabel = '',
  initialCompanyId = '',
  loading = false,
  error = null,
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Nueva factura"
      description={
        periodLabel
          ? `Selecciona la empresa y las rutas pendientes de ${periodLabel} que quieres facturar.`
          : 'Selecciona la empresa y las rutas que quieres incluir en la factura.'
      }
      icon="invoice"
    >
      {open ? (
        <CreateInvoiceForm
          groups={groups}
          initialCompanyId={initialCompanyId}
          onClose={onClose}
          onCreate={onCreate}
          loading={loading}
          error={error}
        />
      ) : null}
    </Modal>
  )
}

function CreateInvoiceForm({
  groups,
  initialCompanyId,
  onClose,
  onCreate,
  loading,
  error,
}) {
  const initialGroup =
    groups.find((group) => group.companyId === initialCompanyId) ??
    groups[0] ??
    null

  const [companyId, setCompanyId] = useState(initialGroup?.companyId ?? '')
  const [selectedKeys, setSelectedKeys] = useState(
    () => new Set((initialGroup?.lines ?? []).map((line) => line.key)),
  )

  const selectedGroup = useMemo(
    () => groups.find((group) => group.companyId === companyId) ?? null,
    [groups, companyId],
  )

  const lines = useMemo(() => selectedGroup?.lines ?? [], [selectedGroup])

  const selectedLines = useMemo(
    () => lines.filter((line) => selectedKeys.has(line.key)),
    [lines, selectedKeys],
  )

  const selectedTotal = useMemo(
    () => selectedLines.reduce((sum, line) => sum + (Number(line.amount) || 0), 0),
    [selectedLines],
  )

  const allSelected = lines.length > 0 && selectedLines.length === lines.length
  const someSelected = selectedLines.length > 0 && !allSelected

  const handleCompanyChange = (nextCompanyId) => {
    setCompanyId(nextCompanyId)
    const nextGroup = groups.find((group) => group.companyId === nextCompanyId)
    setSelectedKeys(new Set((nextGroup?.lines ?? []).map((line) => line.key)))
  }

  const toggleLine = (key) => {
    setSelectedKeys((current) => {
      const next = new Set(current)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }

  const toggleAll = () => {
    setSelectedKeys((current) => {
      if (lines.length > 0 && lines.every((line) => current.has(line.key))) {
        return new Set()
      }
      return new Set(lines.map((line) => line.key))
    })
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    if (!selectedGroup || selectedLines.length === 0 || loading) return
    onCreate({ group: selectedGroup, lines: selectedLines })
  }

  return (
    <form id="create-invoice-form" onSubmit={handleSubmit} noValidate>
      {error ? (
        <ErrorNotice
          error={error}
          title="No se pudo generar la factura"
          onDismiss={undefined}
        />
      ) : null}

      <div className="field" style={{ marginBottom: 16 }}>
        <label className="field__label" htmlFor="create-invoice-company">
          Empresa <span>*</span>
        </label>
        <select
          id="create-invoice-company"
          className="select"
          value={companyId}
          onChange={(event) => handleCompanyChange(event.target.value)}
          disabled={loading || groups.length === 0}
        >
          {groups.length === 0 ? (
            <option value="">No hay empresas con rutas pendientes</option>
          ) : null}
          {groups.map((group) => (
            <option key={group.companyId || group.id} value={group.companyId}>
              {group.companyName}
            </option>
          ))}
        </select>
      </div>

      {selectedGroup ? (
        <>
          <div className="invoice-pick__summary">
            <div>
              <span className="invoice-pick__summary-label">Seleccionado</span>
              <span className="invoice-pick__summary-value">
                {formatCount(selectedLines.length)} de {formatCount(lines.length)}{' '}
                {lines.length === 1 ? 'ruta' : 'rutas'}
              </span>
            </div>
            <div className="invoice-pick__summary-total">
              <span className="invoice-pick__summary-label">Total</span>
              <span className="invoice-pick__summary-amount">
                {formatCurrency(selectedTotal)}
              </span>
            </div>
          </div>

          <div className="field">
            <div className="invoice-pick__head">
              <span className="field__label" style={{ margin: 0 }}>
                Detalle a facturar
              </span>
              <button
                type="button"
                className="invoice-pick__toggle-all"
                onClick={toggleAll}
                disabled={loading || lines.length === 0}
              >
                {allSelected ? 'Quitar selección' : 'Seleccionar todo'}
              </button>
            </div>

            {lines.length > 0 ? (
              <ul className="invoice-pick__list">
                {lines.map((line) => {
                  const checked = selectedKeys.has(line.key)
                  return (
                    <li key={line.key} className="invoice-pick__item">
                      <label className="invoice-pick__row">
                        <input
                          type="checkbox"
                          className="invoice-pick__check"
                          checked={checked}
                          onChange={() => toggleLine(line.key)}
                          disabled={loading}
                          aria-label={`Seleccionar ruta ${line.city || ''} ${formatDate(line.date) || ''}`.trim()}
                        />
                        <span className="invoice-pick__date">
                          {formatDate(line.date) || 'Sin fecha'}
                        </span>
                        <span className="invoice-pick__detail">
                          <span className="invoice-pick__city">
                            {line.city || 'Sin ciudad'}
                          </span>
                          <span className="invoice-pick__meta">
                            {line.routeType || line.routingType || 'Ruta'}
                            {' · '}
                            {formatCount(line.packagesReceived)} pzs
                          </span>
                        </span>
                        <span className="invoice-pick__amount">
                          {formatCurrency(line.amount)}
                        </span>
                      </label>
                    </li>
                  )
                })}
              </ul>
            ) : (
              <p className="invoice-pick__empty">
                Esta empresa no tiene rutas pendientes por facturar.
              </p>
            )}

            {someSelected ? (
              <p className="invoice-pick__hint">
                Solo las rutas seleccionadas se incluirán en la factura.
              </p>
            ) : null}
          </div>
        </>
      ) : (
        <p className="invoice-pick__empty">
          No hay rutas pendientes por facturar en este período.
        </p>
      )}

      <div className="modal__footer" style={{ margin: '4px -22px -22px' }}>
        <button
          type="button"
          className="button button--ghost"
          onClick={onClose}
          disabled={loading}
        >
          Cancelar
        </button>
        <button
          type="submit"
          className="button button--primary"
          disabled={loading || !selectedGroup || selectedLines.length === 0}
        >
          <Icon name={loading ? 'refresh' : 'invoice'} size={16} />
          {loading ? 'Generando…' : 'Crear factura'}
        </button>
      </div>
    </form>
  )
}
