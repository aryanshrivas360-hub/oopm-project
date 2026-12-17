import { Router } from 'express';
import { OopInspectorController } from '../controllers/OopInspectorController';
import { asyncHandler } from '../middleware/asyncHandler';

export function createInspectorRouter(controller: OopInspectorController): Router {
  const router = Router();
  router.get('/context', asyncHandler(controller.getContext));
  router.get('/polymorphism', asyncHandler(controller.runtimePolymorphism));
  router.post('/overloading', asyncHandler(controller.methodOverloading));
  router.post('/exception-demo', asyncHandler(controller.triggerException));
  return router;
}
