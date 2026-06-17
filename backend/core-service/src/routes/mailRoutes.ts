import { Router } from 'express';
import {
    addConnection,
    listConnections,
    deleteConnection,
    testConnection,
    toggleConnection,
    updateConnection
} from '../controllers/mailConfigController';

const router = Router();

router.post('/connect', addConnection);
router.post('/test', testConnection);
router.get('/connections', listConnections);
router.put('/connections/:id', updateConnection);
router.delete('/connections/:id', deleteConnection);
router.post('/connections/:id/toggle', toggleConnection);

export default router;
