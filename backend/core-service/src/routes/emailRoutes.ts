import { Router } from 'express';
import { analyzeEmail, getHistory, analyzeBulkEmails, uploadCsv } from '../controllers/emailController';
import multer from 'multer';

const upload = multer({ storage: multer.memoryStorage() });

const router = Router();

router.post('/analyze', analyzeEmail);
router.post('/analyze/bulk', analyzeBulkEmails);
router.post('/upload-csv', upload.single('file'), uploadCsv);
router.get('/history', getHistory);

export default router;

