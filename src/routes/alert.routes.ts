import { Router } from 'express';
import { AlertController } from '../controllers/alert.controller';

const router = Router();

// Implementation of GET /api/companies/:company_id/alerts/low-stock
router.get('/:company_id/alerts/low-stock', AlertController.getLowStockAlerts);

export default router;
