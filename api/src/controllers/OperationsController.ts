import { Request, Response } from 'express';
import { OperationsService } from '../services/OperationsService';
import { logger } from '../utils/logger';
import { io } from '../server';

export class OperationsController {
  private operationsService: OperationsService;

  constructor() {
    this.operationsService = new OperationsService();
  }

  public getOperations = async (req: Request, res: Response) => {
    try {
      const { status, type, limit = 20, offset = 0 } = req.query;
      const userId = req.user?.id;

      const operations = await this.operationsService.getOperations({
        userId,
        status: status as string,
        type: type as string,
        limit: parseInt(limit as string),
        offset: parseInt(offset as string),
      });

      res.json({
        success: true,
        data: operations,
        pagination: {
          limit: parseInt(limit as string),
          offset: parseInt(offset as string),
          total: operations.length,
        },
      });
    } catch (error) {
      logger.error('Error getting operations:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to get operations',
      });
    }
  };

  public getOperation = async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const userId = req.user?.id;

      const operation = await this.operationsService.getOperation(id, userId);
      
      if (!operation) {
        return res.status(404).json({
          success: false,
          error: 'Operation not found',
        });
      }

      res.json({
        success: true,
        data: operation,
      });
    } catch (error) {
      logger.error('Error getting operation:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to get operation',
      });
    }
  };

  public createOperation = async (req: Request, res: Response) => {
    try {
      const { name, type, target, options } = req.body;
      const userId = req.user?.id;

      const operation = await this.operationsService.createOperation({
        name,
        type,
        target,
        options,
        userId,
      });

      res.status(201).json({
        success: true,
        data: operation,
      });
    } catch (error) {
      logger.error('Error creating operation:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to create operation',
      });
    }
  };

  public startOperation = async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const userId = req.user?.id;

      const operation = await this.operationsService.startOperation(id, userId);
      
      if (!operation) {
        return res.status(404).json({
          success: false,
          error: 'Operation not found',
        });
      }

      // Emit real-time update
      io.to(`operation_${id}`).emit('operation_started', {
        operationId: id,
        status: 'running',
        timestamp: new Date().toISOString(),
      });

      res.json({
        success: true,
        data: operation,
      });
    } catch (error) {
      logger.error('Error starting operation:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to start operation',
      });
    }
  };

  public stopOperation = async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const userId = req.user?.id;

      const operation = await this.operationsService.stopOperation(id, userId);
      
      if (!operation) {
        return res.status(404).json({
          success: false,
          error: 'Operation not found',
        });
      }

      // Emit real-time update
      io.to(`operation_${id}`).emit('operation_stopped', {
        operationId: id,
        status: 'stopped',
        timestamp: new Date().toISOString(),
      });

      res.json({
        success: true,
        data: operation,
      });
    } catch (error) {
      logger.error('Error stopping operation:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to stop operation',
      });
    }
  };

  public getOperationResults = async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const userId = req.user?.id;

      const results = await this.operationsService.getOperationResults(id, userId);
      
      if (!results) {
        return res.status(404).json({
          success: false,
          error: 'Operation results not found',
        });
      }

      res.json({
        success: true,
        data: results,
      });
    } catch (error) {
      logger.error('Error getting operation results:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to get operation results',
      });
    }
  };

  public getOperationLogs = async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const { limit = 100 } = req.query;
      const userId = req.user?.id;

      const logs = await this.operationsService.getOperationLogs(
        id, 
        userId, 
        parseInt(limit as string)
      );

      res.json({
        success: true,
        data: logs,
      });
    } catch (error) {
      logger.error('Error getting operation logs:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to get operation logs',
      });
    }
  };

  public deleteOperation = async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const userId = req.user?.id;

      const success = await this.operationsService.deleteOperation(id, userId);
      
      if (!success) {
        return res.status(404).json({
          success: false,
          error: 'Operation not found',
        });
      }

      res.json({
        success: true,
        message: 'Operation deleted successfully',
      });
    } catch (error) {
      logger.error('Error deleting operation:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to delete operation',
      });
    }
  };

  public getOperationsStats = async (req: Request, res: Response) => {
    try {
      const userId = req.user?.id;
      const stats = await this.operationsService.getOperationsStats(userId);

      res.json({
        success: true,
        data: stats,
      });
    } catch (error) {
      logger.error('Error getting operations stats:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to get operations statistics',
      });
    }
  };
}
