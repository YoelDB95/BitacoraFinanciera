/*
        Consulta y modifica la base de datos mediante Prisma.
*/

import { db } from "../../../prisma/db.js";
import { Company, CompanyRate, CreateCompanyInput, UpdateCompanyInput } from "./companies.types.js";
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


const getCompany = (companyId: string) => {
  return db.orm.public.Companies.select('id', 'userId')
  .where((company) =>and(company.id.eq(companyId), company.active.eq(true)))
  .first()
}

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

const updatePackageRates = async (rates: CompanyRate[]) => {
  const rate = rates[0]
  return db.orm.public.CompanyRates.create({
    companyId: rate.companyId,
    name: rate.name,
    unit: rate.unit,
    validFrom: rate.validFrom,
    amount: rate.amount.toString(),
  })
}

const updateCompany = async (companyId: string, body: UpdateCompanyInput) => {
  return await db.transaction(async (tx) => {
    const company = await tx.orm.public.Companies
    .where((company) => company.id.eq(companyId))
    .update({
      cuit: body.cuit,
      legalName: body.legalName,
      businessName: body.businessName ?? null,
      billingAddress: body.billingAddress ?? null,
      billingNotes: body.billingNotes ?? null,
      routingType: body.routingType ?? 'ROUTE',
      active: body.active ?? true,
    })

    const billingContact = await tx.orm.public.CompanyBillingContacts
    .where((contact) => contact.id.eq(body.billingContactId ?? ''))
    .update({
      name: body.billingContactName ?? '',
      email: body.billingContactEmail ?? '',
      notes: body.billingContactNotes ?? null,
    })

    return { company, billingContact }
  });
}

export default { 
  getAllCompanies, 
  createCompany, 
  createCompanyBillingContact, 
  getPackageRates, 
  updatePackageRates,
  updateCompany,
  getCompany
}