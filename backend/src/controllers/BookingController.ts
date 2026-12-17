import { Request, Response } from 'express';
import { RentalService } from '../services';

export class BookingController {
  constructor(private readonly rentalService: RentalService) {}

  public dashboard = async (_req: Request, res: Response): Promise<void> => {
    const summary = await this.rentalService.getDashboardSummary();
    res.json({ success: true, data: summary });
  };

  public list = async (req: Request, res: Response): Promise<void> => {
    const status =
      typeof req.query.status === 'string' ? req.query.status : undefined;
    const bookings = await this.rentalService.listBookings(status);
    res.json({ success: true, data: bookings });
  };

  public getById = async (req: Request, res: Response): Promise<void> => {
    const booking = await this.rentalService.getBookingById(req.params.id);
    res.json({ success: true, data: booking });
  };

  public create = async (req: Request, res: Response): Promise<void> => {
    const created = await this.rentalService.createBooking(req.body);
    res.status(201).json({ success: true, data: created });
  };

  public switchStrategy = async (req: Request, res: Response): Promise<void> => {
    const updated = await this.rentalService.switchStrategy(
      req.params.id,
      req.body?.strategyType
    );
    res.json({ success: true, data: updated });
  };

  public markOverdue = async (req: Request, res: Response): Promise<void> => {
    const lateDays = req.body?.lateDays !== undefined ? Number(req.body.lateDays) : 1;
    const updated = await this.rentalService.markOverdue(req.params.id, lateDays);
    res.json({ success: true, data: updated });
  };

  public processReturn = async (req: Request, res: Response): Promise<void> => {
    const updated = await this.rentalService.processReturn(
      req.params.id,
      req.body ?? {}
    );
    res.json({ success: true, data: updated });
  };

  public settlePayment = async (req: Request, res: Response): Promise<void> => {
    const updated = await this.rentalService.settlePayment(
      req.params.id,
      req.body?.method
    );
    res.json({ success: true, data: updated });
  };

  public remove = async (req: Request, res: Response): Promise<void> => {
    await this.rentalService.deleteBooking(req.params.id);
    res.json({ success: true, data: { deletedId: req.params.id } });
  };
}
