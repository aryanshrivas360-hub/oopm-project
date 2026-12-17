import cors from 'cors';
import express, { Express } from 'express';
import { BookingController } from './controllers/BookingController';
import { CustomerController } from './controllers/CustomerController';
import { OopInspectorController } from './controllers/OopInspectorController';
import { VehicleController } from './controllers/VehicleController';
import { seedDatabaseIfEmpty } from './data/seed';
import { errorHandler } from './middleware/errorHandler';
import { BookingRecord, UserRecord, VehicleRecord } from './models';
import { JsonDatabase, JsonRepository } from './repositories';
import { createBookingRouter } from './routes/bookingRoutes';
import { createCustomerRouter } from './routes/customerRoutes';
import { createInspectorRouter } from './routes/inspectorRoutes';
import { createVehicleRouter } from './routes/vehicleRoutes';
import {
  CustomerService,
  FleetService,
  OopInspectorService,
  RentalService,
} from './services';

/**
 * Composes Repositories -> Services -> Controllers -> Express Routes (Dependency Injection).
 */
export async function createApp(): Promise<Express> {
  const app = express();
  app.use(cors());
  app.use(express.json());

  // 1. Persistence & Seed
  const db = new JsonDatabase();
  await seedDatabaseIfEmpty(db);

  // 2. Generic Repositories
  const vehicleRepo = new JsonRepository<VehicleRecord>(db, 'vehicles', 'Vehicle');
  const userRepo = new JsonRepository<UserRecord>(db, 'users', 'User');
  const bookingRepo = new JsonRepository<BookingRecord>(db, 'bookings', 'RentalBooking');

  // 3. Domain Services
  const fleetService = new FleetService(vehicleRepo, userRepo, bookingRepo);
  const customerService = new CustomerService(userRepo, bookingRepo);
  const rentalService = new RentalService(bookingRepo, vehicleRepo, userRepo);
  const inspectorService = new OopInspectorService(
    vehicleRepo,
    userRepo,
    bookingRepo,
    rentalService
  );

  // 4. Controllers
  const vehicleController = new VehicleController(fleetService);
  const customerController = new CustomerController(customerService);
  const bookingController = new BookingController(rentalService);
  const inspectorController = new OopInspectorController(inspectorService);

  // 5. Health Check & API Routes
  app.get('/api/health', (_req, res) => {
    res.json({
      success: true,
      data: {
        service: 'DriveFlow API',
        status: 'UP',
        persistence: db.getFilePath(),
        timestamp: new Date().toISOString(),
      },
    });
  });

  app.use('/api/vehicles', createVehicleRouter(vehicleController));
  app.use('/api/customers', createCustomerRouter(customerController));
  app.use('/api/bookings', createBookingRouter(bookingController));
  app.use('/api/inspector', createInspectorRouter(inspectorController));

  // 404 fallback for unknown API routes
  app.use('/api/*', (req, res) => {
    res.status(404).json({
      success: false,
      error: {
        type: 'RouteNotFound',
        code: 'ROUTE_NOT_FOUND',
        statusCode: 404,
        message: `No API route matches ${req.method} ${req.originalUrl}`,
        details: null,
      },
    });
  });

  // Centralized Error Middleware
  app.use(errorHandler);

  return app;
}
