/*
Recibe la petición HTTP, extrae los datos y devuelve la respuesta.
*/

import { type Request, type Response } from 'express';
import routesService from "./routes.service.js";
import { NotFoundError } from '../../../utils/Errors.js';



const createRoute = async (req: Request, res: Response): Promise<Response> => {
  try {
    const route = req.body
    const response = await routesService.createRoute(route, req.user?.id ?? null)
    return res.status(201).json(response)
  } catch(e) {
    console.error(e)
    return res.status(500).json({error: e})
  }
}

const getRoutes = async (req: Request, res: Response): Promise<Response> => {
  try {
    const filters = req.query
		const routes = await routesService.getRoutes(filters)
		return res.status(200).json(routes);
  } catch(e) {
		console.log(e);
		return res.status(500).json({error: e})
	}
}

const modifyRoute = async (req: Request, res: Response): Promise<Response> => {
  try {
    const route = { ...req.params, ...req.body }
    const response = await routesService.modifyRoute(route)
    return res.status(200).json(response)
  } catch(e) {
    console.error(e)
    return res.status(500).json({error: e})
  }
}

const deleteRoute = async (req: Request, res: Response): Promise<Response> => {
  try {
    const routeCompanyId = req.params.id as string
    const response = await routesService.deleteRoute(routeCompanyId)
    return res.status(200).json(response)
  } catch(e) {
    console.error(e)
    return res.status(500).json({error: e})
  }
}

const deleteRouteCompany = async (req: Request, res: Response): Promise<Response> => {
  try {
    const companyRouteId = req.params.id as string
    await routesService.deleteRouteCompany(companyRouteId)
    return res.status(204).json()
  } catch(e: unknown) {
    if (e instanceof NotFoundError)
      return res.status(404).json({message: 'error.message' })

    console.error(e)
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