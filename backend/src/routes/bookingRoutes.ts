import { Router } from 'express';
import { BookingController } from '../controllers/BookingController';
import { asyncHandler } from '../middleware/asyncHandler';

export function createBookingRouter(controller: BookingController): Router {
  const router = Router();
  router.get('/dashboard/summary', asyncHandler(controller.dashboard));
  router.get('/', asyncHandler(controller.list));
  router.get('/:id', asyncHandler(controller.getById));
  router.post('/', asyncHandler(controller.create));
  router.patch('/:id/strategy', asyncHandler(controller.switchStrategy));
  router.post('/:id/overdue', asyncHandler(controller.markOverdue));
  router.post('/:id/return', asyncHandler(controller.processReturn));
  router.post('/:id/pay', asyncHandler(controller.settlePayment));
  router.delete('/:id', asyncHandler(controller.remove));
  return router;
}
