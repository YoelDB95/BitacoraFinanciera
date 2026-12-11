
/*
        Contiene las reglas de negocio y coordina operaciones entre entidades.
*/

import companiesRepository from './companies.repository.js'
import { toIso } from '../../../utils/utils.js';
import { CompanyRate, CreateCompanyInput } from './companies.types.js';
import routesRepository from '../routes/routes.repository.js';
import { RouteRate, RoutingType } from '../routes/routes.types.js';
import { EmptyArrayError, NotFoundError, RouteTypeError, UnauthorizedError, ValidationError } from '../../../utils/Errors.js';

const createCompany = async (body: CreateCompanyInput, userId: string) => {
  const company = await companiesRepository.createCompany(body, userId);
  
 	let billingContact = null;
  billingContact = await companiesRepository.createCompanyBillingContact(company, body);

  return {
    company: {
      ...company,
      id: company.id.toString(),
      createdAt: toIso(company.createdAt),
      updatedAt: toIso(company.updatedAt),
    },
    billingContact: billingContact
      ? {
          ...billingContact,
          id: billingContact.id.toString(),
          companyId: billingContact.companyId.toString(),
          createdAt: toIso(billingContact.createdAt),
          updatedAt: toIso(billingContact.updatedAt),
        }
      : null,
	}
}

const getCompanies = (userId: string) => companiesRepository.getAllCompanies(userId);

const getCompanyRates = async (routingType: RoutingType, userId: string) => {
  const companyRate =
    routingType === 'ROUTE'
      ? await routesRepository.getRouteRates()
      : await companiesRepository.getPackageRates(userId);

  return {
    routingType,
    companyRate: companyRate ?? [],
  };
};

const updateCompanyRate = async (routingType: RoutingType, rates: CompanyRate[] | RouteRate[], userId: string) => {
  if (routingType !== 'ROUTE' && routingType !== 'PACKAGE')
    throw new RouteTypeError('Invalid routing type');

  if (!rates || rates.length === 0) 
    throw new EmptyArrayError('Rates array cannot be empty for PACKAGE routing type');

  if (!userId)
    throw new UnauthorizedError('User ID is required');

  if (routingType === 'PACKAGE' && ((rates as CompanyRate[])[0].amount <= 0 || !(rates as CompanyRate[])[0].companyId || !(rates as CompanyRate[])[0].name || !(rates as CompanyRate[])[0].unit || !(rates as CompanyRate[])[0].validFrom))
    throw new ValidationError('Invalid rate data for PACKAGE routing type');

  if (routingType === 'ROUTE' && ((rates as RouteRate[])[0].amount <= 0 || !(rates as RouteRate[])[0].routeTypeId || !(rates as RouteRate[])[0].validFrom))
    throw new ValidationError('Invalid rate data for ROUTE routing type');

  const existingCompany = await companiesRepository.getCompany((rates as CompanyRate[])[0].companyId);

  if (routingType === 'PACKAGE' && !existingCompany)
    throw new NotFoundError('Company not found');

  if (routingType === 'PACKAGE' && userId !== existingCompany?.userId)
    throw new UnauthorizedError('User is not authorized to update rates for this company');

  const updatePromise = routingType === 'ROUTE' ? await routesRepository.updateRouteRates(rates as RouteRate[]) : await companiesRepository.updatePackageRates(rates as CompanyRate[]);
  return updatePromise;
}

const updateCompany = async (companyId: string, body: Partial<CreateCompanyInput>, userId: string) => {
  if (!companyId)
    throw new ValidationError('Company ID is required');

  if (!userId)
    throw new UnauthorizedError('User ID is required');

  const existingCompany = await companiesRepository.getCompany(companyId);

  if (!existingCompany)
    throw new NotFoundError('Company not found');

  if (userId !== existingCompany.userId)
    throw new UnauthorizedError('User is not authorized to update this company');

  const updatedCompany = await companiesRepository.updateCompany(companyId, body);
  return updatedCompany;
}

export default {
  createCompany,
  getCompanies,
  getCompanyRates,
  updateCompanyRate,
  updateCompany
}