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
                    bgcolor: isUser ? theme.palette.primary.main : 'transparent',
                    background: isUser ? undefined : 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                    width: 32,
                    height: 32
                }}
            >
                {isUser ? <IconUser size={20} /> : <IconRobot size={20} />}
            </Avatar>

            <Box
                sx={{
                    maxWidth: '75%',
                    bgcolor: isUser ? theme.palette.primary.light : theme.palette.background.default,
                    color: isUser ? theme.palette.primary.contrastText : theme.palette.text.primary,
                    p: 1.5,
                    borderRadius: 2,
                    boxShadow: 1
                }}
            >
                <ReactMarkdown>{message.content}</ReactMarkdown>
                <Typography
                    variant='caption'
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
