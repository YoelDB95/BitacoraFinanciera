import Icon from '../ui/Icon.jsx'
import { formatCount, formatCurrency } from '../../lib/format.js'

export default function BillingCompanyCard({ group, onGenerate }) {
  return (
    <article className="billing-card">
      <header className="billing-card__head">
        <span className="billing-card__icon">
          <Icon name="building" size={18} />
        </span>
        <div className="billing-card__heading">
          <h3 className="billing-card__name">{group.companyName}</h3>
          <p className="billing-card__meta">
            {group.routingType ? (
              <span className="badge">{group.routingType}</span>
            ) : null}
            <span>
              {formatCount(group.lineCount)}{' '}
              {group.lineCount === 1 ? 'ruta' : 'rutas'}
            </span>
            <span className="txn__meta-sep">·</span>
            <span>{formatCount(group.packagesReceived)} paquetes</span>
            {group.packagesUndelivered > 0 ? (
              <span className="billing-card__pending">
                {formatCount(group.packagesUndelivered)} no entregados
              </span>
            ) : null}
          </p>
        </div>
      </header>


      <footer className="billing-card__foot">
        <div>
          <span className="billing-card__total-label">Total a facturar</span>
          <span className="billing-card__total">
            {formatCurrency(group.total)}
          </span>
        </div>
        <button
          type="button"
          className="button button--primary"
          onClick={() => onGenerate(group)}
        >
          <Icon name="invoice" size={16} />
          Generar factura
        </button>
      </footer>
    </article>
  )
}
