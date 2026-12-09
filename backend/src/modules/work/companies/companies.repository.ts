/*
        Consulta y modifica la base de datos mediante Prisma.
*/

import { db } from "../../../prisma/db.js";
import { Company, CreateCompanyInput } from "./companies.types.js";
import { and } from "@prisma/orm-postgres/orm-client";

const getAllCompanies = async (userId: string) => {
  const companies =  await db.orm.public.Companies
    .where((company) => and(company.userId.eq(userId), company.active.eq(true)))
    .include('companyBillingContacts', (contacts) =>
      contacts.select('id', 'name', 'email', 'notes', 'isPrimary')
    )
    .include('companyRates', (rates) =>
      rates.select('id', 'amount', 'validFrom', 'validTo')
    )
    .all();
    return companies
}

/*
const getCompany = (companyId: string) => {
  return db.orm.public.Companies.select('routingType')
  .where((company) =>and(company.id.eq(companyId), company.active.eq(true)))
  .first()
}
*/
const createCompany = async (companyData: CreateCompanyInput, userId: string) => {
	const newCompany = await db.orm.public.Companies.create({
    cuit: companyData.cuit,
    legalName: companyData.legalName,
    businessName: companyData.businessName ?? null,
    billingAddress: companyData.billingAddress ?? null,
    active: true,
    routingType: companyData.routingType ?? 'ROUTE',
    userId: userId ?? null,
  })

	return newCompany
}

const getPackageRates = async (userId: string) => {
  const companies = await db.orm.public.Companies
    .where((company) => and(company.userId.eq(userId), company.active.eq(true)))
    .include('companyRates', (rates) =>
      rates.select('id', 'companyId', 'name', 'unit', 'amount', 'validFrom', 'validTo')
    )
    .all();

  return companies
    .flatMap((company) =>
      (company.companyRates ?? []).map((rate) => ({
        id: rate.id,
        companyId: company.id,
        name: rate.name,
        unit: rate.unit,
        amount: rate.amount,
        validFrom: rate.validFrom,
        validTo: rate.validTo,
      })),
    )
    .sort((a, b) => String(b.validFrom ?? '').localeCompare(String(a.validFrom ?? '')));
};

const createCompanyBillingContact = async (company: Company, body: CreateCompanyInput) => {
	const newBillingContact = await db.orm.public.CompanyBillingContacts.create({
    companyId: company.id,
    name:
      (body.billingContactName ?? company.legalName ?? '').trim() ||
      'Facturación',
    email: body.billingContactEmail ?? '',
    notes: body.billingContactNotes ?? null,
    isPrimary: true,
  });

	return newBillingContact;
}

export default { getAllCompanies, createCompany, createCompanyBillingContact, getPackageRates, /*getCompany */ }