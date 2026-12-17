import { Request, Response } from 'express';
import { CustomerService } from '../services';

export class CustomerController {
  constructor(private readonly customerService: CustomerService) {}

  public listCustomers = async (_req: Request, res: Response): Promise<void> => {
    const customers = await this.customerService.listCustomers();
    res.json({ success: true, data: customers });
  };

  public listUsers = async (_req: Request, res: Response): Promise<void> => {
    const users = await this.customerService.listAllUsers();
    res.json({ success: true, data: users });
  };

  public getCustomerDetails = async (req: Request, res: Response): Promise<void> => {
    const result = await this.customerService.getCustomerWithHistory(req.params.id);
    res.json({ success: true, data: result });
  };

  public createCustomer = async (req: Request, res: Response): Promise<void> => {
    const created = await this.customerService.createCustomer(req.body);
    res.status(201).json({ success: true, data: created });
  };

  public updateCustomer = async (req: Request, res: Response): Promise<void> => {
    const updated = await this.customerService.updateCustomer(req.params.id, req.body);
    res.json({ success: true, data: updated });
  };

  public deleteCustomer = async (req: Request, res: Response): Promise<void> => {
    await this.customerService.deleteCustomer(req.params.id);
    res.json({ success: true, data: { deletedId: req.params.id } });
  };
}
