import { v4 as uuidv4 } from 'uuid'

// In-memory storage for conversations (will be replaced with database in Phase 2)
const conversations = new Map<string, any>()

interface Message {
    id: string
    role: 'user' | 'assistant'
    content: string
    timestamp: Date
}

interface Conversation {
    id: string
    messages: Message[]
    context: any
    createdAt: Date
}

const startConversation = async (): Promise<string> => {
    const conversationId = uuidv4()

    const conversation: Conversation = {
        id: conversationId,
        messages: [],
        context: {},
        createdAt: new Date()
    }

    conversations.set(conversationId, conversation)

    return conversationId
}

const sendMessage = async (conversationId: string, userMessage: string): Promise<any> => {
    const conversation = conversations.get(conversationId)

    if (!conversation) {
        throw new Error('Conversation not found')
    }

    // Add user message to conversation
    const userMsg: Message = {
        id: uuidv4(),
        role: 'user',
        content: userMessage,
        timestamp: new Date()
    }
    conversation.messages.push(userMsg)

    // Mock AI response logic (will be replaced with actual LLM in Phase 2)
    let assistantResponse: any = {
        type: 'question',
        content: ''
    }

    const messageCount = conversation.messages.filter(m => m.role === 'user').length

    if (messageCount === 1) {
        // First message - ask about the purpose
        assistantResponse.content = "I'd be happy to help you build a workflow! Can you tell me more about what you're trying to accomplish? For example:\n\n- Send automated emails\n- Process data from an API\n- Monitor social media\n- Analyze documents\n- Something else?"
    } else if (messageCount === 2) {
        // Second message - ask for specific details
        assistantResponse.content = `Great! To build this workflow for you, I need a few more details:\n\n1. What triggers should start this workflow? (e.g., on schedule, webhook, manual)\n2. What specific actions should it perform?\n3. Where should the results be sent or stored?`
    } else if (messageCount === 3) {
        // Third message - show workflow preview
        assistantResponse = {
            type: 'workflow_preview',
            content: "Perfect! I've created a workflow based on your requirements. Here's what it will do:",
            workflow: {
                id: uuidv4(),
                description: 'Automated workflow based on your requirements',
                nodes: [
                    {
                        id: '1',
                        type: 'trigger',
                        data: {
                            label: 'Trigger',
                            name: 'webhook'
                        },
                        position: { x: 100, y: 100 }
                    },
                    {
                        id: '2',
                        type: 'action',
                        data: {
                            label: 'Process Data',
                            name: 'dataProcessor'
                        },
                        position: { x: 300, y: 100 }
                    },
                    {
                        id: '3',
                        type: 'action',
                        data: {
                            label: 'Send Response',
                            name: 'responseHandler'
                        },
                        position: { x: 500, y: 100 }
                    }
                ],
                edges: [
                    {
                        id: 'e1-2',
                        source: '1',
                        target: '2'
                    },
                    {
                        id: 'e2-3',
                        source: '2',
                        target: '3'
                    }
                ]
            }
        }

        // Store workflow in conversation context
        conversation.context.workflowId = assistantResponse.workflow.id
        conversation.context.workflow = assistantResponse.workflow
    } else {
        // Continue conversation
        assistantResponse.content = "I can help you refine this workflow further. What would you like to change or add?"
    }

    // Add assistant message to conversation
    const assistantMsg: Message = {
        id: uuidv4(),
        role: 'assistant',
        content: typeof assistantResponse === 'string' ? assistantResponse : assistantResponse.content,
        timestamp: new Date()
    }
    conversation.messages.push(assistantMsg)

    return assistantResponse
}

const initiateConnection = async (conversationId: string, appName: string): Promise<any> => {
    const conversation = conversations.get(conversationId)

    if (!conversation) {
        throw new Error('Conversation not found')
    }

    // Mock OAuth flow (will be implemented in Phase 4)
    return {
        success: true,
        message: `Connection to ${appName} initiated. Please complete the OAuth flow.`,
        authUrl: `https://oauth.example.com/authorize?app=${appName}&conversation=${conversationId}`
    }
}

const applyWorkflow = async (conversationId: string, workflowId: string): Promise<any> => {
    const conversation = conversations.get(conversationId)

    if (!conversation) {
        throw new Error('Conversation not found')
    }

    if (!conversation.context.workflow || conversation.context.workflowId !== workflowId) {
        throw new Error('Workflow not found in conversation context')
    }

    // Return the workflow to be applied to canvas
    return {
        success: true,
        workflow: conversation.context.workflow
    }
}

export default {
    startConversation,
    sendMessage,
    initiateConnection,
    applyWorkflow
}
