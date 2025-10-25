import express from 'express';
import { body, param, query, validationResult } from 'express-validator';
import { OperationsController } from '../controllers/OperationsController';
import { authMiddleware } from '../middleware/auth';
import { validateRequest } from '../middleware/validateRequest';

const router = express.Router();
const operationsController = new OperationsController();

// Get all operations
router.get('/', 
  authMiddleware,
  query('status').optional().isIn(['pending', 'running', 'completed', 'failed']),
  query('type').optional().isIn(['web_security', 'network_recon', 'api_security', 'social_engineering']),
  query('limit').optional().isInt({ min: 1, max: 100 }),
  query('offset').optional().isInt({ min: 0 }),
  validateRequest,
  operationsController.getOperations
);

// Get operation by ID
router.get('/:id',
  authMiddleware,
  param('id').isUUID(),
  validateRequest,
  operationsController.getOperation
);

// Create new operation
router.post('/',
  authMiddleware,
  body('name').notEmpty().isLength({ min: 1, max: 255 }),
  body('type').isIn(['web_security', 'network_recon', 'api_security', 'social_engineering']),
  body('target').notEmpty().isLength({ min: 1, max: 500 }),
  body('options').optional().isObject(),
  validateRequest,
  operationsController.createOperation
);

// Start operation
router.post('/:id/start',
  authMiddleware,
  param('id').isUUID(),
  validateRequest,
  operationsController.startOperation
);

// Stop operation
router.post('/:id/stop',
  authMiddleware,
  param('id').isUUID(),
  validateRequest,
  operationsController.stopOperation
);

// Get operation results
router.get('/:id/results',
  authMiddleware,
  param('id').isUUID(),
  validateRequest,
  operationsController.getOperationResults
);

// Get operation logs
router.get('/:id/logs',
  authMiddleware,
  param('id').isUUID(),
  query('limit').optional().isInt({ min: 1, max: 1000 }),
  validateRequest,
  operationsController.getOperationLogs
);

// Delete operation
router.delete('/:id',
  authMiddleware,
  param('id').isUUID(),
  validateRequest,
  operationsController.deleteOperation
);

// Get operation statistics
router.get('/stats/overview',
  authMiddleware,
  operationsController.getOperationsStats
);

export { router as operationsRoutes };
