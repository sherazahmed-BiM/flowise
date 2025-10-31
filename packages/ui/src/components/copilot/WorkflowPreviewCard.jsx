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
                    <Typography variant='h6'>Workflow Preview</Typography>
                </Box>

                <Typography variant='body2' sx={{ mb: 2 }}>
                    {workflow.description || 'Your workflow is ready!'}
                </Typography>

                <Box sx={{ mb: 2 }}>
                    <Typography variant='subtitle2' sx={{ mb: 1 }}>
                        Nodes ({workflow.nodes?.length || 0}):
                    </Typography>
                    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                        {workflow.nodes?.map((node, idx) => (
                            <Chip
                                key={idx}
                                label={node.data?.label || node.data?.name || `Node ${idx + 1}`}
                                size='small'
                                variant='outlined'
                            />
                        ))}
                    </Box>
                </Box>

                <Button
                    fullWidth
                    variant='contained'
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
