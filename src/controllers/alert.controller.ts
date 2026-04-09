import { Request, Response } from 'express';
import { lowStockAlertsParamsSchema } from '../schemas/alert.schema';
import { AlertService } from '../services/alert.service';
import { ZodError } from 'zod';

export class AlertController {
  /**
   * Handler for fetching low stock alerts for a given company.
   * Path checks and schema validations included.
   */
  static async getLowStockAlerts(req: Request, res: Response): Promise<void> {
    try {
      // 1. Zod Validation
      const { company_id = 1 } = lowStockAlertsParamsSchema.parse(req.params);

      // 2. Fetch business data
      const data = await AlertService.getLowStockAlerts(company_id);

      // 3. Return response based on exact expected response shape
      res.status(200).json(data);
    } catch (error: any) {
      if (error instanceof ZodError) {
        res.status(400).json({
          error: 'Validation Error',
          details: error.errors
        });
        return;
      }

      if (error.message === 'COMPANY_NOT_FOUND') {
        res.status(404).json({ error: 'Company not found' });
        return;
      }

      console.error('Error in getLowStockAlerts:', error);
      res.status(500).json({ error: 'Internal Server Error' });
    }
  }
}
