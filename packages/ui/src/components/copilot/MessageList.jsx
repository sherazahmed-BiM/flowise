import { Box } from '@mui/material'
import PerfectScrollbar from 'react-perfect-scrollbar'
import { useTheme } from '@mui/material/styles'
import CopilotMessage from './CopilotMessage'
import ConnectionRequestCard from './ConnectionRequestCard'
import WorkflowPreviewCard from './WorkflowPreviewCard'
import TypingIndicator from './TypingIndicator'

const MessageList = ({ messages, isTyping, pendingConnections, workflowPreview, onConnect, onApplyWorkflow }) => {
    const theme = useTheme()

    return (
        <Box sx={{ flex: 1, overflow: 'hidden' }}>
            <PerfectScrollbar>
                <Box sx={{ p: 2, display: 'flex', flexDirection: 'column', gap: 2 }}>
                    {messages.map((message) => (
                        <CopilotMessage key={message.id} message={message} />
                    ))}

                    {pendingConnections && pendingConnections.length > 0 && (
                        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                            {pendingConnections.map((connection, idx) => (
                                <ConnectionRequestCard key={idx} connection={connection} onConnect={onConnect} />
                            ))}
                        </Box>
                    )}

                    {workflowPreview && <WorkflowPreviewCard workflow={workflowPreview} onApply={onApplyWorkflow} />}

                    {isTyping && <TypingIndicator />}
                </Box>
            </PerfectScrollbar>
        </Box>
    )
}

export default MessageList
