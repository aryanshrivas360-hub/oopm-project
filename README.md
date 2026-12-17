# DriveFlow — Vehicle Rental & Fleet Management System

A full-stack TypeScript + React OOP mini-project demonstrating **Encapsulation**, **Abstraction**, **Multi-level Inheritance**, **Runtime & Compile-Time Polymorphism**, **Composition & Aggregation**, and **3 Design Patterns** (**Factory**, **Strategy**, **Repository**) backed by a live Express REST API and JSON file persistence (`backend/data/db.json`).

---

## Quick Start

From the project root (`c:\oopm project\oopm-project`):

```bash
# 1. Install dependencies for root, backend, and frontend
npm run install:all

# 2. Run both Express API (port 4000) and Vite React UI (port 5173)
npm run dev
```

- **Frontend:** http://localhost:5173
- **Backend API:** http://localhost:4000/api/health
- **Database:** Auto-seeded at `backend/data/db.json` on first startup.

---

## Folder Structure

```text
├── package.json
├── backend/
│   ├── data/db.json                  # Auto-seeded persistent JSON database
│   └── src/
│       ├── exceptions/               # AppException, ValidationException (400), UnauthorizedActionException (403), ResourceNotFoundException (404), ResourceUnavailableException (409), InvalidStateException (409)
│       ├── interfaces/               # Billable, Maintainable, Repository<T>, PricingStrategy
│       ├── models/                   # Vehicle -> Car/Bike/Truck, User -> Customer/Staff -> RegularCustomer/CorporateCustomer/FleetManager, RentalBooking, InvoiceLineItem, Payment, MaintenanceLog
│       ├── patterns/                 # VehicleFactory, UserFactory, StandardPricing, WeekendSurgePricing, CorporateDiscountPricing
│       ├── repositories/             # JsonDatabase, JsonRepository<T>
│       ├── services/                 # FleetService, CustomerService, RentalService, OopInspectorService
│       ├── controllers/              # VehicleController, CustomerController, BookingController, OopInspectorController
│       ├── routes/                   # Express route modules
│       ├── middleware/               # asyncHandler, centralized errorHandler
│       ├── data/seed.ts              # Startup seeder using OOP factories
│       ├── app.ts                    # Dependency injection & Express app wiring
│       └── server.ts                 # HTTP server entry point
└── frontend/
    └── src/
        ├── api/client.ts             # Typed REST client
        ├── types/api.ts              # API response interfaces
        ├── components/               # Layout, Modal, StatusBadge, InvoiceModal
        └── pages/                    # DashboardPage, FleetPage, RentalsPage, CustomersPage, InspectorPage
```

---

## Viva Guide — Where Each OOP Requirement Lives

1. **Encapsulation:** Private fields (`private _baseDailyRate`, `private _status`, `private _maintenanceLogs`, etc.) in `Vehicle`, `User`, `RentalBooking`, `MaintenanceLog`, `Payment`, and `InvoiceLineItem` with validated getters/setters and defensive copies (`getMaintenanceLogs()`, `getLineItems()`).
2. **Abstraction:**
   - Abstract classes: `Vehicle`, `User`, `Customer`, `Staff`, `AppException`
   - Interfaces: `Billable`, `Maintainable`, `Repository<T>`, `PricingStrategy`
3. **Inheritance (2–3 levels):**
   - `Vehicle` → `Car`, `Bike`, `Truck`
   - `User` → `Customer` → `RegularCustomer`, `CorporateCustomer`
   - `User` → `Staff` → `FleetManager`
4. **Polymorphism:**
   - **Runtime (Overriding):** `calculateRentalRate`, `getSubtypeFee`, `calculateInsuranceFee`, `calculateLatePenalty`, `needsService` on `Car`/`Bike`/`Truck`; `getDiscountRate`, `getMaxAllowedDays`, `canPerformAction` on `User` subclasses.
   - **Compile-time (Overloading + Generics):** `Vehicle.calculateRentalCost(days)` vs `Vehicle.calculateRentalCost(days, discountCode, includeInsurance)`, plus `Repository<T>` / `JsonRepository<T>`.
5. **Composition & Aggregation:**
   - `RentalBooking` aggregates `Customer` & `Vehicle`, and composes `InvoiceLineItem[]` & `Payment`.
   - `Vehicle` composes `MaintenanceLog[]`.
6. **Design Patterns:**
   - **Factory:** `VehicleFactory`, `UserFactory`, `PricingStrategyFactory`
   - **Strategy:** `PricingStrategy` (`StandardPricing`, `WeekendSurgePricing`, `CorporateDiscountPricing`)
   - **Repository:** `JsonRepository<T>` implementing `Repository<T>`
