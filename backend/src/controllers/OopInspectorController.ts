import { Request, Response } from 'express';
import { ExceptionScenario, OopInspectorService } from '../services';

export class OopInspectorController {
  constructor(private readonly inspectorService: OopInspectorService) {}

  public getContext = async (_req: Request, res: Response): Promise<void> => {
    const ctx = await this.inspectorService.getInspectorContext();
    res.json({ success: true, data: ctx });
  };

  public runtimePolymorphism = async (req: Request, res: Response): Promise<void> => {
    const days = req.query.days ? Number(req.query.days) : 3;
    const lateDays = req.query.lateDays ? Number(req.query.lateDays) : 2;
    const result = await this.inspectorService.inspectRuntimePolymorphism(
      days,
      lateDays
    );
    res.json({ success: true, data: result });
  };

  public methodOverloading = async (req: Request, res: Response): Promise<void> => {
    const { vehicleId, days, discountCode, includeInsurance } = req.body ?? {};
    const result = await this.inspectorService.inspectMethodOverloading({
      vehicleId,
      days: days !== undefined ? Number(days) : 3,
      discountCode,
      includeInsurance,
    });
    res.json({ success: true, data: result });
  };

  public triggerException = async (req: Request, res: Response): Promise<void> => {
    const scenario = req.body?.scenario as ExceptionScenario;
    await this.inspectorService.triggerExceptionScenario(scenario);
    res.json({ success: true, data: null });
  };
}
