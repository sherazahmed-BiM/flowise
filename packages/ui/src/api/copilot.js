import client from './client'

const startConversation = () => client.post('/copilot/conversation/start')

const sendMessage = (conversationId, message) => client.post(`/copilot/conversation/${conversationId}/message`, { message })

const initiateConnection = (conversationId, appName) => client.post('/copilot/connection/initiate', { conversationId, appName })

const applyWorkflow = (conversationId, workflowId) => client.post('/copilot/workflow/apply', { conversationId, workflowId })

export default {
    startConversation,
    sendMessage,
    initiateConnection,
    applyWorkflow
}
