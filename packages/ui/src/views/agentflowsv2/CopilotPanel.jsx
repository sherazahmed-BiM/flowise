import { useState, useEffect } from 'react'
import { Box, Typography, IconButton, Divider, Paper } from '@mui/material'
import { useTheme } from '@mui/material/styles'
import { IconX, IconRobot } from '@tabler/icons-react'
import CopilotChat from '@/components/copilot/CopilotChat'
import copilotApi from '@/api/copilot'

const CopilotPanel = ({ width, onClose, reactFlowInstance, chatflowId, onWorkflowApplied }) => {
    const theme = useTheme()
    const [conversationId, setConversationId] = useState(null)
    const [isLoading, setIsLoading] = useState(true)

    useEffect(() => {
        initializeConversation()
    }, [])

    const initializeConversation = async () => {
        try {
            setIsLoading(true)
            const response = await copilotApi.startConversation()
            setConversationId(response.data.conversationId)
        } catch (error) {
            console.error('Failed to initialize conversation:', error)
        } finally {
            setIsLoading(false)
        }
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
                    <IconRobot size={24} color='white' />
                    <Typography variant='h5' sx={{ color: 'white', fontWeight: 600 }}>
                        Copilot
                    </Typography>
                </Box>
                <IconButton onClick={onClose} size='small' sx={{ color: 'white' }}>
                    <IconX />
                </IconButton>
            </Box>

            <Divider />

            {/* Chat Area */}
            <Box sx={{ flex: 1, overflow: 'hidden' }}>
                {isLoading ? (
                    <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%' }}>
                        <Typography>Initializing Copilot...</Typography>
                    </Box>
                ) : conversationId ? (
                    <CopilotChat
                        conversationId={conversationId}
                        reactFlowInstance={reactFlowInstance}
                        onWorkflowApplied={onWorkflowApplied}
                    />
                ) : (
                    <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%', p: 2 }}>
                        <Typography color='error'>Failed to initialize conversation. Please try again.</Typography>
                    </Box>
                )}
            </Box>
        </Paper>
    )
}

export default CopilotPanel
