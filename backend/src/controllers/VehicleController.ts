import { Request, Response } from 'express';
import { FleetService } from '../services';

export class VehicleController {
  constructor(private readonly fleetService: FleetService) {}

  public list = async (req: Request, res: Response): Promise<void> => {
    const { type, status, search } = req.query;
    const vehicles = await this.fleetService.listVehicles({
      type: typeof type === 'string' ? type : undefined,
      status: typeof status === 'string' ? status : undefined,
      search: typeof search === 'string' ? search : undefined,
    });
    res.json({ success: true, data: vehicles });
  };

  public getById = async (req: Request, res: Response): Promise<void> => {
    const vehicle = await this.fleetService.getVehicleById(req.params.id);
    res.json({ success: true, data: vehicle });
  };

  public create = async (req: Request, res: Response): Promise<void> => {
    const actorId =
      typeof req.headers['x-actor-id'] === 'string'
        ? req.headers['x-actor-id']
        : undefined;
    const created = await this.fleetService.createVehicle(req.body, actorId);
    res.status(201).json({ success: true, data: created });
  };

  public update = async (req: Request, res: Response): Promise<void> => {
    const actorId =
      typeof req.headers['x-actor-id'] === 'string'
        ? req.headers['x-actor-id']
        : undefined;
    const updated = await this.fleetService.updateVehicle(
      req.params.id,
      req.body,
      actorId
    );
    res.json({ success: true, data: updated });
  };

  public remove = async (req: Request, res: Response): Promise<void> => {
    const actorId =
      typeof req.headers['x-actor-id'] === 'string'
        ? req.headers['x-actor-id']
        : undefined;
    await this.fleetService.deleteVehicle(req.params.id, actorId);
    res.json({ success: true, data: { deletedId: req.params.id } });
  };

  public toggleMaintenance = async (req: Request, res: Response): Promise<void> => {
    const actorId =
      typeof req.headers['x-actor-id'] === 'string'
        ? req.headers['x-actor-id']
        : undefined;
    const updated = await this.fleetService.toggleMaintenance(
      req.params.id,
      req.body ?? {},
      actorId
    );
    res.json({ success: true, data: updated });
  };

  public transitionStatus = async (req: Request, res: Response): Promise<void> => {
    const actorId =
      typeof req.headers['x-actor-id'] === 'string'
        ? req.headers['x-actor-id']
        : undefined;
    const updated = await this.fleetService.transitionStatus(
      req.params.id,
      req.body?.status,
      actorId
    );
    res.json({ success: true, data: updated });
  };
}
