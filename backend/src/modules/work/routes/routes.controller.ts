/*
Recibe la petición HTTP, extrae los datos y devuelve la respuesta.
*/

import { type Request, type Response } from 'express';
import routesService from "./routes.service.js";
import { NotFoundError, UnauthorizedError, ValidationError } from '../../../utils/Errors.js';



const createRoute = async (req: Request, res: Response): Promise<Response> => {
  try {
    const route = req.body
    const response = await routesService.createRoute(route, req.user?.id ?? '')
    return res.status(201).json(response)
  } catch(e: unknown) {
    console.error(e)

    if (e instanceof Error && e.message === 'Los datos de la ruta son inválidos')
      return res.status(400).json({ error: e.message })
    return res.status(500).json({error: 'Error interno del servidor'})
  }
}

const getRoutes = async (req: Request, res: Response): Promise<Response> => {
  try {
    if (!req.query)
      throw new Error('Debe proporcionar un mes o un rango de fechas para filtrar las rutas')
    const filters = req.query
		const routes = await routesService.getRoutes(filters, req.user?.id ?? '')
		return res.status(200).json(routes);
  } catch(e: unknown) {
    console.log(e);
    if (e instanceof Error && e.message === 'Debe proporcionar un mes o un rango de fechas para filtrar las rutas')
      return res.status(400).json({ error: e.message })

    if (e instanceof ValidationError) 
      return res.status(400).json({ error: e.message })

    return res.status(500).json({error: 'Error interno del servidor'})
  }
}

const modifyRoute = async (req: Request, res: Response): Promise<Response> => {
  try {
    const route = { ...req.params, ...req.body }
    const response = await routesService.modifyRoute(route, req.user?.id ?? '')
    return res.status(200).json(response)
  } catch(e: unknown) {
    console.error(e)

    if (e instanceof NotFoundError)
      return res.status(404).json({ message: e.message })
    if (e instanceof UnauthorizedError)
      return res.status(403).json({ message: e.message })
    
    return res.status(500).json({error: 'Error interno del servidor'})
  }
}

const deleteRoute = async (req: Request, res: Response): Promise<Response> => {
  try {
    const routeCompanyId = req.params.id as string
    const response = await routesService.deleteRoute(routeCompanyId, req.user?.id ?? null)
    return res.status(200).json(response)
  } catch(e: unknown) {
    console.error(e)

    if (e instanceof NotFoundError )
      return res.status(404).json({ message: e.message })

    if (e instanceof UnauthorizedError)
      return res.status(403).json({ message: e.message })
    return res.status(500).json({error: 'Error interno del servidor'})
  }
}

const deleteRouteCompany = async (req: Request, res: Response): Promise<Response> => {
  try {
    const companyRouteId = req.params.id as string
    await routesService.deleteRouteCompany(companyRouteId, req.user?.id ?? '')
    return res.status(204).json()
  } catch(e: unknown) {
    console.error(e)

    if (e instanceof NotFoundError)
      return res.status(404).json({message: 'Registro no encontrado' })
    
    if (e instanceof UnauthorizedError)
      return res.status(403).json({ message: e.message })

    return res.status(500).json({error: 'Error interno del servidor'})
  }
}

export default {
    getRoutes,
    createRoute,
    modifyRoute,
    deleteRoute,
    deleteRouteCompany
}