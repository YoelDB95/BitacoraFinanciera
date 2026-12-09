
/*
        Contiene las reglas de negocio y coordina operaciones entre entidades.
*/

import companiesRepository from './companies.repository.js'
import { toIso } from '../../../utils/utils.js';
import { CreateCompanyInput, RoutingType } from './companies.types.js';
import routesRepository from '../routes/routes.repository.js';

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
export default {
  createCompany,
  getCompanies,
  getCompanyRates,
}