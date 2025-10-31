# Conversational Copilot Implementation Plan for Flowise

## Executive Summary

**Project Goal**: Add a conversational AI copilot (similar to Lindy.ai) to the Flowise `/v2/agentcanvas` page that guides users through workflow creation using natural conversation, environment-based API keys, and selective user OAuth connections.

**Status**: ✅ **FEASIBLE** - This is absolutely possible with the current Flowise architecture.

**Timeline**: 6 weeks for full implementation

---

## Table of Contents

1. [Current Architecture Analysis](#current-architecture-analysis)
2. [Architecture Design](#architecture-design)
3. [Implementation Phases](#implementation-phases)
4. [Technical Specifications](#technical-specifications)
5. [Security & Best Practices](#security--best-practices)
6. [Testing Strategy](#testing-strategy)
7. [Timeline & Milestones](#timeline--milestones)

---

## Current Architecture Analysis

### Existing Components

#### 1. Agentflow Canvas V2
- **Location**: `packages/ui/src/views/agentflowsv2/Canvas.jsx`
- **Route**: `/v2/agentcanvas`
- **Technology**: ReactFlow for visual workflow creation
- **Current Features**:
  - Drag-and-drop node placement
  - Node connections via edges
  - Node configuration dialogs
  - Spark icon (IconSparkles) at line 422-440

#### 2. AgentflowGeneratorDialog
- **Location**: `packages/ui/src/ui-component/dialog/AgentflowGeneratorDialog.jsx`
- **Current Behavior**:
  - One-shot prompt submission
  - Requires users to manually provide API keys
  - Sends to `/agentflowv2-generator/generate` endpoint
  - Direct workflow generation without conversation

#### 3. Backend Generator Service
- **Location**: `packages/server/src/services/agentflowv2-generator/index.ts`
- **Functionality**:
  - Uses LLM to parse user intent
  - Generates workflow JSON (nodes + edges)
  - Returns structured data for canvas

#### 4. Credential Management
- **Location**: `packages/server/src/services/credentials/index.ts`
- **Current System**:
  - Database-stored credentials
  - User-provided API keys
  - Encrypted storage

### Key Findings

✅ **Strengths**:
- Solid workflow generation foundation
- Existing credential infrastructure
- ReactFlow provides flexible canvas
- Good separation of concerns (UI/API/Services)

⚠️ **Gaps to Address**:
- No conversational interface
- No multi-turn dialogue support
- No OAuth integration for user apps
- No system-level credential management
- No conversation state persistence

---

## Architecture Design

### System Architecture Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                    Flowise Frontend (React)                  │
├─────────────────────────────────────────────────────────────┤
│                                                               │
│  ┌────────────────────┐    ┌────────────────────────────┐  │
│  │                    │    │                            │  │
│  │  Agentflow Canvas  │◄───┤  Copilot Panel (NEW)      │  │
│  │  (ReactFlow)       │    │  - Chat Interface          │  │
│  │                    │    │  - Connection Cards        │  │
│  │                    │    │  - Workflow Preview        │  │
│  └────────────────────┘    └────────────────────────────┘  │
│           │                            │                     │
└───────────┼────────────────────────────┼─────────────────────┘
            │                            │
            │  Workflow Apply            │  Messages
            │                            │
┌───────────▼────────────────────────────▼─────────────────────┐
│                  Flowise Backend (Express)                    │
├───────────────────────────────────────────────────────────────┤
│                                                               │
│  ┌──────────────────────────────────────────────────────┐   │
│  │         Copilot Service (NEW)                        │   │
│  │  ┌────────────────────────────────────────────┐     │   │
│  │  │  Conversation Manager                      │     │   │
│  │  │  - State management                        │     │   │
│  │  │  - Intent analysis                         │     │   │
│  │  │  - Requirement extraction                  │     │   │
│  │  └────────────────────────────────────────────┘     │   │
│  │                                                       │   │
│  │  ┌────────────────────────────────────────────┐     │   │
│  │  │  Workflow Builder                          │     │   │
│  │  │  - Node selection                          │     │   │
│  │  │  - Auto-configuration with env credentials │     │   │
│  │  │  - Edge creation                           │     │   │
│  │  └────────────────────────────────────────────┘     │   │
│  │                                                       │   │
│  │  ┌────────────────────────────────────────────┐     │   │
│  │  │  Connection Handler                        │     │   │
│  │  │  - OAuth flow management                   │     │   │
│  │  │  - User credential storage                 │     │   │
│  │  └────────────────────────────────────────────┘     │   │
│  └──────────────────────────────────────────────────────┘   │
│                                                               │
│  ┌──────────────────────────────────────────────────────┐   │
│  │    Enhanced Credential Service                        │   │
│  │    - System credentials (from .env)                   │   │
│  │    - User credentials (from OAuth)                    │   │
│  └──────────────────────────────────────────────────────┘   │
│                                                               │
└───────────────────────────────────────────────────────────────┘
            │                            │
            │                            │
┌───────────▼────────────────────────────▼─────────────────────┐
│                      Database Layer                           │
├───────────────────────────────────────────────────────────────┤
│  - copilot_conversation                                       │
│  - copilot_message                                            │
│  - credential (enhanced with isSystemCredential)              │
│  - user_credential (NEW)                                      │
└───────────────────────────────────────────────────────────────┘
```

---

## Implementation Phases

### Phase 1: UI Layout & Copilot Panel (Week 1)

#### 1.1 Modify Canvas Layout

**File**: `packages/ui/src/views/agentflowsv2/Canvas.jsx`

**Objective**: Add resizable copilot panel on the right side of canvas.

**Changes**:

```jsx
// Add new imports
import { useState, useCallback } from 'react'
import { Resizable } from 're-resizable'
import CopilotPanel from './CopilotPanel'

// Add state variables
const [copilotOpen, setCopilotOpen] = useState(false)
const [copilotWidth, setCopilotWidth] = useState(400)

// Modify the return layout (around line 665)
return (
    <>
        <Box sx={{ display: 'flex', height: '100vh', width: '100%' }}>
            {/* Main Canvas Area */}
            <Box
                sx={{
                    flex: copilotOpen ? `0 0 calc(100% - ${copilotWidth}px)` : '1',
                    transition: 'all 0.3s ease'
                }}
            >
                {/* Existing AppBar, Toolbar, Canvas code */}
            </Box>

            {/* Copilot Panel */}
            {copilotOpen && (
                <Resizable
                    size={{ width: copilotWidth, height: '100%' }}
                    onResizeStop={(e, direction, ref, d) => {
                        setCopilotWidth(copilotWidth + d.width)
                    }}
                    minWidth={320}
                    maxWidth={800}
                    enable={{ left: true }}
                >
                    <CopilotPanel
                        width={copilotWidth}
                        onClose={() => setCopilotOpen(false)}
                        reactFlowInstance={reactFlowInstance}
                        chatflowId={chatflowId}
                        onWorkflowApplied={(nodes, edges) => {
                            setNodes(nodes)
                            setEdges(edges)
                            triggerConfetti()
                        }}
                    />
                </Resizable>
            )}
        </Box>

        {/* Add Copilot Toggle Button */}
        <StyledFab
            sx={{
                right: 20,
                bottom: 20,
                background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                '&:hover': {
                    background: 'linear-gradient(135deg, #764ba2 0%, #667eea 100%)'
                }
            }}
            size='medium'
            color='primary'
            aria-label='copilot'
            title='Open Copilot'
            onClick={() => setCopilotOpen(!copilotOpen)}
        >
            <IconRobot />
        </StyledFab>
    </>
)
```

#### 1.2 Create Copilot Panel Component

**File**: `packages/ui/src/views/agentflowsv2/CopilotPanel.jsx`

```jsx
import { useState, useEffect, useRef } from 'react'
import { Box, Typography, IconButton, Divider, Paper } from '@mui/material'
import { useTheme } from '@mui/material/styles'
import { IconX, IconRobot } from '@tabler/icons-react'
import CopilotChat from '@/components/copilot/CopilotChat'

const CopilotPanel = ({ width, onClose, reactFlowInstance, chatflowId, onWorkflowApplied }) => {
    const theme = useTheme()
    const [conversationId, setConversationId] = useState(null)

    useEffect(() => {
        // Initialize conversation on mount
        initializeConversation()
    }, [])

    const initializeConversation = async () => {
        // Call API to start new conversation
        const response = await copilotApi.startConversation()
        setConversationId(response.data.conversationId)
    }

    return (
        <Paper
            elevation={3}
            sx={{
                height: '100%',
                width: '100%',
                display: 'flex',
                flexDirection: 'column',
                borderLeft: `1px solid ${theme.palette.divider}`,
                backgroundColor: theme.palette.background.paper
            }}
        >
            {/* Header */}
            <Box
                sx={{
                    p: 2,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
                }}
            >
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <IconRobot size={24} color="white" />
                    <Typography variant="h5" sx={{ color: 'white', fontWeight: 600 }}>
                        Copilot
                    </Typography>
                </Box>
                <IconButton onClick={onClose} size="small" sx={{ color: 'white' }}>
                    <IconX />
                </IconButton>
            </Box>

            <Divider />

            {/* Chat Area */}
            <Box sx={{ flex: 1, overflow: 'hidden' }}>
                {conversationId && (
                    <CopilotChat
                        conversationId={conversationId}
                        reactFlowInstance={reactFlowInstance}
                        onWorkflowApplied={onWorkflowApplied}
                    />
                )}
            </Box>
        </Paper>
    )
}

export default CopilotPanel
```

#### 1.3 Create Chat Component Structure

**File**: `packages/ui/src/components/copilot/CopilotChat.jsx`

```jsx
import { useState, useEffect, useRef } from 'react'
import { Box } from '@mui/material'
import { useDispatch } from 'react-redux'
import { enqueueSnackbar as enqueueSnackbarAction } from '@/store/actions'
import MessageList from './MessageList'
import CopilotInput from './CopilotInput'
import copilotApi from '@/api/copilot'

const CopilotChat = ({ conversationId, reactFlowInstance, onWorkflowApplied }) => {
    const dispatch = useDispatch()
    const enqueueSnackbar = (...args) => dispatch(enqueueSnackbarAction(...args))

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
            setMessages([{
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
            }])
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
        setMessages(prev => [...prev, userMessage])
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
                setMessages(prev => [...prev, assistantMessage])
            } else if (response.data.type === 'connection_request') {
                // Copilot needs user to connect apps
                const assistantMessage = {
                    id: Date.now().toString(),
                    role: 'assistant',
                    content: response.data.message,
                    timestamp: new Date()
                }
                setMessages(prev => [...prev, assistantMessage])
                setPendingConnections(response.data.connections)
            } else if (response.data.type === 'workflow_preview') {
                // Copilot generated workflow
                const assistantMessage = {
                    id: Date.now().toString(),
                    role: 'assistant',
                    content: response.data.message,
                    timestamp: new Date()
                }
                setMessages(prev => [...prev, assistantMessage])
                setWorkflowPreview(response.data.workflow)
            } else if (response.data.type === 'success') {
                // Workflow applied successfully
                const assistantMessage = {
                    id: Date.now().toString(),
                    role: 'assistant',
                    content: response.data.message,
                    timestamp: new Date()
                }
                setMessages(prev => [...prev, assistantMessage])

                // Apply to canvas
                if (response.data.workflow) {
                    onWorkflowApplied(
                        response.data.workflow.nodes,
                        response.data.workflow.edges
                    )
                }
            }
        } catch (error) {
            enqueueSnackbar({
                message: error.response?.data?.message || 'Failed to send message',
                options: {
                    key: new Date().getTime() + Math.random(),
                    variant: 'error'
                }
            })
        } finally {
            setIsTyping(false)
        }
    }

    const handleConnect = async (connection) => {
        try {
            const response = await copilotApi.initiateConnection(
                conversationId,
                connection.appName
            )

            // Open OAuth window
            window.open(response.data.oauthUrl, '_blank', 'width=600,height=700')
        } catch (error) {
            enqueueSnackbar({
                message: 'Failed to initiate connection',
                options: { variant: 'error' }
            })
        }
    }

    const handleApplyWorkflow = async () => {
        if (!workflowPreview) return

        try {
            await copilotApi.applyWorkflow(conversationId, workflowPreview.id)
            onWorkflowApplied(workflowPreview.nodes, workflowPreview.edges)
            setWorkflowPreview(null)

            const successMessage = {
                id: Date.now().toString(),
                role: 'assistant',
                content: '✅ Workflow applied to canvas! You can now customize any node or test your workflow.',
                timestamp: new Date()
            }
            setMessages(prev => [...prev, successMessage])
        } catch (error) {
            enqueueSnackbar({
                message: 'Failed to apply workflow',
                options: { variant: 'error' }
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
```

**File**: `packages/ui/src/components/copilot/MessageList.jsx`

```jsx
import { Box } from '@mui/material'
import PerfectScrollbar from 'react-perfect-scrollbar'
import { useTheme } from '@mui/material/styles'
import CopilotMessage from './CopilotMessage'
import ConnectionRequestCard from './ConnectionRequestCard'
import WorkflowPreviewCard from './WorkflowPreviewCard'
import TypingIndicator from './TypingIndicator'

const MessageList = ({
    messages,
    isTyping,
    pendingConnections,
    workflowPreview,
    onConnect,
    onApplyWorkflow
}) => {
    const theme = useTheme()

    return (
        <Box sx={{ flex: 1, overflow: 'hidden' }}>
            <PerfectScrollbar>
                <Box sx={{ p: 2, display: 'flex', flexDirection: 'column', gap: 2 }}>
                    {messages.map((message) => (
                        <CopilotMessage key={message.id} message={message} />
                    ))}

                    {pendingConnections.length > 0 && (
                        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                            {pendingConnections.map((connection, idx) => (
                                <ConnectionRequestCard
                                    key={idx}
                                    connection={connection}
                                    onConnect={onConnect}
                                />
                            ))}
                        </Box>
                    )}

                    {workflowPreview && (
                        <WorkflowPreviewCard
                            workflow={workflowPreview}
                            onApply={onApplyWorkflow}
                        />
                    )}

                    {isTyping && <TypingIndicator />}
                </Box>
            </PerfectScrollbar>
        </Box>
    )
}

export default MessageList
```

**File**: `packages/ui/src/components/copilot/CopilotInput.jsx`

```jsx
import { useState } from 'react'
import { Box, TextField, IconButton } from '@mui/material'
import { IconSend } from '@tabler/icons-react'
import { useTheme } from '@mui/material/styles'

const CopilotInput = ({ onSend, disabled }) => {
    const theme = useTheme()
    const [input, setInput] = useState('')

    const handleSend = () => {
        if (input.trim() && !disabled) {
            onSend(input.trim())
            setInput('')
        }
    }

    const handleKeyPress = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault()
            handleSend()
        }
    }

    return (
        <Box
            sx={{
                p: 2,
                borderTop: `1px solid ${theme.palette.divider}`,
                backgroundColor: theme.palette.background.default
            }}
        >
            <Box sx={{ display: 'flex', gap: 1, alignItems: 'flex-end' }}>
                <TextField
                    fullWidth
                    multiline
                    maxRows={4}
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyPress={handleKeyPress}
                    placeholder="Type your message..."
                    disabled={disabled}
                    variant="outlined"
                    size="small"
                />
                <IconButton
                    color="primary"
                    onClick={handleSend}
                    disabled={disabled || !input.trim()}
                    sx={{
                        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                        color: 'white',
                        '&:hover': {
                            background: 'linear-gradient(135deg, #764ba2 0%, #667eea 100%)'
                        },
                        '&:disabled': {
                            background: theme.palette.grey[300],
                            color: theme.palette.grey[500]
                        }
                    }}
                >
                    <IconSend size={20} />
                </IconButton>
            </Box>
        </Box>
    )
}

export default CopilotInput
```

**File**: `packages/ui/src/components/copilot/CopilotMessage.jsx`

```jsx
import { Box, Typography, Avatar } from '@mui/material'
import { useTheme } from '@mui/material/styles'
import { IconRobot, IconUser } from '@tabler/icons-react'
import ReactMarkdown from 'react-markdown'

const CopilotMessage = ({ message }) => {
    const theme = useTheme()
    const isUser = message.role === 'user'

    return (
        <Box
            sx={{
                display: 'flex',
                flexDirection: isUser ? 'row-reverse' : 'row',
                gap: 1,
                alignItems: 'flex-start'
            }}
        >
            <Avatar
                sx={{
                    bgcolor: isUser
                        ? theme.palette.primary.main
                        : 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                    width: 32,
                    height: 32
                }}
            >
                {isUser ? <IconUser size={20} /> : <IconRobot size={20} />}
            </Avatar>

            <Box
                sx={{
                    maxWidth: '75%',
                    bgcolor: isUser
                        ? theme.palette.primary.light
                        : theme.palette.background.default,
                    color: isUser
                        ? theme.palette.primary.contrastText
                        : theme.palette.text.primary,
                    p: 1.5,
                    borderRadius: 2,
                    boxShadow: 1
                }}
            >
                <ReactMarkdown>{message.content}</ReactMarkdown>
                <Typography
                    variant="caption"
                    sx={{
                        display: 'block',
                        mt: 0.5,
                        opacity: 0.7,
                        fontSize: '0.7rem'
                    }}
                >
                    {new Date(message.timestamp).toLocaleTimeString()}
                </Typography>
            </Box>
        </Box>
    )
}

export default CopilotMessage
```

**File**: `packages/ui/src/components/copilot/ConnectionRequestCard.jsx`

```jsx
import { Card, CardContent, Typography, Button, Box } from '@mui/material'
import { IconPlugConnected } from '@tabler/icons-react'
import { useTheme } from '@mui/material/styles'

const ConnectionRequestCard = ({ connection, onConnect }) => {
    const theme = useTheme()

    return (
        <Card
            sx={{
                border: `2px dashed ${theme.palette.primary.main}`,
                background: theme.palette.background.paper
            }}
        >
            <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                    <IconPlugConnected size={24} color={theme.palette.primary.main} />
                    <Typography variant="h6">
                        Connect to {connection.appName}
                    </Typography>
                </Box>
                <Typography variant="body2" sx={{ mb: 2, color: theme.palette.text.secondary }}>
                    {connection.reason}
                </Typography>
                <Button
                    fullWidth
                    variant="contained"
                    onClick={() => onConnect(connection)}
                    startIcon={<IconPlugConnected />}
                    sx={{
                        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                        '&:hover': {
                            background: 'linear-gradient(135deg, #764ba2 0%, #667eea 100%)'
                        }
                    }}
                >
                    Connect {connection.appName}
                </Button>
            </CardContent>
        </Card>
    )
}

export default ConnectionRequestCard
```

**File**: `packages/ui/src/components/copilot/WorkflowPreviewCard.jsx`

```jsx
import { Card, CardContent, Typography, Button, Box, Chip } from '@mui/material'
import { IconCheck, IconEye } from '@tabler/icons-react'
import { useTheme } from '@mui/material/styles'

const WorkflowPreviewCard = ({ workflow, onApply }) => {
    const theme = useTheme()

    return (
        <Card
            sx={{
                border: `2px solid ${theme.palette.success.main}`,
                background: theme.palette.background.paper
            }}
        >
            <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                    <IconEye size={24} color={theme.palette.success.main} />
                    <Typography variant="h6">
                        Workflow Preview
                    </Typography>
                </Box>

                <Typography variant="body2" sx={{ mb: 2 }}>
                    {workflow.description || 'Your workflow is ready!'}
                </Typography>

                <Box sx={{ mb: 2 }}>
                    <Typography variant="subtitle2" sx={{ mb: 1 }}>
                        Nodes ({workflow.nodes.length}):
                    </Typography>
                    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                        {workflow.nodes.map((node, idx) => (
                            <Chip
                                key={idx}
                                label={node.data?.label || node.data?.name || `Node ${idx + 1}`}
                                size="small"
                                variant="outlined"
                            />
                        ))}
                    </Box>
                </Box>

                <Button
                    fullWidth
                    variant="contained"
                    onClick={onApply}
                    startIcon={<IconCheck />}
                    sx={{
                        bgcolor: theme.palette.success.main,
                        '&:hover': {
                            bgcolor: theme.palette.success.dark
                        }
                    }}
                >
                    Apply to Canvas
                </Button>
            </CardContent>
        </Card>
    )
}

export default WorkflowPreviewCard
```

**File**: `packages/ui/src/components/copilot/TypingIndicator.jsx`

```jsx
import { Box } from '@mui/material'
import { useTheme } from '@mui/material/styles'
import './TypingIndicator.css'

const TypingIndicator = () => {
    const theme = useTheme()

    return (
        <Box
            sx={{
                display: 'flex',
                gap: 1,
                alignItems: 'center'
            }}
        >
            <Box
                sx={{
                    bgcolor: theme.palette.background.default,
                    p: 1.5,
                    borderRadius: 2,
                    boxShadow: 1
                }}
            >
                <Box className="typing-indicator">
                    <span></span>
                    <span></span>
                    <span></span>
                </Box>
            </Box>
        </Box>
    )
}

export default TypingIndicator
```

**File**: `packages/ui/src/components/copilot/TypingIndicator.css`

```css
.typing-indicator {
    display: flex;
    gap: 4px;
}

.typing-indicator span {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background-color: #667eea;
    animation: typing 1.4s infinite;
}

.typing-indicator span:nth-child(2) {
    animation-delay: 0.2s;
}

.typing-indicator span:nth-child(3) {
    animation-delay: 0.4s;
}

@keyframes typing {
    0%, 60%, 100% {
        transform: translateY(0);
        opacity: 0.5;
    }
    30% {
        transform: translateY(-10px);
        opacity: 1;
    }
}
```

---

### Phase 2: Frontend API Integration (Week 1-2)

**File**: `packages/ui/src/api/copilot.js`

```javascript
import client from './client'

const startConversation = () => client.post('/copilot/conversation/start')

const sendMessage = (conversationId, message) =>
    client.post(`/copilot/conversation/${conversationId}/message`, { message })

const initiateConnection = (conversationId, appName) =>
    client.post('/copilot/connection/initiate', { conversationId, appName })

const applyWorkflow = (conversationId, workflowId) =>
    client.post('/copilot/workflow/apply', { conversationId, workflowId })

export default {
    startConversation,
    sendMessage,
    initiateConnection,
    applyWorkflow
}
```

---

### Phase 3: Backend API & Conversation Engine (Week 2-3)

#### 3.1 Database Entities

**File**: `packages/server/src/database/entities/CopilotConversation.ts`

```typescript
import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn, UpdateDateColumn, ManyToOne } from 'typeorm'
import { User } from './User'

@Entity()
export class CopilotConversation {
    @PrimaryGeneratedColumn('uuid')
    id: string

    @Column()
    userId: string

    @ManyToOne(() => User)
    user: User

    @Column({ type: 'text', nullable: true })
    state: string // JSON stringified ConversationState

    @Column({ default: 'active' })
    status: string // active, completed, abandoned

    @CreateDateColumn()
    createdDate: Date

    @UpdateDateColumn()
    updatedDate: Date
}
```

**File**: `packages/server/src/database/entities/CopilotMessage.ts`

```typescript
import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn, ManyToOne } from 'typeorm'
import { CopilotConversation } from './CopilotConversation'

@Entity()
export class CopilotMessage {
    @PrimaryGeneratedColumn('uuid')
    id: string

    @Column()
    conversationId: string

    @ManyToOne(() => CopilotConversation)
    conversation: CopilotConversation

    @Column()
    role: string // user, assistant, system

    @Column({ type: 'text' })
    content: string

    @Column({ type: 'text', nullable: true })
    metadata: string // JSON stringified metadata

    @CreateDateColumn()
    createdDate: Date
}
```

**File**: `packages/server/src/database/entities/UserCredential.ts`

```typescript
import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn, ManyToOne } from 'typeorm'
import { User } from './User'

@Entity()
export class UserCredential {
    @PrimaryGeneratedColumn('uuid')
    id: string

    @Column()
    userId: string

    @ManyToOne(() => User)
    user: User

    @Column()
    credentialType: string // gmail, slack, google-drive, etc.

    @Column()
    appName: string

    @Column({ type: 'text' })
    encryptedData: string // Encrypted OAuth tokens

    @Column({ nullable: true })
    expiresAt: Date

    @CreateDateColumn()
    createdDate: Date
}
```

#### 3.2 Database Migration

**File**: `packages/server/src/database/migrations/postgres/[timestamp]-AddCopilotTables.ts`

```typescript
import { MigrationInterface, QueryRunner, Table, TableForeignKey } from 'typeorm'

export class AddCopilotTables1234567890123 implements MigrationInterface {
    public async up(queryRunner: QueryRunner): Promise<void> {
        // Create copilot_conversation table
        await queryRunner.createTable(
            new Table({
                name: 'copilot_conversation',
                columns: [
                    {
                        name: 'id',
                        type: 'uuid',
                        isPrimary: true,
                        default: 'uuid_generate_v4()'
                    },
                    {
                        name: 'userId',
                        type: 'uuid'
                    },
                    {
                        name: 'state',
                        type: 'text',
                        isNullable: true
                    },
                    {
                        name: 'status',
                        type: 'varchar',
                        default: "'active'"
                    },
                    {
                        name: 'createdDate',
                        type: 'timestamp',
                        default: 'CURRENT_TIMESTAMP'
                    },
                    {
                        name: 'updatedDate',
                        type: 'timestamp',
                        default: 'CURRENT_TIMESTAMP'
                    }
                ]
            }),
            true
        )

        // Create copilot_message table
        await queryRunner.createTable(
            new Table({
                name: 'copilot_message',
                columns: [
                    {
                        name: 'id',
                        type: 'uuid',
                        isPrimary: true,
                        default: 'uuid_generate_v4()'
                    },
                    {
                        name: 'conversationId',
                        type: 'uuid'
                    },
                    {
                        name: 'role',
                        type: 'varchar'
                    },
                    {
                        name: 'content',
                        type: 'text'
                    },
                    {
                        name: 'metadata',
                        type: 'text',
                        isNullable: true
                    },
                    {
                        name: 'createdDate',
                        type: 'timestamp',
                        default: 'CURRENT_TIMESTAMP'
                    }
                ]
            }),
            true
        )

        // Create user_credential table
        await queryRunner.createTable(
            new Table({
                name: 'user_credential',
                columns: [
                    {
                        name: 'id',
                        type: 'uuid',
                        isPrimary: true,
                        default: 'uuid_generate_v4()'
                    },
                    {
                        name: 'userId',
                        type: 'uuid'
                    },
                    {
                        name: 'credentialType',
                        type: 'varchar'
                    },
                    {
                        name: 'appName',
                        type: 'varchar'
                    },
                    {
                        name: 'encryptedData',
                        type: 'text'
                    },
                    {
                        name: 'expiresAt',
                        type: 'timestamp',
                        isNullable: true
                    },
                    {
                        name: 'createdDate',
                        type: 'timestamp',
                        default: 'CURRENT_TIMESTAMP'
                    }
                ]
            }),
            true
        )

        // Add foreign keys
        await queryRunner.createForeignKey(
            'copilot_conversation',
            new TableForeignKey({
                columnNames: ['userId'],
                referencedColumnNames: ['id'],
                referencedTableName: 'user',
                onDelete: 'CASCADE'
            })
        )

        await queryRunner.createForeignKey(
            'copilot_message',
            new TableForeignKey({
                columnNames: ['conversationId'],
                referencedColumnNames: ['id'],
                referencedTableName: 'copilot_conversation',
                onDelete: 'CASCADE'
            })
        )

        await queryRunner.createForeignKey(
            'user_credential',
            new TableForeignKey({
                columnNames: ['userId'],
                referencedColumnNames: ['id'],
                referencedTableName: 'user',
                onDelete: 'CASCADE'
            })
        )
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.dropTable('user_credential')
        await queryRunner.dropTable('copilot_message')
        await queryRunner.dropTable('copilot_conversation')
    }
}
```

**File**: `packages/server/src/database/migrations/postgres/[timestamp]-AddSystemCredentialFlag.ts`

```typescript
import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm'

export class AddSystemCredentialFlag1234567890124 implements MigrationInterface {
    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.addColumn(
            'credential',
            new TableColumn({
                name: 'isSystemCredential',
                type: 'boolean',
                default: false
            })
        )
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.dropColumn('credential', 'isSystemCredential')
    }
}
```

#### 3.3 API Routes

**File**: `packages/server/src/routes/copilot/index.ts`

```typescript
import express from 'express'
import copilotController from '../../controllers/copilot'

const router = express.Router()

// Start a new conversation
router.post('/conversation/start', copilotController.startConversation)

// Send a message in conversation
router.post('/conversation/:id/message', copilotController.sendMessage)

// Initiate OAuth connection
router.post('/connection/initiate', copilotController.initiateConnection)

// OAuth callback handler
router.get('/connection/callback', copilotController.handleOAuthCallback)

// Apply workflow to canvas
router.post('/workflow/apply', copilotController.applyWorkflow)

export default router
```

**Register routes in main app** (`packages/server/src/index.ts`):

```typescript
// Add after existing routes
import copilotRoutes from './routes/copilot'
app.use('/api/v1/copilot', copilotRoutes)
```

#### 3.4 Controllers

**File**: `packages/server/src/controllers/copilot/index.ts`

```typescript
import { Request, Response, NextFunction } from 'express'
import { StatusCodes } from 'http-status-codes'
import copilotService from '../../services/copilot'
import { InternalFlowiseError } from '../../errors/internalFlowiseError'
import { getErrorMessage } from '../../errors/utils'

const startConversation = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const userId = req.user?.id // Assuming auth middleware sets req.user

        if (!userId) {
            throw new InternalFlowiseError(StatusCodes.UNAUTHORIZED, 'User not authenticated')
        }

        const result = await copilotService.startConversation(userId)
        res.json(result)
    } catch (error) {
        next(error)
    }
}

const sendMessage = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const conversationId = req.params.id
        const { message } = req.body
        const userId = req.user?.id

        if (!userId) {
            throw new InternalFlowiseError(StatusCodes.UNAUTHORIZED, 'User not authenticated')
        }

        const result = await copilotService.processMessage(conversationId, userId, message)
        res.json(result)
    } catch (error) {
        next(error)
    }
}

const initiateConnection = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { conversationId, appName } = req.body
        const userId = req.user?.id

        if (!userId) {
            throw new InternalFlowiseError(StatusCodes.UNAUTHORIZED, 'User not authenticated')
        }

        const result = await copilotService.initiateConnection(userId, conversationId, appName)
        res.json(result)
    } catch (error) {
        next(error)
    }
}

const handleOAuthCallback = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { code, state } = req.query

        if (!code || !state) {
            throw new InternalFlowiseError(StatusCodes.BAD_REQUEST, 'Invalid OAuth callback')
        }

        await copilotService.handleOAuthCallback(code as string, state as string)

        // Close OAuth window
        res.send(`
            <html>
                <body>
                    <h2>Connection Successful!</h2>
                    <p>You can close this window and return to Flowise.</p>
                    <script>
                        window.close();
                    </script>
                </body>
            </html>
        `)
    } catch (error) {
        next(error)
    }
}

const applyWorkflow = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { conversationId, workflowId } = req.body
        const userId = req.user?.id

        if (!userId) {
            throw new InternalFlowiseError(StatusCodes.UNAUTHORIZED, 'User not authenticated')
        }

        const result = await copilotService.applyWorkflow(conversationId, userId, workflowId)
        res.json(result)
    } catch (error) {
        next(error)
    }
}

export default {
    startConversation,
    sendMessage,
    initiateConnection,
    handleOAuthCallback,
    applyWorkflow
}
```

#### 3.5 Core Service - Conversation Manager

**File**: `packages/server/src/services/copilot/index.ts`

```typescript
import { getRunningExpressApp } from '../../utils/getRunningExpressApp'
import { CopilotConversation } from '../../database/entities/CopilotConversation'
import { CopilotMessage } from '../../database/entities/CopilotMessage'
import { v4 as uuidv4 } from 'uuid'
import conversationManager from './conversationManager'
import connectionHandler from './connectionHandler'
import workflowBuilder from './workflowBuilder'

interface ConversationState {
    conversationId: string
    userId: string
    extractedRequirements: {
        goal?: string
        triggerType?: string // email, webhook, schedule, manual
        inputSource?: string
        actions?: string[]
        outputDestination?: string
        tools?: string[]
        conditions?: any[]
        schedule?: string
    }
    requiredConnections: Connection[]
    completedConnections: Connection[]
    generatedWorkflow?: any
    phase: 'gathering' | 'connecting' | 'generating' | 'previewing' | 'completed'
}

interface Connection {
    appName: string
    credentialType: string
    reason: string
    required: boolean
}

const startConversation = async (userId: string) => {
    const appServer = getRunningExpressApp()

    const conversation = new CopilotConversation()
    conversation.id = uuidv4()
    conversation.userId = userId
    conversation.status = 'active'

    const initialState: ConversationState = {
        conversationId: conversation.id,
        userId,
        extractedRequirements: {},
        requiredConnections: [],
        completedConnections: [],
        phase: 'gathering'
    }

    conversation.state = JSON.stringify(initialState)

    await appServer.AppDataSource.getRepository(CopilotConversation).save(conversation)

    return {
        conversationId: conversation.id,
        welcomeMessage: `Hi! 👋 I'm your Copilot assistant. I'll help you build workflows through conversation.

What would you like to create today?

Here are some ideas:
• Summarize daily emails and send to Slack
• Research web content and create reports
• Monitor data sources and send alerts
• Process documents automatically

Just describe what you need, and I'll ask questions to understand your requirements!`
    }
}

const processMessage = async (conversationId: string, userId: string, userMessage: string) => {
    const appServer = getRunningExpressApp()

    // Load conversation
    const conversation = await appServer.AppDataSource
        .getRepository(CopilotConversation)
        .findOne({ where: { id: conversationId, userId } })

    if (!conversation) {
        throw new Error('Conversation not found')
    }

    const state: ConversationState = JSON.parse(conversation.state)

    // Save user message
    await saveMessage(conversationId, 'user', userMessage)

    // Process based on current phase
    let response

    if (state.phase === 'gathering') {
        // Gathering requirements
        response = await conversationManager.analyzeAndRespond(state, userMessage)

        // Update state with extracted requirements
        Object.assign(state.extractedRequirements, response.extractedInfo)

        // Check if we have enough info
        if (response.readyToGenerate) {
            // Check what connections are needed
            const connections = await determineRequiredConnections(state.extractedRequirements)
            state.requiredConnections = connections

            if (connections.length > 0) {
                state.phase = 'connecting'
                response.type = 'connection_request'
                response.connections = connections
            } else {
                // Generate workflow directly
                state.phase = 'generating'
                const workflow = await workflowBuilder.buildWorkflow(state.extractedRequirements)
                state.generatedWorkflow = workflow
                state.phase = 'previewing'

                response.type = 'workflow_preview'
                response.workflow = workflow
            }
        }
    } else if (state.phase === 'connecting') {
        // Waiting for connections
        // This is handled by OAuth callbacks
        response = {
            type: 'question',
            message: 'Please complete the connection requests above to continue.'
        }
    } else if (state.phase === 'previewing') {
        // User can request changes or apply
        if (userMessage.toLowerCase().includes('apply') || userMessage.toLowerCase().includes('yes')) {
            response = {
                type: 'success',
                message: '✅ Workflow applied to canvas! You can now customize any node or test your workflow.',
                workflow: state.generatedWorkflow
            }
            state.phase = 'completed'
            conversation.status = 'completed'
        } else {
            // User wants changes
            response = await conversationManager.refineWorkflow(state, userMessage)
        }
    }

    // Save assistant message
    await saveMessage(conversationId, 'assistant', response.message)

    // Update conversation state
    conversation.state = JSON.stringify(state)
    await appServer.AppDataSource.getRepository(CopilotConversation).save(conversation)

    return response
}

const saveMessage = async (conversationId: string, role: string, content: string) => {
    const appServer = getRunningExpressApp()

    const message = new CopilotMessage()
    message.id = uuidv4()
    message.conversationId = conversationId
    message.role = role
    message.content = content

    await appServer.AppDataSource.getRepository(CopilotMessage).save(message)
}

const determineRequiredConnections = async (requirements: any): Promise<Connection[]> => {
    const connections: Connection[] = []

    // Check if email input/output is needed
    if (requirements.inputSource?.toLowerCase().includes('email') ||
        requirements.outputDestination?.toLowerCase().includes('email')) {
        connections.push({
            appName: 'Gmail',
            credentialType: 'gmail',
            reason: 'To read or send emails on your behalf',
            required: true
        })
    }

    // Check if Slack is needed
    if (requirements.outputDestination?.toLowerCase().includes('slack')) {
        connections.push({
            appName: 'Slack',
            credentialType: 'slack',
            reason: 'To send messages to your Slack workspace',
            required: true
        })
    }

    // Check if Google Drive is needed
    if (requirements.inputSource?.toLowerCase().includes('drive') ||
        requirements.outputDestination?.toLowerCase().includes('drive')) {
        connections.push({
            appName: 'Google Drive',
            credentialType: 'google-drive',
            reason: 'To access files in your Google Drive',
            required: true
        })
    }

    return connections
}

const initiateConnection = async (userId: string, conversationId: string, appName: string) => {
    return await connectionHandler.initiateConnection(userId, conversationId, appName)
}

const handleOAuthCallback = async (code: string, state: string) => {
    return await connectionHandler.handleOAuthCallback(code, state)
}

const applyWorkflow = async (conversationId: string, userId: string, workflowId: string) => {
    // This would save the workflow as a chatflow
    const appServer = getRunningExpressApp()

    const conversation = await appServer.AppDataSource
        .getRepository(CopilotConversation)
        .findOne({ where: { id: conversationId, userId } })

    if (!conversation) {
        throw new Error('Conversation not found')
    }

    const state: ConversationState = JSON.parse(conversation.state)

    return {
        success: true,
        workflow: state.generatedWorkflow
    }
}

export default {
    startConversation,
    processMessage,
    initiateConnection,
    handleOAuthCallback,
    applyWorkflow
}
```

**File**: `packages/server/src/services/copilot/conversationManager.ts`

```typescript
import { ChatOpenAI } from '@langchain/openai'
import { HumanMessage, SystemMessage, AIMessage } from '@langchain/core/messages'

interface ConversationState {
    extractedRequirements: any
    phase: string
}

const analyzeAndRespond = async (state: ConversationState, userMessage: string) => {
    const systemPrompt = `You are a workflow building assistant for Flowise. Your goal is to understand user requirements through conversation and gather enough information to build an automated workflow.

Current gathered requirements:
${JSON.stringify(state.extractedRequirements, null, 2)}

Your task:
1. Extract information from the user's message about:
   - What they want to accomplish (goal)
   - What triggers the workflow (email, webhook, schedule, manual)
   - What actions should be performed (search web, analyze data, send notifications)
   - Where results should go (email, Slack, database, etc.)
   - Any specific conditions or logic

2. If you have ENOUGH information to build a basic workflow, respond with:
   READY_TO_GENERATE: true

3. If you need MORE information, ask ONE specific clarifying question.

4. Be conversational and friendly. Don't ask too many questions at once.

Examples of good questions:
- "What should trigger this workflow - a schedule, an email, or something else?"
- "Where would you like to receive the results - email, Slack, or another destination?"
- "How often should this run?"

Respond in JSON format:
{
    "message": "your conversational response",
    "extractedInfo": {
        "goal": "...",
        "triggerType": "...",
        ...
    },
    "readyToGenerate": true/false
}`

    // Initialize LLM (using env-based API key)
    const llm = new ChatOpenAI({
        modelName: 'gpt-4',
        temperature: 0.7,
        openAIApiKey: process.env.COPILOT_OPENAI_API_KEY
    })

    const messages = [
        new SystemMessage(systemPrompt),
        new HumanMessage(userMessage)
    ]

    const response = await llm.invoke(messages)

    try {
        const parsed = JSON.parse(response.content as string)
        return {
            message: parsed.message,
            extractedInfo: parsed.extractedInfo || {},
            readyToGenerate: parsed.readyToGenerate || false,
            type: parsed.readyToGenerate ? 'ready' : 'question'
        }
    } catch (error) {
        // Fallback if JSON parsing fails
        return {
            message: response.content as string,
            extractedInfo: {},
            readyToGenerate: false,
            type: 'question'
        }
    }
}

const refineWorkflow = async (state: ConversationState, userMessage: string) => {
    // Handle user requesting changes to generated workflow
    // This would involve regenerating with additional constraints

    return {
        type: 'workflow_preview',
        message: 'I\'ve updated the workflow based on your feedback.',
        workflow: state.generatedWorkflow // Updated workflow
    }
}

export default {
    analyzeAndRespond,
    refineWorkflow
}
```

---

### Phase 4: Workflow Builder with Environment Credentials (Week 3)

**File**: `packages/server/src/services/copilot/workflowBuilder.ts`

```typescript
import { getRunningExpressApp } from '../../utils/getRunningExpressApp'
import { Credential } from '../../database/entities/Credential'
import { getUniqueNodeId, initNode } from '../../utils/genericHelper'
import { cloneDeep } from 'lodash'

interface WorkflowRequirements {
    goal?: string
    triggerType?: string
    inputSource?: string
    actions?: string[]
    outputDestination?: string
    tools?: string[]
    conditions?: any[]
    schedule?: string
}

const buildWorkflow = async (requirements: WorkflowRequirements) => {
    const appServer = getRunningExpressApp()
    const nodes: any[] = []
    const edges: any[] = []
    let xPos = 100
    const yPos = 100

    // 1. Add start node
    const startNode = await createNode('startAgentflow', xPos, yPos, 'Start')
    nodes.push(startNode)
    let previousNode = startNode
    xPos += 250

    // 2. Add trigger node if scheduled
    if (requirements.triggerType === 'schedule' && requirements.schedule) {
        const scheduleNode = await createNode('scheduleAgentflow', xPos, yPos, 'Schedule')
        scheduleNode.data.inputs.cronExpression = requirements.schedule
        nodes.push(scheduleNode)
        edges.push(createEdge(previousNode, scheduleNode))
        previousNode = scheduleNode
        xPos += 250
    }

    // 3. Add input nodes based on source
    if (requirements.inputSource?.toLowerCase().includes('email')) {
        const emailNode = await createNode('emailAgentflow', xPos, yPos, 'Email Input')
        // Auto-configure with user credential (set by OAuth)
        nodes.push(emailNode)
        edges.push(createEdge(previousNode, emailNode))
        previousNode = emailNode
        xPos += 250
    }

    // 4. Add action nodes
    if (requirements.actions) {
        for (const action of requirements.actions) {
            let nodeType = mapActionToNode(action)
            if (nodeType) {
                const actionNode = await createNode(nodeType, xPos, yPos, action)

                // Auto-configure with system credentials
                await configureNodeWithSystemCredentials(actionNode)

                nodes.push(actionNode)
                edges.push(createEdge(previousNode, actionNode))
                previousNode = actionNode
                xPos += 250
            }
        }
    }

    // 5. Add tools if specified
    if (requirements.tools && requirements.tools.length > 0) {
        const toolsAgentNode = await createNode('toolAgentAgentflow', xPos, yPos, 'Tool Agent')

        // Configure tools
        const toolNodes = await getToolNodes(requirements.tools)
        toolsAgentNode.data.inputs.tools = JSON.stringify(toolNodes)

        // Auto-configure LLM with system credential
        await configureNodeWithSystemCredentials(toolsAgentNode)

        nodes.push(toolsAgentNode)
        edges.push(createEdge(previousNode, toolsAgentNode))
        previousNode = toolsAgentNode
        xPos += 250
    }

    // 6. Add output node
    if (requirements.outputDestination) {
        const outputNode = await createOutputNode(requirements.outputDestination, xPos, yPos)
        nodes.push(outputNode)
        edges.push(createEdge(previousNode, outputNode))
        xPos += 250
    }

    // 7. Add end node
    const endNode = await createNode('endAgentflow', xPos, yPos, 'End')
    nodes.push(endNode)
    edges.push(createEdge(previousNode, endNode))

    return {
        id: `workflow_${Date.now()}`,
        description: requirements.goal || 'Generated workflow',
        nodes,
        edges
    }
}

const createNode = async (nodeName: string, x: number, y: number, label: string) => {
    const appServer = getRunningExpressApp()
    const nodeData = appServer.nodesPool.componentNodes[nodeName]

    if (!nodeData) {
        throw new Error(`Node ${nodeName} not found`)
    }

    const clonedNodeData = cloneDeep(nodeData)
    const nodeId = getUniqueNodeId(clonedNodeData, [])

    const node = {
        id: nodeId,
        type: 'agentFlow',
        position: { x, y },
        data: {
            ...initNode(clonedNodeData, nodeId, true),
            label
        }
    }

    return node
}

const createEdge = (sourceNode: any, targetNode: any) => {
    return {
        source: sourceNode.id,
        sourceHandle: `${sourceNode.data.name}_${sourceNode.id}-output-${sourceNode.data.name}_${sourceNode.id}`,
        target: targetNode.id,
        targetHandle: `${targetNode.data.name}_${targetNode.id}-input-${targetNode.data.name}_${targetNode.id}`,
        type: 'agentFlow',
        id: `${sourceNode.id}-${targetNode.id}`,
        data: {}
    }
}

const configureNodeWithSystemCredentials = async (node: any) => {
    const appServer = getRunningExpressApp()

    // Check if node needs credentials
    const credentialParams = node.data.inputParams.filter((param: any) => param.type === 'credential')

    for (const credParam of credentialParams) {
        // Get system credential for this type
        const systemCredential = await appServer.AppDataSource
            .getRepository(Credential)
            .findOne({
                where: {
                    credentialName: credParam.credentialNames[0],
                    isSystemCredential: true
                }
            })

        if (systemCredential) {
            // Auto-fill with system credential
            node.data.inputs[credParam.name] = systemCredential.id
        }
    }
}

const mapActionToNode = (action: string): string | null => {
    const actionLower = action.toLowerCase()

    if (actionLower.includes('search') && actionLower.includes('web')) {
        return 'serpAPIAgentflow'
    } else if (actionLower.includes('summarize') || actionLower.includes('analyze')) {
        return 'llmAgentflow'
    } else if (actionLower.includes('send') && actionLower.includes('email')) {
        return 'emailSenderAgentflow'
    }

    return null
}

const createOutputNode = async (destination: string, x: number, y: number) => {
    const destLower = destination.toLowerCase()

    if (destLower.includes('slack')) {
        return await createNode('slackAgentflow', x, y, 'Send to Slack')
    } else if (destLower.includes('email')) {
        return await createNode('emailSenderAgentflow', x, y, 'Send Email')
    }

    // Default to end node
    return await createNode('endAgentflow', x, y, 'End')
}

const getToolNodes = async (toolNames: string[]) => {
    // Map tool names to actual tool node IDs
    const appServer = getRunningExpressApp()
    const tools: any[] = []

    for (const toolName of toolNames) {
        const toolNode = Object.values(appServer.nodesPool.componentNodes).find(
            (node: any) => node.category.includes('Tools') &&
                          node.name.toLowerCase().includes(toolName.toLowerCase())
        )

        if (toolNode) {
            tools.push(toolNode.name)
        }
    }

    return tools
}

export default {
    buildWorkflow
}
```

---

### Phase 5: System Credential Management (Week 3)

#### 5.1 Environment Configuration

**File**: `packages/server/.env.example`

```bash
# ===============================================
# System Credentials for Copilot
# ===============================================
# These API keys will be used by the Copilot to auto-configure workflows
# Users won't need to provide these keys

# LLM Providers
COPILOT_OPENAI_API_KEY=sk-...
COPILOT_ANTHROPIC_API_KEY=sk-ant-...
COPILOT_COHERE_API_KEY=...

# Search & Web Tools
COPILOT_SERP_API_KEY=...
COPILOT_GOOGLE_CUSTOM_SEARCH_API_KEY=...

# Vector Databases
COPILOT_PINECONE_API_KEY=...
COPILOT_WEAVIATE_API_KEY=...

# Other Services
COPILOT_REPLICATE_API_KEY=...

# List of credential types to initialize as system credentials
SYSTEM_CREDENTIALS=openai,anthropic,serpapi,pinecone
```

#### 5.2 Credential Service Enhancement

**File**: `packages/server/src/services/credentials/index.ts`

Add these methods to the existing credential service:

```typescript
// Add to existing CredentialService class

/**
 * Get system credential by type
 */
const getSystemCredential = async (credentialName: string): Promise<Credential | null> => {
    const appServer = getRunningExpressApp()

    const credential = await appServer.AppDataSource
        .getRepository(Credential)
        .findOne({
            where: {
                credentialName,
                isSystemCredential: true
            }
        })

    return credential
}

/**
 * Initialize system credentials from environment variables
 * Called on server startup
 */
const initializeSystemCredentials = async () => {
    const appServer = getRunningExpressApp()
    const systemCredentials = process.env.SYSTEM_CREDENTIALS?.split(',') || []

    logger.info('🔐 Initializing system credentials...')

    for (const credName of systemCredentials) {
        const envKey = `COPILOT_${credName.toUpperCase().replace('-', '_')}_API_KEY`
        const apiKey = process.env[envKey]

        if (apiKey) {
            try {
                await createOrUpdateSystemCredential(credName.trim(), apiKey)
                logger.info(`✅ System credential initialized: ${credName}`)
            } catch (error) {
                logger.error(`❌ Failed to initialize system credential ${credName}:`, error)
            }
        } else {
            logger.warn(`⚠️  No API key found for system credential: ${credName} (${envKey})`)
        }
    }

    logger.info('🔐 System credentials initialization completed')
}

/**
 * Create or update a system credential
 */
const createOrUpdateSystemCredential = async (credentialName: string, apiKey: string) => {
    const appServer = getRunningExpressApp()

    // Check if exists
    let credential = await appServer.AppDataSource
        .getRepository(Credential)
        .findOne({
            where: {
                name: `System ${credentialName}`,
                isSystemCredential: true
            }
        })

    const encryptedData = await encryptCredData(apiKey)

    if (credential) {
        // Update existing
        credential.encryptedData = encryptedData
        credential.updatedDate = new Date()
    } else {
        // Create new
        credential = new Credential()
        credential.id = uuidv4()
        credential.name = `System ${credentialName}`
        credential.credentialName = credentialName
        credential.encryptedData = encryptedData
        credential.isSystemCredential = true
    }

    await appServer.AppDataSource.getRepository(Credential).save(credential)
}

/**
 * Encrypt credential data
 */
const encryptCredData = async (data: string): Promise<string> => {
    const CryptoJS = require('crypto-js')
    const encryptionKey = process.env.FLOWISE_SECRETKEY_OVERWRITE || 'FLOWISE_SECRETKEY'
    return CryptoJS.AES.encrypt(data, encryptionKey).toString()
}

export default {
    // ... existing methods
    getSystemCredential,
    initializeSystemCredentials,
    createOrUpdateSystemCredential
}
```

#### 5.3 Initialize System Credentials on Startup

**File**: `packages/server/src/index.ts`

Add initialization in the startup sequence:

```typescript
// After database initialization and before starting server

import credentialService from './services/credentials'

// ... existing initialization code ...

// Initialize system credentials from environment
await credentialService.initializeSystemCredentials()

// ... rest of startup code ...
```

---

### Phase 6: OAuth & User Connection Handler (Week 4)

**File**: `packages/server/src/services/copilot/connectionHandler.ts`

```typescript
import { getRunningExpressApp } from '../../utils/getRunningExpressApp'
import { UserCredential } from '../../database/entities/UserCredential'
import { v4 as uuidv4 } from 'uuid'
import CryptoJS from 'crypto-js'

interface OAuthConfig {
    clientId: string
    clientSecret: string
    authUrl: string
    tokenUrl: string
    redirectUri: string
    scopes: string[]
}

const getOAuthConfig = (appName: string): OAuthConfig => {
    const baseRedirectUri = process.env.FLOWISE_BASE_URL || 'http://localhost:3000'

    const configs: Record<string, OAuthConfig> = {
        gmail: {
            clientId: process.env.GOOGLE_CLIENT_ID || '',
            clientSecret: process.env.GOOGLE_CLIENT_SECRET || '',
            authUrl: 'https://accounts.google.com/o/oauth2/v2/auth',
            tokenUrl: 'https://oauth2.googleapis.com/token',
            redirectUri: `${baseRedirectUri}/api/v1/copilot/connection/callback`,
            scopes: [
                'https://www.googleapis.com/auth/gmail.readonly',
                'https://www.googleapis.com/auth/gmail.send'
            ]
        },
        slack: {
            clientId: process.env.SLACK_CLIENT_ID || '',
            clientSecret: process.env.SLACK_CLIENT_SECRET || '',
            authUrl: 'https://slack.com/oauth/v2/authorize',
            tokenUrl: 'https://slack.com/api/oauth.v2.access',
            redirectUri: `${baseRedirectUri}/api/v1/copilot/connection/callback`,
            scopes: [
                'chat:write',
                'channels:read',
                'users:read'
            ]
        }
        // Add more OAuth configs for other services
    }

    return configs[appName.toLowerCase()] || configs['gmail']
}

const initiateConnection = async (userId: string, conversationId: string, appName: string) => {
    const config = getOAuthConfig(appName)

    const state = JSON.stringify({
        userId,
        conversationId,
        appName
    })

    const encodedState = Buffer.from(state).toString('base64')

    const params = new URLSearchParams({
        client_id: config.clientId,
        redirect_uri: config.redirectUri,
        response_type: 'code',
        scope: config.scopes.join(' '),
        state: encodedState,
        access_type: 'offline', // For Google
        prompt: 'consent' // For Google
    })

    const oauthUrl = `${config.authUrl}?${params.toString()}`

    return { oauthUrl }
}

const handleOAuthCallback = async (code: string, encodedState: string) => {
    const state = JSON.parse(Buffer.from(encodedState, 'base64').toString())
    const { userId, conversationId, appName } = state

    const config = getOAuthConfig(appName)

    // Exchange code for token
    const tokenResponse = await fetch(config.tokenUrl, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/x-www-form-urlencoded'
        },
        body: new URLSearchParams({
            code,
            client_id: config.clientId,
            client_secret: config.clientSecret,
            redirect_uri: config.redirectUri,
            grant_type: 'authorization_code'
        })
    })

    const tokens = await tokenResponse.json()

    // Store user credential
    await storeUserCredential(userId, appName, tokens)

    // Update conversation - mark connection as completed
    await markConnectionCompleted(conversationId, appName)

    return { success: true }
}

const storeUserCredential = async (userId: string, appName: string, tokens: any) => {
    const appServer = getRunningExpressApp()

    // Encrypt tokens
    const encryptionKey = process.env.FLOWISE_SECRETKEY_OVERWRITE || 'FLOWISE_SECRETKEY'
    const encryptedData = CryptoJS.AES.encrypt(
        JSON.stringify(tokens),
        encryptionKey
    ).toString()

    // Check if credential already exists
    let credential = await appServer.AppDataSource
        .getRepository(UserCredential)
        .findOne({
            where: {
                userId,
                credentialType: appName.toLowerCase()
            }
        })

    if (credential) {
        // Update existing
        credential.encryptedData = encryptedData
        credential.expiresAt = tokens.expires_in
            ? new Date(Date.now() + tokens.expires_in * 1000)
            : null
    } else {
        // Create new
        credential = new UserCredential()
        credential.id = uuidv4()
        credential.userId = userId
        credential.credentialType = appName.toLowerCase()
        credential.appName = appName
        credential.encryptedData = encryptedData
        credential.expiresAt = tokens.expires_in
            ? new Date(Date.now() + tokens.expires_in * 1000)
            : null
    }

    await appServer.AppDataSource.getRepository(UserCredential).save(credential)
}

const markConnectionCompleted = async (conversationId: string, appName: string) => {
    const appServer = getRunningExpressApp()

    const conversation = await appServer.AppDataSource
        .getRepository(CopilotConversation)
        .findOne({ where: { id: conversationId } })

    if (!conversation) return

    const state = JSON.parse(conversation.state)

    // Move from required to completed
    const connection = state.requiredConnections.find(
        (c: any) => c.appName.toLowerCase() === appName.toLowerCase()
    )

    if (connection) {
        state.completedConnections.push(connection)
        state.requiredConnections = state.requiredConnections.filter(
            (c: any) => c.appName.toLowerCase() !== appName.toLowerCase()
        )

        // If all connections completed, move to generating phase
        if (state.requiredConnections.length === 0) {
            state.phase = 'generating'
        }

        conversation.state = JSON.stringify(state)
        await appServer.AppDataSource.getRepository(CopilotConversation).save(conversation)
    }
}

const getUserCredential = async (userId: string, credentialType: string) => {
    const appServer = getRunningExpressApp()

    const credential = await appServer.AppDataSource
        .getRepository(UserCredential)
        .findOne({
            where: {
                userId,
                credentialType: credentialType.toLowerCase()
            }
        })

    if (!credential) return null

    // Decrypt
    const encryptionKey = process.env.FLOWISE_SECRETKEY_OVERWRITE || 'FLOWISE_SECRETKEY'
    const decrypted = CryptoJS.AES.decrypt(
        credential.encryptedData,
        encryptionKey
    ).toString(CryptoJS.enc.Utf8)

    return JSON.parse(decrypted)
}

export default {
    initiateConnection,
    handleOAuthCallback,
    getUserCredential
}
```

---

## Technical Specifications

### API Endpoints Summary

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/v1/copilot/conversation/start` | POST | Start new conversation |
| `/api/v1/copilot/conversation/:id/message` | POST | Send message to copilot |
| `/api/v1/copilot/connection/initiate` | POST | Start OAuth flow |
| `/api/v1/copilot/connection/callback` | GET | OAuth callback handler |
| `/api/v1/copilot/workflow/apply` | POST | Apply workflow to canvas |

### Database Schema

```sql
-- Copilot Conversations
CREATE TABLE copilot_conversation (
    id UUID PRIMARY KEY,
    userId UUID REFERENCES user(id) ON DELETE CASCADE,
    state TEXT,
    status VARCHAR(20) DEFAULT 'active',
    createdDate TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updatedDate TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Copilot Messages
CREATE TABLE copilot_message (
    id UUID PRIMARY KEY,
    conversationId UUID REFERENCES copilot_conversation(id) ON DELETE CASCADE,
    role VARCHAR(20) NOT NULL,
    content TEXT NOT NULL,
    metadata TEXT,
    createdDate TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- User-specific Credentials (OAuth)
CREATE TABLE user_credential (
    id UUID PRIMARY KEY,
    userId UUID REFERENCES user(id) ON DELETE CASCADE,
    credentialType VARCHAR(100) NOT NULL,
    appName VARCHAR(100) NOT NULL,
    encryptedData TEXT NOT NULL,
    expiresAt TIMESTAMP,
    createdDate TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Add to existing Credential table
ALTER TABLE credential ADD COLUMN isSystemCredential BOOLEAN DEFAULT FALSE;
```

### Environment Variables

```bash
# System Credentials
COPILOT_OPENAI_API_KEY=sk-...
COPILOT_ANTHROPIC_API_KEY=sk-ant-...
COPILOT_SERP_API_KEY=...
SYSTEM_CREDENTIALS=openai,anthropic,serpapi

# OAuth Configurations
GOOGLE_CLIENT_ID=...
GOOGLE_CLIENT_SECRET=...
SLACK_CLIENT_ID=...
SLACK_CLIENT_SECRET=...

# Base URL for OAuth redirects
FLOWISE_BASE_URL=https://your-domain.com
```

---

## Security & Best Practices

### 1. System Credentials Security

- ✅ Store encrypted in database
- ✅ Only accessible to copilot service
- ✅ Never expose to frontend
- ✅ Rotate regularly (manual process)
- ✅ Audit access logs

### 2. User Credentials Security

- ✅ OAuth tokens encrypted at rest
- ✅ Stored per-user basis
- ✅ Handle token expiration and refresh
- ✅ User can revoke access anytime
- ✅ GDPR compliant (deleteable)

### 3. Conversation Data

- ✅ Don't log sensitive information
- ✅ Clear completed conversations after X days
- ✅ Allow users to delete conversation history
- ✅ Encrypt sensitive extracted requirements

### 4. Rate Limiting

- ✅ Limit copilot messages per user per hour
- ✅ Prevent abuse of LLM API
- ✅ Cache common responses

---

## Testing Strategy

### 1. Unit Tests

```typescript
// Example: packages/server/test/services/copilot/conversationManager.test.ts

describe('ConversationManager', () => {
    it('should extract requirements from user message', async () => {
        const state = { extractedRequirements: {}, phase: 'gathering' }
        const message = 'I want to summarize my emails daily at 8 AM'

        const result = await conversationManager.analyzeAndRespond(state, message)

        expect(result.extractedInfo.goal).toContain('summarize')
        expect(result.extractedInfo.triggerType).toBe('schedule')
    })

    it('should determine readiness to generate', async () => {
        const state = {
            extractedRequirements: {
                goal: 'summarize emails',
                triggerType: 'schedule',
                schedule: '0 8 * * *',
                inputSource: 'email',
                outputDestination: 'slack'
            },
            phase: 'gathering'
        }

        const result = await conversationManager.analyzeAndRespond(state, 'yes')

        expect(result.readyToGenerate).toBe(true)
    })
})
```

### 2. Integration Tests

```typescript
// Example: packages/server/test/routes/copilot.test.ts

describe('Copilot API', () => {
    it('should start conversation', async () => {
        const response = await request(app)
            .post('/api/v1/copilot/conversation/start')
            .set('Authorization', `Bearer ${testToken}`)
            .expect(200)

        expect(response.body.conversationId).toBeDefined()
        expect(response.body.welcomeMessage).toBeDefined()
    })

    it('should process message and ask question', async () => {
        const conversationId = await createTestConversation()

        const response = await request(app)
            .post(`/api/v1/copilot/conversation/${conversationId}/message`)
            .set('Authorization', `Bearer ${testToken}`)
            .send({ message: 'I want to build a workflow' })
            .expect(200)

        expect(response.body.type).toBe('question')
        expect(response.body.message).toBeDefined()
    })
})
```

### 3. E2E Tests (Cypress)

```typescript
// Example: packages/server/cypress/e2e/copilot.cy.js

describe('Copilot Workflow Creation', () => {
    it('should create workflow via conversation', () => {
        // Login
        cy.login()

        // Navigate to agentcanvas
        cy.visit('/v2/agentcanvas')

        // Open copilot
        cy.get('[aria-label="copilot"]').click()

        // Send message
        cy.get('textarea[placeholder="Type your message..."]')
            .type('Create a workflow that summarizes my emails daily')
        cy.get('button[aria-label="send"]').click()

        // Wait for response
        cy.contains('What email service do you use').should('be.visible')

        // Reply
        cy.get('textarea').type('Gmail')
        cy.get('button[aria-label="send"]').click()

        // ... continue conversation ...

        // Should show workflow preview
        cy.contains('Workflow Preview').should('be.visible')

        // Apply workflow
        cy.contains('Apply to Canvas').click()

        // Verify nodes on canvas
        cy.get('.react-flow__node').should('have.length.gt', 3)
    })
})
```

---

## Timeline & Milestones

### Week 1: UI Foundation
- ✅ Canvas layout modification
- ✅ Copilot panel component
- ✅ Chat interface components
- ✅ Message rendering
- ✅ Connection & workflow cards

**Deliverable**: Functional UI with mock data

### Week 2: Backend Foundation
- ✅ Database entities & migrations
- ✅ API routes setup
- ✅ Controllers implementation
- ✅ Basic conversation service

**Deliverable**: Working API endpoints

### Week 3: Conversation Engine
- ✅ LLM integration for intent analysis
- ✅ Requirement extraction logic
- ✅ Workflow builder service
- ✅ System credential management
- ✅ Auto-configuration logic

**Deliverable**: End-to-end conversation to workflow generation

### Week 4: OAuth & Connections
- ✅ OAuth flow implementation
- ✅ User credential storage
- ✅ Connection handler
- ✅ Integration with workflow builder

**Deliverable**: Full OAuth support for Gmail, Slack, etc.

### Week 5: Testing & Polish
- ✅ Unit tests
- ✅ Integration tests
- ✅ E2E tests
- ✅ Bug fixes
- ✅ UX improvements

**Deliverable**: Stable, tested feature

### Week 6: Documentation & Deployment
- ✅ Admin documentation (setting up system credentials)
- ✅ User guide
- ✅ API documentation
- ✅ Deployment guide
- ✅ Production deployment

**Deliverable**: Production-ready feature

---

## Key Differences from Current Generator

| Feature | Current Generator | New Copilot |
|---------|------------------|-------------|
| **Interaction** | One-shot prompt | Multi-turn conversation |
| **API Keys** | User provides every time | Admin configures once in .env |
| **User Connections** | Not supported | OAuth for Gmail, Slack, etc. |
| **Guidance** | Minimal | Step-by-step questions |
| **Preview** | Direct application | Preview before applying |
| **Requirements** | All at once | Iterative clarification |
| **Error Handling** | Fail silently | Conversational retry |
| **UX** | Hidden dialog | Always accessible panel |
| **Refinement** | Not possible | Can ask for changes |

---

## Example Conversation Flows

### Example 1: Email Summarization

```
User: I want to summarize my emails and send me a daily digest

Copilot: Great! I'll help you create that workflow. A few questions:
1. Which email service do you use - Gmail, Outlook, or another?

User: Gmail

Copilot: Perfect! For Gmail, I'll need you to connect your Google account.
2. What time would you like to receive your daily digest?

User: 8 AM every day

Copilot: Got it!
3. Where would you like to receive the digest - email, Slack, or both?

User: Send it to my Slack

Copilot: Excellent! Let me connect to your accounts:

[Connection Card: Connect to Gmail]
[Connection Card: Connect to Slack]

Once connected, I'll generate your workflow.

*User clicks and completes OAuth*

Copilot: Great! Both accounts connected. Here's your workflow:

[Workflow Preview Card showing:
- Schedule node (daily 8 AM)
- Gmail node (fetch unread emails)
- AI Summarizer node (using our API key ✓)
- Slack node (send message)
]

The AI summarizer will use our built-in API key, so you don't need to provide one!

Should I apply this to your canvas?

User: Yes!

Copilot: ✅ Workflow applied! You can now customize any node or test it.
```

### Example 2: Web Research Agent

```
User: Create an agent that searches the web and creates reports

Copilot: I'll help you build that! Questions:
1. What topics should it research?

User: AI news and developments

Copilot: 2. How often should it run the research?

User: Weekly on Mondays

Copilot: 3. Where should the report be sent?

User: Email it to me

Copilot: Perfect! For this workflow, I'll use:
- Web search (using our built-in SERP API key ✓)
- AI summarizer (using our built-in OpenAI key ✓)
- Email sender (needs your email connection)

[Connection Card: Connect Email Account]

Ready to build once you connect your email.

*User connects email*

Copilot: ✅ Here's your AI research agent:

[Workflow Preview showing:
- Schedule (Weekly Monday 9 AM)
- Web Search Tool
- LLM Agent (summarize & create report)
- Email Sender
]

All API keys are pre-configured! Shall I apply it?

User: Yes

Copilot: ✅ Applied! Your AI research agent is ready to go.
```

---

## Future Enhancements

### Phase 2 Features (Post-Launch)

1. **Voice Input**: Allow voice commands via Web Speech API
2. **Workflow Templates Library**: Suggest pre-built workflows
3. **Learning from Usage**: Improve suggestions based on popular patterns
4. **Multi-language Support**: Support for non-English conversations
5. **Advanced Logic Builder**: Handle complex conditions conversationally
6. **Workflow Debugging Assistant**: Help debug existing workflows
7. **Natural Language Testing**: Test workflows by describing scenarios
8. **Collaboration**: Share conversations with team members
9. **Export Conversations**: Download conversation history
10. **Mobile Optimization**: Responsive copilot panel for tablets

---

## Deployment Checklist

### Pre-Deployment
- [ ] All environment variables configured
- [ ] System credentials added to .env
- [ ] OAuth apps registered (Google, Slack, etc.)
- [ ] Database migrations run
- [ ] Tests passing
- [ ] Security audit completed

### Deployment
- [ ] Deploy backend changes
- [ ] Run database migrations
- [ ] Deploy frontend changes
- [ ] Initialize system credentials
- [ ] Verify OAuth redirects work

### Post-Deployment
- [ ] Monitor error logs
- [ ] Check LLM API usage
- [ ] Verify OAuth flows
- [ ] Test with real users
- [ ] Gather feedback

---

## Success Metrics

### Adoption Metrics
- Number of conversations started per day
- Conversion rate (conversations → applied workflows)
- Average messages per conversation
- User retention (return usage)

### Quality Metrics
- Workflow generation success rate
- User satisfaction (feedback)
- Time to create workflow (copilot vs manual)
- Number of workflow refinements requested

### Technical Metrics
- API response time
- LLM token usage
- Error rate
- OAuth completion rate

---

## Conclusion

This implementation plan provides a comprehensive roadmap for building a Lindy.ai-style conversational copilot for Flowise that:

✅ **Is Technically Feasible** - Builds on existing Flowise architecture
✅ **Solves Key Problems** - Environment credentials + conversational UX
✅ **Scales Well** - Designed for production use
✅ **Enhances UX** - Much better than current one-shot generator
✅ **Maintains Security** - Proper OAuth and encryption

The phased approach allows for iterative development and testing, with clear milestones and deliverables at each stage.

**Total Estimated Timeline**: 6 weeks for full implementation

**Next Steps**: Begin with Phase 1 (UI Layout) to establish the foundation and get early visual feedback.

---

## Questions or Need Clarification?

This plan covers the full implementation. If you need:
- More detailed code for specific components
- Clarification on any section
- Help with a particular phase
- Alternative approaches

Feel free to ask!
