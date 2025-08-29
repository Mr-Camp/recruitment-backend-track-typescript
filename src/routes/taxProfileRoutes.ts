import { Router } from 'express';
import { createTaxProfile, listTaxProfiles, getTaxProfile, updateTaxProfile, deleteTaxProfile } from '../controllers/taxProfileController';
import { authMiddleware } from '../middleware/auth';

/**
 * @openapi
 * /tax-profiles:
 *   get:
 *     tags: [TaxProfiles]
 *     summary: List tax profiles
 *     responses:
 *       200:
 *         description: List tax profiles
 *   post:
 *     tags: [TaxProfiles]
 *     summary: Create tax profile
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/TaxProfileInput'
 *     responses:
 *       201:
 *         description: Created
 * /tax-profiles/{id}:
 *   get:
 *     tags: [TaxProfiles]
 *     summary: Get tax profile
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: A tax profile
 *   put:
 *     tags: [TaxProfiles]
 *     summary: Update tax profile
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
 *             $ref: '#/components/schemas/TaxProfileInput'
 *     responses:
 *       200:
 *         description: Updated
 *   delete:
 *     tags: [TaxProfiles]
 *     summary: Delete tax profile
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
router.post('/', createTaxProfile);
router.get('/', listTaxProfiles);
router.get('/:id', getTaxProfile);
router.put('/:id', updateTaxProfile);
router.delete('/:id', deleteTaxProfile);
export default router;