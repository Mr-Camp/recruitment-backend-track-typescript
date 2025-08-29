import { Router } from 'express';
import { createInvoice, listInvoices, getInvoice, updateInvoice, deleteInvoice } from '../controllers/invoiceController';
import { authMiddleware } from '../middleware/auth';

/**
 * @openapi
 * /invoices:
 *   get:
 *     tags: [Invoices]
 *     summary: List invoices
 *     responses:
 *       200:
 *         description: List invoices
 *   post:
 *     tags: [Invoices]
 *     summary: Create invoice
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/InvoiceInput'
 *     responses:
 *       201:
 *         description: Created
 * /invoices/{id}:
 *   get:
 *     tags: [Invoices]
 *     summary: Get invoice
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: An invoice
 *   put:
 *     tags: [Invoices]
 *     summary: Update invoice
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/InvoiceInput'
 *     responses:
 *       200:
 *         description: Updated
 *   delete:
 *     tags: [Invoices]
 *     summary: Delete invoice
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       204:
 *         description: Deleted
 */
const router = Router();
router.use(authMiddleware);
router.post('/', createInvoice);
router.get('/', listInvoices);
router.get('/:id', getInvoice);
router.put('/:id', updateInvoice);
router.delete('/:id', deleteInvoice);
export default router;