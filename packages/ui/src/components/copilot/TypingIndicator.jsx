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
                <Box className='typing-indicator'>
                    <span></span>
                    <span></span>
                    <span></span>
                </Box>
            </Box>
        </Box>
    )
}

export default TypingIndicator
