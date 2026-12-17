import { Router } from 'express';
import { VehicleController } from '../controllers/VehicleController';
import { asyncHandler } from '../middleware/asyncHandler';

export function createVehicleRouter(controller: VehicleController): Router {
  const router = Router();
  router.get('/', asyncHandler(controller.list));
  router.get('/:id', asyncHandler(controller.getById));
  router.post('/', asyncHandler(controller.create));
  router.put('/:id', asyncHandler(controller.update));
  router.delete('/:id', asyncHandler(controller.remove));
  router.post('/:id/maintenance', asyncHandler(controller.toggleMaintenance));
  router.patch('/:id/status', asyncHandler(controller.transitionStatus));
  return router;
}
