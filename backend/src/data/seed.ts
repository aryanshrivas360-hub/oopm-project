import {
  CorporateCustomer,
  FleetManager,
  RegularCustomer,
  RentalBooking,
} from '../models';
import {
  CorporateDiscountPricing,
  StandardPricing,
  UserFactory,
  VehicleFactory,
  WeekendSurgePricing,
} from '../patterns';
import { JsonDatabase } from '../repositories';

/**
 * Seeds backend/data/db.json on first startup if collections are empty.
 * Uses real OOP Factories and Domain Entities so seeded records match domain invariants.
 */
export async function seedDatabaseIfEmpty(db: JsonDatabase): Promise<void> {
  const current = await db.read();
  if (
    current.vehicles.length > 0 ||
    current.users.length > 0 ||
    current.bookings.length > 0
  ) {
    return;
  }

  // 1. Seed Vehicles via VehicleFactory (Car, Bike, Truck)
  const car1 = VehicleFactory.createVehicle({
    id: 'VEH-CAR-101',
    type: 'Car',
    brand: 'Toyota',
    model: 'Camry Hybrid',
    year: 2024,
    licensePlate: 'MH12AB4501',
    baseDailyRate: 75,
    mileageKm: 12400,
    seats: 5,
    transmission: 'Automatic',
    fuelType: 'Hybrid',
  });

  const car2 = VehicleFactory.createVehicle({
    id: 'VEH-CAR-102',
    type: 'Car',
    brand: 'Hyundai',
    model: 'Creta SX',
    year: 2023,
    licensePlate: 'MH14CD8821',
    baseDailyRate: 65,
    mileageKm: 18500,
    seats: 7,
    transmission: 'Automatic',
    fuelType: 'Diesel',
  });

  const bike1 = VehicleFactory.createVehicle({
    id: 'VEH-BIK-201',
    type: 'Bike',
    brand: 'Royal Enfield',
    model: 'Interceptor 650',
    year: 2024,
    licensePlate: 'MH12XY9012',
    baseDailyRate: 35,
    mileageKm: 4200,
    engineCc: 648,
    hasGear: true,
    bikeType: 'Cruiser',
  });

  const bike2 = VehicleFactory.createVehicle({
    id: 'VEH-BIK-202',
    type: 'Bike',
    brand: 'Yamaha',
    model: 'R15 V4',
    year: 2023,
    licensePlate: 'MH01ZZ3310',
    baseDailyRate: 28,
    mileageKm: 9100,
    engineCc: 155,
    hasGear: true,
    bikeType: 'Sport',
  });
  bike2.scheduleMaintenance('Chain sprocket & brake pad replacement', 95, 'R. Deshmukh');

  const truck1 = VehicleFactory.createVehicle({
    id: 'VEH-TRK-301',
    type: 'Truck',
    brand: 'Tata',
    model: 'Ultra T.7 Reefer',
    year: 2023,
    licensePlate: 'MH43TR7701',
    baseDailyRate: 140,
    mileageKm: 28900,
    payloadTons: 4.5,
    axles: 2,
    hasRefrigeration: true,
  });

  const truck2 = VehicleFactory.createVehicle({
    id: 'VEH-TRK-302',
    type: 'Truck',
    brand: 'Ashok Leyland',
    model: 'Ecomet 1615',
    year: 2022,
    licensePlate: 'MH04TR9914',
    baseDailyRate: 120,
    mileageKm: 34100,
    payloadTons: 8.0,
    axles: 3,
    hasRefrigeration: false,
  });

  // 2. Seed Users (RegularCustomer, CorporateCustomer, FleetManager)
  const reg1 = UserFactory.createUser({
    id: 'USR-REG-101',
    role: 'RegularCustomer',
    name: 'Aarav Sharma',
    email: 'aarav.sharma@example.com',
    phone: '+91-9820112233',
    licenseNumber: 'DL-MH12-20190045',
    address: '24 FC Road, Shivajinagar, Pune',
    loyaltyPoints: 140, // >= 100 unlocks 5% loyalty discount
  }) as RegularCustomer;

  const reg2 = UserFactory.createUser({
    id: 'USR-REG-102',
    role: 'RegularCustomer',
    name: 'Priya Nair',
    email: 'priya.nair@example.com',
    phone: '+91-9819445566',
    licenseNumber: 'DL-MH01-20210887',
    address: '108 Bandra West, Mumbai',
    loyaltyPoints: 45,
  }) as RegularCustomer;

  const corp1 = UserFactory.createUser({
    id: 'USR-CRP-201',
    role: 'CorporateCustomer',
    name: 'Vikram Mehta',
    email: 'fleet@nova-logistics.io',
    phone: '+91-9822334455',
    licenseNumber: 'DL-MH14-20170192',
    address: 'Plot 18, Hinjewadi Phase 2, Pune',
    companyName: 'Nova Logistics Pvt Ltd',
    gstNumber: '27AAACN1234F1Z5',
    creditLimit: 25000,
  }) as CorporateCustomer;

  const manager = UserFactory.createUser({
    id: 'USR-MGR-001',
    role: 'FleetManager',
    name: 'Ananya Kulkarni',
    email: 'ananya.manager@driveflow.io',
    phone: '+91-9900112244',
    employeeCode: 'DF-MGR-01',
    department: 'Fleet Operations',
  }) as FleetManager;

  // 3. Seed Bookings (1 active Rented, 1 Overdue, 1 Returned)
  const daysAgoIso = (daysAgo: number) =>
    new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000).toISOString();

  // Active rental (Car 2)
  const booking1 = RentalBooking.create({
    id: 'BKG-2026-1001',
    customer: reg1,
    vehicle: car2,
    strategy: new WeekendSurgePricing(),
    days: 3,
    includeInsurance: true,
    discountCode: 'DRIVE10',
    startDate: daysAgoIso(1),
  });

  // Overdue rental (Truck 1)
  const booking2 = RentalBooking.create({
    id: 'BKG-2026-1002',
    customer: corp1,
    vehicle: truck1,
    strategy: new CorporateDiscountPricing(),
    days: 4,
    includeInsurance: true,
    startDate: daysAgoIso(6),
  });
  booking2.markOverdue(2);

  // Completed / Returned rental (Car 1)
  const booking3 = RentalBooking.create({
    id: 'BKG-2026-1003',
    customer: reg2,
    vehicle: car1,
    strategy: new StandardPricing(),
    days: 2,
    includeInsurance: false,
    startDate: daysAgoIso(10),
  });
  booking3.processReturn({ lateDays: 0, addedKm: 180, settlePayment: true });

  await db.write({
    vehicles: [car1, car2, bike1, bike2, truck1, truck2].map((v) => v.toJSON()),
    users: [reg1, reg2, corp1, manager].map((u) => u.toJSON()),
    bookings: [booking1, booking2, booking3].map((b) => b.toJSON()),
  });
}
