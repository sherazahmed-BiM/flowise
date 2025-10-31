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
                    <Typography variant='h6'>Connect to {connection.appName}</Typography>
                </Box>
                <Typography variant='body2' sx={{ mb: 2, color: theme.palette.text.secondary }}>
                    {connection.reason}
                </Typography>
                <Button
                    fullWidth
                    variant='contained'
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
