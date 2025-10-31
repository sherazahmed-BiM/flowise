import { useState, useEffect, useRef } from 'react'
import { Box, Button } from '@mui/material'
import { useDispatch } from 'react-redux'
import { IconX } from '@tabler/icons-react'
import { enqueueSnackbar as enqueueSnackbarAction, closeSnackbar as closeSnackbarAction } from '@/store/actions'
import MessageList from './MessageList'
import CopilotInput from './CopilotInput'
import copilotApi from '@/api/copilot'

const CopilotChat = ({ conversationId, reactFlowInstance, onWorkflowApplied }) => {
    const dispatch = useDispatch()
    const enqueueSnackbar = (...args) => dispatch(enqueueSnackbarAction(...args))
    const closeSnackbar = (...args) => dispatch(closeSnackbarAction(...args))

    const [messages, setMessages] = useState([])
    const [isTyping, setIsTyping] = useState(false)
    const [pendingConnections, setPendingConnections] = useState([])
    const [workflowPreview, setWorkflowPreview] = useState(null)

    const messagesEndRef = useRef(null)

    // Auto-scroll to bottom
    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
    }

    useEffect(() => {
        scrollToBottom()
    }, [messages])

    // Initialize with welcome message
    useEffect(() => {
        if (conversationId) {
            setMessages([
                {
                    id: 'welcome',
                    role: 'assistant',
                    content: `Hi! 👋 I'm your Copilot assistant. I'll help you build workflows through conversation.

What would you like to create today?

Here are some ideas:
• Summarize daily emails and send to Slack
• Research web content and create reports
• Monitor data sources and send alerts
• Process documents automatically

Just describe what you need, and I'll ask questions to understand your requirements!`,
                    timestamp: new Date()
                }
            ])
        }
    }, [conversationId])

    const sendMessage = async (messageContent) => {
        // Add user message to UI
        const userMessage = {
            id: Date.now().toString(),
            role: 'user',
            content: messageContent,
            timestamp: new Date()
        }
        setMessages((prev) => [...prev, userMessage])
        setIsTyping(true)

        try {
            // Send to backend
            const response = await copilotApi.sendMessage(conversationId, messageContent)

            // Handle different response types
            if (response.data.type === 'question') {
                // Copilot asking clarifying question
                const assistantMessage = {
                    id: Date.now().toString(),
                    role: 'assistant',
                    content: response.data.message,
                    timestamp: new Date()
                }
                setMessages((prev) => [...prev, assistantMessage])
            } else if (response.data.type === 'connection_request') {
                // Copilot needs user to connect apps
                const assistantMessage = {
                    id: Date.now().toString(),
                    role: 'assistant',
                    content: response.data.message,
                    timestamp: new Date()
                }
                setMessages((prev) => [...prev, assistantMessage])
                setPendingConnections(response.data.connections || [])
            } else if (response.data.type === 'workflow_preview') {
                // Copilot generated workflow
                const assistantMessage = {
                    id: Date.now().toString(),
                    role: 'assistant',
                    content: response.data.message,
                    timestamp: new Date()
                }
                setMessages((prev) => [...prev, assistantMessage])
                setWorkflowPreview(response.data.workflow)
            } else if (response.data.type === 'success') {
                // Workflow applied successfully
                const assistantMessage = {
                    id: Date.now().toString(),
                    role: 'assistant',
                    content: response.data.message,
                    timestamp: new Date()
                }
                setMessages((prev) => [...prev, assistantMessage])

                // Apply to canvas
                if (response.data.workflow) {
                    onWorkflowApplied(response.data.workflow.nodes, response.data.workflow.edges)
                }
            }
        } catch (error) {
            enqueueSnackbar({
                message: error.response?.data?.message || 'Failed to send message',
                options: {
                    key: new Date().getTime() + Math.random(),
                    variant: 'error',
                    action: (key) => (
                        <Button style={{ color: 'white' }} onClick={() => closeSnackbar(key)}>
                            <IconX />
                        </Button>
                    )
                }
            })
        } finally {
            setIsTyping(false)
        }
    }

    const handleConnect = async (connection) => {
        try {
            const response = await copilotApi.initiateConnection(conversationId, connection.appName)

            // Open OAuth window
            const width = 600
            const height = 700
            const left = window.screen.width / 2 - width / 2
            const top = window.screen.height / 2 - height / 2

            window.open(
                response.data.oauthUrl,
                '_blank',
                `width=${width},height=${height},left=${left},top=${top},resizable=yes,scrollbars=yes`
            )
        } catch (error) {
            enqueueSnackbar({
                message: 'Failed to initiate connection',
                options: {
                    variant: 'error',
                    action: (key) => (
                        <Button style={{ color: 'white' }} onClick={() => closeSnackbar(key)}>
                            <IconX />
                        </Button>
                    )
                }
            })
        }
    }

    const handleApplyWorkflow = async () => {
        if (!workflowPreview) return

        try {
            await copilotApi.applyWorkflow(conversationId, workflowPreview.id)
            onWorkflowApplied(workflowPreview.nodes, workflowPreview.edges)
            setWorkflowPreview(null)
            setPendingConnections([])

            const successMessage = {
                id: Date.now().toString(),
                role: 'assistant',
                content: '✅ Workflow applied to canvas! You can now customize any node or test your workflow.',
                timestamp: new Date()
            }
            setMessages((prev) => [...prev, successMessage])
        } catch (error) {
            enqueueSnackbar({
                message: 'Failed to apply workflow',
                options: {
                    variant: 'error',
                    action: (key) => (
                        <Button style={{ color: 'white' }} onClick={() => closeSnackbar(key)}>
                            <IconX />
                        </Button>
                    )
                }
            })
        }
    }

    return (
        <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
            <MessageList
                messages={messages}
                isTyping={isTyping}
                pendingConnections={pendingConnections}
                workflowPreview={workflowPreview}
                onConnect={handleConnect}
                onApplyWorkflow={handleApplyWorkflow}
            />
            <CopilotInput onSend={sendMessage} disabled={isTyping} />
            <div ref={messagesEndRef} />
        </Box>
    )
}

export default CopilotChat
