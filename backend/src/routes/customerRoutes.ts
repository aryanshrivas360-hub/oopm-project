import { Router } from 'express';
import { CustomerController } from '../controllers/CustomerController';
import { asyncHandler } from '../middleware/asyncHandler';

export function createCustomerRouter(controller: CustomerController): Router {
  const router = Router();
  router.get('/', asyncHandler(controller.listCustomers));
  router.get('/users/all', asyncHandler(controller.listUsers));
  router.get('/:id', asyncHandler(controller.getCustomerDetails));
  router.post('/', asyncHandler(controller.createCustomer));
  router.put('/:id', asyncHandler(controller.updateCustomer));
  router.delete('/:id', asyncHandler(controller.deleteCustomer));
  return router;
}
