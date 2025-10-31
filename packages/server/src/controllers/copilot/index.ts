import { Request, Response, NextFunction } from 'express'
import copilotService from '../../services/copilot'

const startConversation = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const conversationId = await copilotService.startConversation()
        return res.json({ conversationId })
    } catch (error) {
        next(error)
    }
}

const sendMessage = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { conversationId } = req.params
        const { message } = req.body

        if (!message) {
            throw new Error('Message is required')
        }

        const response = await copilotService.sendMessage(conversationId, message)
        return res.json(response)
    } catch (error) {
        next(error)
    }
}

const initiateConnection = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { conversationId, appName } = req.body

        if (!conversationId || !appName) {
            throw new Error('conversationId and appName are required')
        }

        const result = await copilotService.initiateConnection(conversationId, appName)
        return res.json(result)
    } catch (error) {
        next(error)
    }
}

const applyWorkflow = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { conversationId, workflowId } = req.body

        if (!conversationId || !workflowId) {
            throw new Error('conversationId and workflowId are required')
        }

        const result = await copilotService.applyWorkflow(conversationId, workflowId)
        return res.json(result)
    } catch (error) {
        next(error)
    }
}

export default {
    startConversation,
    sendMessage,
    initiateConnection,
    applyWorkflow
}
