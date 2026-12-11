/*
        Define los endpoints y los conecta con sus controladores.
*/

import { Router } from 'express';
import companieController from './companies.controller.js';

const router = Router()

router.get('/', companieController.getCompanies)

router.post('/', companieController.createCompany)

router.get('/rate/:routingType', companieController.getCompanyRates)

router.put('/rate/:routingType', companieController.updateCompanyRate)

router.put('/:companyId', companieController.updateCompany)

export default router