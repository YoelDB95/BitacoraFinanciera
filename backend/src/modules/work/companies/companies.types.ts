import { RoutingType } from "../routes/routes.types.js";

export interface CreateCompanyInput {
  cuit: string;
  legalName: string;
  businessName?: string | null;
  billingAddress?: string | null;
  billingNotes?: string | null;
  billingContactName?: string | null;
  billingContactEmail?: string | null;
  billingContactNotes?: string | null;
  routingType?: RoutingType | null;
  active?: boolean | null;
}

export interface UpdateCompanyInput extends Partial<CreateCompanyInput> {
  billingContactId?: string | null;
}

export interface Company {
  createdAt: string;
  id: string;
  updatedAt: string;
  userId: string | null;
  active: boolean;
  billingAddress: string | null;
  billingNotes: string | null;
  businessName: string | null;
  cuit: string;
  legalName: string;
  routingType: RoutingType;
}

export interface CompanyRate {
  amount: number;
  companyId: string;
  name: string;
  unit: string;
  validFrom: string;
}