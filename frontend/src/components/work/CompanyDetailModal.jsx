import { useCallback, useEffect, useState } from 'react'
import Modal from '../ui/Modal.jsx'
import Icon from '../ui/Icon.jsx'
import ErrorNotice from '../ui/ErrorNotice.jsx'
import { formatCurrency } from '../../lib/format.js'
import { getRates } from '../../lib/api.js'

function buildForm(company) {
  const contacts = company?.billingContacts ?? []
  const primary = contacts.find((contact) => contact.isPrimary) ?? contacts[0]

  return {
    legalName: company?.legalName ?? '',
    businessName: company?.businessName ?? '',
    billingAddress: company?.billingAddress ?? '',
    billingNotes: company?.billingNotes ?? '',
    billingContactName: primary?.name ?? '',
    billingContactEmail: primary?.email ?? '',
    routingType: company?.routingType ?? ''
  }
}

function rateKey(rate) {
  return rate.id || rate.routeTypeId || rate.routeRateId || rate.name
}

function rateInputsFrom(list) {
  return Object.fromEntries(
    (Array.isArray(list) ? list : []).map((rate) => [
      rateKey(rate),
      rate.amount ? String(rate.amount) : '',
    ]),
  )
}

function readRates(result, fallbackKind) {
  const routingType = result?.routingType ?? fallbackKind
  const list = Array.isArray(result?.rates)
    ? result.rates
    : Array.isArray(result)
      ? result
      : []
  return { routingType, list }
}

// El endpoint de PACKAGE devuelve las tarifas de todas las empresas del usuario,
// así que acá se muestran solo las de la empresa abierta.
function scopeRates(list, routingType, companyId) {
  if (routingType !== 'PACKAGE') return list
  return list.filter((rate) => rate.companyId === companyId)
}

function rateName(rate) {
  if (rate.name) return rate.name
  if (rate.code) return `Ruta ${rate.code}`
  return 'Tarifa'
}

function rateBadge(rate) {
  if (rate.code) return rate.code
  const match = /ruta\s+([a-e])/i.exec(rate.name ?? '')
  if (match) return match[1].toUpperCase()
  const initial = (rate.name ?? '').trim().charAt(0).toUpperCase()
  return initial || '—'
}

export default function CompanyDetailModal({
  open,
  onClose,
  company,
  onSaveInfo,
  onSaveRate,
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={company?.legalName ?? 'Empresa'}
      description="Información, edición y tarifas de la empresa."
      icon="building"
    >
      {open && company && (
        <CompanyDetailForm
          key={company.id}
          company={company}
          onClose={onClose}
          onSaveInfo={onSaveInfo}
          onSaveRate={onSaveRate}
        />
      )}
    </Modal>
  )
}

function CompanyDetailForm({ company, onClose, onSaveInfo, onSaveRate }) {
  const [form, setForm] = useState(() => buildForm(company))
  const [rates, setRates] = useState([])
  const [rateKind, setRateKind] = useState(company.routingType || 'ROUTE')
  const [rateInputs, setRateInputs] = useState({})
  const [ratesStatus, setRatesStatus] = useState('loading')
  const [ratesError, setRatesError] = useState(null)
  const [savingRateId, setSavingRateId] = useState('')
  const [savingInfo, setSavingInfo] = useState(false)
  const [infoError, setInfoError] = useState(null)
  const [rateError, setRateError] = useState(null)

  useEffect(() => {
    let active = true
    getRates(company.routingType || 'ROUTE')
      .then((result) => {
        if (!active) return
        const { routingType, list } = readRates(
          result,
          company.routingType || 'ROUTE',
        )
        const scoped = scopeRates(list, routingType, company.id)
        setRateKind(routingType)
        setRates(scoped)
        setRateInputs(rateInputsFrom(scoped))
        setRatesError(null)
        setRatesStatus('ready')
      })
      .catch((err) => {
        if (!active) return
        setRatesError(err)
        setRatesStatus('error')
      })
    return () => {
      active = false
    }
  }, [company.id, company.routingType])

  const loadRates = useCallback(async (showLoading = false) => {
    if (showLoading) {
      setRatesStatus('loading')
      setRatesError(null)
    }
    try {
      const result = await getRates(company.routingType || 'ROUTE')
      const { routingType, list } = readRates(
        result,
        company.routingType || 'ROUTE',
      )
      const scoped = scopeRates(list, routingType, company.id)
      setRateKind(routingType)
      setRates(scoped)
      setRateInputs(rateInputsFrom(scoped))
      setRatesError(null)
      setRatesStatus('ready')
    } catch (err) {
      setRatesError(err)
      setRatesStatus('error')
    }
  }, [company.id, company.routingType])

  const update = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }))
    setInfoError(null)
    setRateError(null)
  }

  const handleSubmitInfo = async (event) => {
    event.preventDefault()
    setSavingInfo(true)
    setInfoError(null)
    try {
      await onSaveInfo(company.id, form)
    } catch (err) {
      setInfoError(err)
    } finally {
      setSavingInfo(false)
    }
  }

  const handleSubmitRate = async (rate) => {
    if (rate.isSpecial) return
    const key = rateKey(rate)
    const amount = Number.parseFloat(rateInputs[key])
    if (!Number.isFinite(amount) || amount < 0) {
      setRateError({
        message: `Ingresa una tarifa válida para ${rateName(rate)}.`,
        title: 'Revisá la tarifa ingresada',
      })
      return
    }
    setSavingRateId(key)
    setRateError(null)
    try {
      const routingType = company.routingType || 'ROUTE'
      const payload = rate.routeTypeId
        ? { route_type_id: rate.routeTypeId, amount, routingType }
        : { id: rate.id, amount, routingType }
      await onSaveRate(routingType, payload)
      await loadRates()
    } catch (err) {
      setRateError(err)
    } finally {
      setSavingRateId('')
    }
  }

  const isPackage = rateKind === 'PACKAGE'

  return (
    <>
      <section
        className="company-detail__rates"
        aria-label={isPackage ? 'Tarifas por paquete' : 'Tarifas por ruta'}
      >
        <span className="company-detail__label">
          CUIT <strong>{company.cuit || '—'}</strong>
        </span>
        <h3 className="company-detail__rates-title">
          {isPackage ? 'Tarifas por paquete' : 'Tarifas por ruta'}
        </h3>

        {ratesStatus === 'loading' ? (
          <p className="company-detail__rates-empty">Cargando tarifas…</p>
        ) : ratesStatus === 'error' ? (
          <ErrorNotice
            error={ratesError}
            title="No se pudieron cargar las tarifas"
            compact
            onRetry={() => loadRates(true)}
          />
        ) : rates.length === 0 ? (
          <p className="company-detail__rates-empty">
            No hay tarifas registradas todavía.
          </p>
        ) : (
          <ul className="rate-list">
            {rates.map((rate) => {
              const key = rateKey(rate)
              const isSpecial = Boolean(rate.isSpecial)
              return (
              <li className="rate-list__row" key={key}>
                <span className="rate-list__badge">{rateBadge(rate)}</span>
                <span className="rate-list__name">
                  {rateName(rate)}
                  {rate.unit && (
                    <span className="rate-list__unit">{rate.unit}</span>
                  )}
                  {isSpecial && (
                    <span className="rate-list__unit">especial</span>
                  )}
                </span>
                <span className="rate-list__current">
                  {formatCurrency(rate.amount)}
                </span>
                <div className="rate-list__controls">
                  <input
                    className="input"
                    type="number"
                    min="0"
                    step="0.01"
                    inputMode="decimal"
                    value={rateInputs[key] ?? ''}
                    onChange={(event) => {
                      setRateInputs((current) => ({
                        ...current,
                        [key]: event.target.value,
                      }))
                      setRateError(null)
                    }}
                    placeholder="0.00"
                    aria-label={`Nueva tarifa para ${rateName(rate)}`}
                    disabled={isSpecial}
                    title={
                      isSpecial
                        ? 'Se calcula automáticamente desde la Ruta A'
                        : undefined
                    }
                  />
                  <button
                    type="button"
                    className="button button--primary"
                    onClick={() => handleSubmitRate(rate)}
                    disabled={isSpecial || savingRateId === key}
                    title={
                      isSpecial
                        ? 'Se calcula automáticamente desde la Ruta A'
                        : undefined
                    }
                  >
                    <Icon name="check" size={14} />
                    {savingRateId === key ? 'Guardando…' : 'Actualizar'}
                  </button>
                </div>
              </li>
              )
            })}
          </ul>
        )}
      </section>

      <form id="company-info-form" onSubmit={handleSubmitInfo} noValidate>
        <div className="modal__grid" style={{ marginBottom: 16 }}>
          <div className="field">
            <label className="field__label" htmlFor="company-legal-name">
              Razón social <span>*</span>
            </label>
            <input
              id="company-legal-name"
              className="input"
              value={form.legalName}
              onChange={(event) => update('legalName', event.target.value)}
              placeholder="Ej. Paquetería Andina S.A."
            />
          </div>

          <div className="field">
            <label className="field__label" htmlFor="company-business-name">
              Razón comercial
            </label>
            <input
              id="company-business-name"
              className="input"
              value={form.businessName}
              onChange={(event) => update('businessName', event.target.value)}
              placeholder="Ej. Paquetería Andina"
            />
          </div>
        </div>

        <div className="modal__grid" style={{ marginBottom: 16 }}>
          <div className="field">
            <label className="field__label" htmlFor="company-contact-name">
              Contacto de facturación
            </label>
            <input
              id="company-contact-name"
              className="input"
              value={form.billingContactName}
              onChange={(event) =>
                update('billingContactName', event.target.value)
              }
              placeholder="Ej. Laura Mendoza"
            />
          </div>

          <div className="field">
            <label className="field__label" htmlFor="company-contact-email">
              Correo de facturación
            </label>
            <input
              id="company-contact-email"
              className="input"
              type="email"
              value={form.billingContactEmail}
              onChange={(event) =>
                update('billingContactEmail', event.target.value)
              }
              placeholder="facturacion@empresa.com"
            />
          </div>
        </div>

        <div className="field" style={{ marginBottom: 16 }}>
          <label className="field__label" htmlFor="company-billing-address">
            Dirección de facturación
          </label>
          <input
            id="company-billing-address"
            className="input"
            value={form.billingAddress}
            onChange={(event) => update('billingAddress', event.target.value)}
            placeholder="Calle, número, ciudad, código postal"
          />
        </div>

        <div className="field">
          <label className="field__label" htmlFor="company-billing-notes">
            Notas
          </label>
          <textarea
            id="company-billing-notes"
            className="textarea"
            rows={3}
            value={form.billingNotes}
            onChange={(event) => update('billingNotes', event.target.value)}
            placeholder="Notas sobre la empresa o su facturación"
          />
        </div>
      </form>

      {infoError && (
        <ErrorNotice
          error={infoError}
          title="No se pudo guardar la empresa"
          onDismiss={() => setInfoError(null)}
        />
      )}

      {rateError && (
        <ErrorNotice
          error={rateError}
          title={rateError?.title ?? 'No se pudo actualizar la tarifa'}
          onDismiss={() => setRateError(null)}
        />
      )}

      <div className="modal__footer" style={{ margin: '4px -22px -22px' }}>
        <button type="button" className="button button--ghost" onClick={onClose}>
          Cerrar
        </button>
        <button
          type="submit"
          form="company-info-form"
          className="button button--primary"
          disabled={savingInfo}
        >
          <Icon name="check" size={16} />
          {savingInfo ? 'Guardando…' : 'Guardar cambios'}
        </button>
      </div>
    </>
  )
}