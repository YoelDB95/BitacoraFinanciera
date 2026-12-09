import { beforeEach, describe, expect, it, vi } from 'vitest'

const { routesServiceMock } = vi.hoisted(() => ({
  routesServiceMock: {
    getRoutes: vi.fn(),
    createRoute: vi.fn(),
    modifyRoute: vi.fn(),
    deleteRoute: vi.fn(),
    deleteRouteCompany: vi.fn(),
  },
}))

vi.mock('./routes.service.js', () => ({ default: routesServiceMock }))

import routesController from './routes.controller.js'
import { NotFoundError } from '../../../utils/Errors.js'

const createRes = () => {
  const res: any = {}
  res.status = vi.fn().mockReturnValue(res)
  res.json = vi.fn().mockReturnValue(res)
  return res
}

const createReq = (overrides: any = {}) => ({
  body: {},
  params: {},
  query: {},
  ...overrides,
})

const expectErrorResponse = (res: any, status: number, body: object) => {
  expect({
    status: res.status.mock.lastCall?.[0],
    body: res.json.mock.lastCall?.[0],
  }).toEqual({ status, body })
}

describe('routes.controller error responses', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.spyOn(console, 'log').mockImplementation(() => {})
  })

  it('createRoute devuelve 400 con el mensaje de validación', async () => {
    routesServiceMock.createRoute.mockRejectedValue(
      new Error('Los datos de la ruta son inválidos'),
    )
    const res = createRes()

    await routesController.createRoute(createReq(), res)

    expectErrorResponse(res, 400, {
      error: 'Los datos de la ruta son inválidos',
    })
  })

  it('getRoutes devuelve 400 cuando faltan filtros y explica qué filtro se requiere', async () => {
    routesServiceMock.getRoutes.mockRejectedValue(
      new Error('Debe proporcionar un mes o un rango de fechas para filtrar las rutas'),
    )
    const res = createRes()

    await routesController.getRoutes(createReq(), res)

    expectErrorResponse(res, 400, {
      error: 'Debe proporcionar un mes o un rango de fechas para filtrar las rutas',
    })
  })

  it('modifyRoute devuelve 404 y el mensaje cuando la ruta no existe', async () => {
    routesServiceMock.modifyRoute.mockRejectedValue(
      new NotFoundError('Ruta no encontrada'),
    )
    const res = createRes()

    await routesController.modifyRoute(
      createReq({ params: { routeId: 'missing', routeCompanyId: 'company-route-1' } }),
      res,
    )

    expectErrorResponse(res, 404, { message: 'Ruta no encontrada' })
  })

  it('deleteRoute devuelve 404 y el mensaje cuando la ruta no existe', async () => {
    routesServiceMock.deleteRoute.mockRejectedValue(
      new NotFoundError('Ruta no encontrada'),
    )
    const res = createRes()

    await routesController.deleteRoute(
      createReq({ params: { id: 'missing' } }),
      res,
    )

    expectErrorResponse(res, 404, { message: 'Ruta no encontrada' })
  })

  it('deleteRouteCompany devuelve el mensaje real del error 404', async () => {
    routesServiceMock.deleteRouteCompany.mockRejectedValue(
      new NotFoundError('Registro no encontrado'),
    )
    const res = createRes()

    await routesController.deleteRouteCompany(
      createReq({ params: { id: 'missing' } }),
      res,
    )

    expectErrorResponse(res, 404, { message: 'Registro no encontrado' })
  })

  it('createRoute no expone detalles internos y devuelve 500', async () => {
    routesServiceMock.createRoute.mockRejectedValue(
      new Error('Database password or connection detail'),
    )
    const res = createRes()

    await routesController.createRoute(createReq(), res)

    expectErrorResponse(res, 500, {
      error: 'Error interno del servidor',
    })
  })

  it('deleteRouteCompany devuelve un error interno genérico con status 500', async () => {
    routesServiceMock.deleteRouteCompany.mockRejectedValue(
      new Error('Database unavailable'),
    )
    const res = createRes()

    await routesController.deleteRouteCompany(
      createReq({ params: { id: 'company-route-1' } }),
      res,
    )

    expectErrorResponse(res, 500, {
      error: 'Error interno del servidor',
    })
  })
})
