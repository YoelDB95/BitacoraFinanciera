import Icon from '../ui/Icon.jsx'
import { formatCurrency, formatDate, formatMonth } from '../../lib/format.js'
import { invoiceStatusMeta } from '../../lib/billing.js'

export default function InvoiceList({ invoices = [], onOpen }) {
  return (
    <ul className="card invoice-list">
      {invoices.map((invoice) => {
        const meta = invoiceStatusMeta(invoice.status)

        return (
          <li className="invoice-item" key={invoice.id}>
            <div className="invoice-item__main">
              <span className="invoice-item__icon">
                <Icon name="invoice" size={17} />
              </span>
              <div className="invoice-item__text">
                <span className="invoice-item__number">
                  {invoice.number || 'Sin folio'}
                </span>
                <span className="invoice-item__company">
                  {invoice.companyName || 'Empresa'}
                </span>
              </div>
            </div>

            <div className="invoice-item__facts">
              <div className="invoice-item__fact">
                <span className="invoice-item__label">Período</span>
                <span>{formatMonth(invoice.period) || '—'}</span>
              </div>
              <div className="invoice-item__fact">
                <span className="invoice-item__label">Emitida</span>
                <span>{formatDate(invoice.invoiceDate) || '—'}</span>
              </div>
              <div className="invoice-item__fact invoice-item__fact--amount">
                <span className="invoice-item__label">Total</span>
                <span>{formatCurrency(invoice.total)}</span>
              </div>
            </div>

            <div className="invoice-item__status">
              <span className={`badge badge--${meta.tone}`}>
                <Icon name={meta.icon} size={12} />
                {meta.label}
              </span>

              <button
                type="button"
                className="invoice-item__open"
                onClick={() => onOpen?.(invoice)}
              >
                <Icon name="chevronRight" size={14} />
                Ver detalle
              </button>
            </div>
          </li>
        )
      })}
    </ul>
  )
}
