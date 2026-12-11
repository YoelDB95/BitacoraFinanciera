import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import InvoiceDetailModal from './InvoiceDetailModal.jsx'

const INVOICE = {
  id: 'inv-1',
  number: 'FAC-2026-001',
  companyName: 'Acme',
  companyId: 'company-a',
  period: '2026-11',
  invoiceDate: '2026-11-30',
  status: 'DRAFT',
  subtotal: 800,
  total: 800,
  notes: '',
  sentAt: null,
  paidAt: null,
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
    {
      key: 'rc-2',
      date: '2026-11-05',
      city: 'Saltillo',
      routeType: 'Ruta B',
      packagesReceived: 4,
      packagesUndelivered: 0,
      amount: 300,
    },
  ],
}

function renderModal(overrides = {}) {
  return render(
    <InvoiceDetailModal
      open
      invoice={INVOICE}
      onClose={vi.fn()}
      onMarkSent={vi.fn()}
      onMarkPaid={vi.fn()}
      onSave={vi.fn()}
      {...overrides}
    />,
  )
}

describe('InvoiceDetailModal', () => {
  it('muestra el número, la empresa, el período, el detalle y el total', () => {
    renderModal()

    expect(screen.getAllByText('FAC-2026-001').length).toBeGreaterThan(0)
    expect(screen.getByText('Acme')).toBeInTheDocument()
    expect(screen.getByText(/noviembre/i)).toBeInTheDocument()
    expect(screen.getByText('Monterrey')).toBeInTheDocument()
    expect(screen.getByText('Saltillo')).toBeInTheDocument()
    expect(screen.getByText('$800.00')).toBeInTheDocument()
    expect(screen.getByText('Borrador')).toBeInTheDocument()
  })

  it('marca la factura como enviada y pagada', () => {
    const onMarkSent = vi.fn()
    const onMarkPaid = vi.fn()
    renderModal({ onMarkSent, onMarkPaid })

    fireEvent.click(screen.getByRole('button', { name: 'Marcar enviada' }))
    expect(onMarkSent).toHaveBeenCalledWith(INVOICE)

    fireEvent.click(screen.getByRole('button', { name: 'Marcar pagada' }))
    expect(onMarkPaid).toHaveBeenCalledWith(INVOICE)
  })

  it('deshabilita las acciones de estado ya completadas', () => {
    renderModal({ invoice: { ...INVOICE, status: 'PAID' } })

    expect(screen.getByRole('button', { name: 'Enviada' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Pagada' })).toBeDisabled()
  })

  it('permite editar los datos de la factura y guardarlos', () => {
    const onSave = vi.fn()
    renderModal({ onSave })

    fireEvent.click(screen.getByRole('button', { name: 'Editar' }))
    fireEvent.change(screen.getByLabelText(/Número de factura/i), {
      target: { value: 'FAC-2026-009' },
    })
    fireEvent.change(screen.getByLabelText(/Mes de facturación/i), {
      target: { value: '2026-12' },
    })
    fireEvent.change(screen.getByLabelText(/Fecha de emisión/i), {
      target: { value: '2026-12-05' },
    })
    fireEvent.change(screen.getByLabelText(/^Notas$/i), {
      target: { value: 'Pago a 30 días' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }))

    expect(onSave).toHaveBeenCalledWith('inv-1', {
      number: 'FAC-2026-009',
      period: '2026-12',
      invoiceDate: '2026-12-05',
      notes: 'Pago a 30 días',
    })
  })

  it('no guarda la edición si faltan datos obligatorios', () => {
    const onSave = vi.fn()
    renderModal({ onSave })

    fireEvent.click(screen.getByRole('button', { name: 'Editar' }))
    fireEvent.change(screen.getByLabelText(/Número de factura/i), {
      target: { value: ' ' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }))

    expect(onSave).not.toHaveBeenCalled()
    expect(screen.getByRole('alert')).toBeInTheDocument()
    expect(
      screen.getAllByText('Ingresa el número de la factura.').length,
    ).toBeGreaterThan(0)
  })
})
