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
                    placeholder='Type your message...'
                    disabled={disabled}
                    variant='outlined'
                    size='small'
                />
                <IconButton
                    color='primary'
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
