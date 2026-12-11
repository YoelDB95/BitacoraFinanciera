/*
Recibe la petición HTTP, extrae los datos y devuelve la respuesta.
*/

import companiesService from './companies.service.js';
import { type Request, type Response } from 'express';
import {toIso, activeRateAmount} from '../../../utils/utils.js'
import type { CreateCompanyInput} from './companies.types.js';
import { RoutingType } from '../routes/routes.types.js';
import { EmptyArrayError, RouteTypeError, UnauthorizedError, ValidationError } from '../../../utils/Errors.js';


const getCompanies = async (req: Request, res: Response): Promise<Response> => {
  try {
    const companies = await companiesService.getCompanies(req.user?.id ?? '');

    const result = companies.map((company) => ({
      id: company.id.toString(),
      cuit: company.cuit,
      legalName: company.legalName,
      businessName: company.businessName,
      billingAddress: company.billingAddress,
      billingNotes: company.billingNotes,
      active: company.active,
      tarifa: activeRateAmount(company.companyRates),
      createdAt: toIso(company.createdAt),
      updatedAt: toIso(company.updatedAt),
      billingContacts: (company.companyBillingContacts ?? []).map((contact) => ({
        id: contact.id.toString(),
        name: contact.name,
        email: contact.email,
        notes: contact.notes,
        isPrimary: contact.isPrimary,
      })),
      routingType: company.routingType,
    }));

    return res.status(200).json(result);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: 'No se pudieron obtener las empresas' });
  }
}

const createCompany = async (req: Request<Record<string, string>, unknown, CreateCompanyInput>, res: Response): Promise<Response> => {
  if (!req.body?.cuit || !req.body?.legalName || !req.body?.billingContactEmail || !req.body?.billingContactName)
    return res.status(400).json({ error: 'cuit, legalName, email y nombre del contacto de facturación son obligatorios' });

  try {
    const company = await companiesService.createCompany(req.body, req.user?.id ?? '');
    return res.status(201).json(company);
  } catch(error) {
    return res
      .status(400)
      .json({
        error:
          error instanceof Error ? error.message : 'No se pudo crear la empresa',
      }); 
  }
}

const getCompanyRates = async (req: Request, res: Response): Promise<Response> => {  
  const routingType = req.params.routingType as RoutingType
  try {
    const routeRates = await companiesService.getCompanyRates(routingType, req.user?.id ?? '');
    return res.json(routeRates);
  } catch(error) {
    console.error(error);
    return res.status(500).json({ error: 'No se pudieron obtener las tarifas de la compania' });
  }
}

const updateCompanyRate = async (req: Request, res: Response): Promise<Response> => {
  const routingType = req.params.routingType as RoutingType;
  const { rates } = req.body;

  try {
    const updatedRate = await companiesService.updateCompanyRate(routingType, rates, req.user?.id ?? '');
    return res.status(201).json(updatedRate);
  } catch(e: unknown) {
    console.error(e);

    if (e instanceof RouteTypeError) {
      return res.status(400).json({ message: e.message });
    }
    if (e instanceof ValidationError) {
      return res.status(400).json({ message: e.message });
    }
    if (e instanceof EmptyArrayError) {
      return res.status(400).json({ message: e.message });
    }
    if (e instanceof UnauthorizedError) {
      return res.status(401).json({ message: e.message });
    }
    
    return res.status(500).json({ message: 'No se pudo actualizar la tarifa de la empresa' });
  }
}

const updateCompany = async (req: Request, res: Response): Promise<Response> => {
  console.log('Received request to update company:', req.params.companyId, 'with body:', req.body);
  const companyId = req.params.companyId as string;
  
  console.log('Updating company with ID:', companyId);
  try {
    const updatedCompany = await companiesService.updateCompany(companyId, req.body, req.user?.id ?? '');
    return res.status(200).json(updatedCompany);
  } catch(e: unknown) {
    console.error(e);
    return res.status(500).json({ message: 'No se pudo actualizar la empresa' });
  }
}

export default {
  getCompanies,
  createCompany,
  getCompanyRates,
  updateCompanyRate,
  updateCompany
};