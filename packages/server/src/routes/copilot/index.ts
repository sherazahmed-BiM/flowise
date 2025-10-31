import express from 'express'
import copilotController from '../../controllers/copilot'
const router = express.Router()

// Conversation endpoints
router.post('/conversation/start', copilotController.startConversation)
router.post('/conversation/:conversationId/message', copilotController.sendMessage)

// Connection endpoints
router.post('/connection/initiate', copilotController.initiateConnection)

// Workflow endpoints
router.post('/workflow/apply', copilotController.applyWorkflow)

export default router
