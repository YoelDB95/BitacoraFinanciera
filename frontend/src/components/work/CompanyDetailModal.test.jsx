import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import CompanyDetailModal from './CompanyDetailModal.jsx'
import { getRates } from '../../lib/api.js'
import { toInputDate } from '../../lib/format.js'

vi.mock('../../lib/api.js', () => ({
  getRates: vi.fn(),
}))

describe('CompanyDetailModal rate updates', () => {
  const company = {
    id: 'company-1',
    cuit: '20-12345678-9',
    legalName: 'Paquetería Sur',
    routingType: 'PACKAGE',
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  async function openRateEditor(onSaveRates, selectedCompany = company) {
    render(
      <CompanyDetailModal
        open
        company={selectedCompany}
        onClose={vi.fn()}
        onSaveInfo={vi.fn()}
        onSaveRates={onSaveRates}
      />,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Editar tarifas' }))
    const updateButton = await screen.findByRole('button', {
      name: 'Actualizar tarifas',
    })
    await waitFor(() => expect(updateButton).toBeEnabled())
    return updateButton
  }

  it('sends PACKAGE rates using the CompanyRate fields and today as validFrom', async () => {
    getRates.mockResolvedValue({
      routingType: 'PACKAGE',
      rates: [
        {
          id: 'rate-1',
          companyId: company.id,
          name: 'Paquete chico',
          unit: 'paquete',
          amount: 1000,
          validFrom: '2026-01-01',
        },
      ],
    })
    const onSaveRates = vi.fn().mockResolvedValue(undefined)

    const updateButton = await openRateEditor(onSaveRates)
    fireEvent.change(
      screen.getByRole('spinbutton', {
        name: 'Nueva tarifa para Paquete chico',
      }),
      { target: { value: '1200' } },
    )
    fireEvent.click(updateButton)

    await waitFor(() => {
      expect(onSaveRates).toHaveBeenCalledWith('PACKAGE', [
        {
          amount: 1200,
          companyId: company.id,
          name: 'Paquete chico',
          unit: 'paquete',
          validFrom: toInputDate(),
        },
      ])
    })
  })

  it('sends ROUTE rates using the RouteRate fields and today as validFrom', async () => {
    getRates.mockResolvedValue({
      routingType: 'ROUTE',
      rates: [
        {
          id: 'route-rate-1',
          routeTypeId: 'route-type-1',
          name: 'Ruta A',
          amount: 1000,
          validFrom: '2026-01-01',
        },
      ],
    })
    const onSaveRates = vi.fn().mockResolvedValue(undefined)
    const routeCompany = { ...company, routingType: 'ROUTE' }

    const updateButton = await openRateEditor(onSaveRates, routeCompany)
    fireEvent.change(
      screen.getByRole('spinbutton', { name: 'Nueva tarifa para Ruta A' }),
      { target: { value: '1200' } },
    )
    fireEvent.click(updateButton)

    await waitFor(() => {
      expect(onSaveRates).toHaveBeenCalledWith('ROUTE', [
        {
          routeTypeId: 'route-type-1',
          amount: 1200,
          validFrom: toInputDate(),
        },
      ])
    })
  })

  it('keeps the derived PNU rate separate from Route A after saving and reloading', async () => {
    getRates
      .mockResolvedValueOnce({
        routingType: 'ROUTE',
        rates: [
          {
            id: 'shared-rate-id',
            routeTypeId: 'route-type-pnu',
            name: 'PNU',
            amount: 500,
            isSpecial: true,
          },
          {
            id: 'shared-rate-id',
            routeTypeId: 'route-type-a',
            name: 'Ruta A',
            amount: 1000,
          },
        ],
      })
      .mockResolvedValueOnce({
        routingType: 'ROUTE',
        rates: [
          {
            id: 'updated-shared-rate-id',
            routeTypeId: 'route-type-pnu',
            name: 'PNU',
            amount: 600,
            isSpecial: true,
          },
          {
            id: 'updated-shared-rate-id',
            routeTypeId: 'route-type-a',
            name: 'Ruta A',
            amount: 1200,
          },
        ],
      })
    const onSaveRates = vi.fn().mockResolvedValue(undefined)
    const routeCompany = { ...company, routingType: 'ROUTE' }

    const updateButton = await openRateEditor(onSaveRates, routeCompany)
    const pnuInput = screen.getByRole('spinbutton', {
      name: 'Nueva tarifa para PNU',
    })
    expect(pnuInput).toHaveValue(500)

    fireEvent.change(
      screen.getByRole('spinbutton', { name: 'Nueva tarifa para Ruta A' }),
      { target: { value: '1200' } },
    )
    fireEvent.click(updateButton)

    await waitFor(() => expect(pnuInput).toHaveValue(600))
    expect(
      screen.getByRole('spinbutton', { name: 'Nueva tarifa para Ruta A' }),
    ).toHaveValue(1200)
  })
})
