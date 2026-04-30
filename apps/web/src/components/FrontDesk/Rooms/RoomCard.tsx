import React from 'react';
import {
    Card,
    CardContent,
    CardActions,
    Typography,
    Box,
    Avatar,
    IconButton,
    Menu,
    MenuItem,
    Tooltip,
    alpha,
} from '@mui/material';
import {
    Hotel,
    Person,
    Login as LoginIcon,
    Logout as LogoutIcon,
    CalendarToday as CalendarTodayIcon,
    CleaningServices as CleaningServicesIcon,
    Build as BuildIcon,
    SwapHoriz as SwapHorizIcon,
    Edit as EditIcon,
    Delete as DeleteIcon,
    EditCalendar as EditDocumentIcon
} from '@mui/icons-material';
import { observer } from 'mobx-react-lite';
import { getStatusColor, getStatusText, getUIRoomStatus } from '@/constants/FrontDesk/roomStatus';
import type { GridSize, QuickActionType } from '@/stores/roomManagementStore';
import type { RoomWithDetails } from '@/stores/roomsStore';
import { housekeepingStore } from '@/stores';
import { maintenanceTasksStore, MaintenanceTaskStatus } from '@/stores';
import AcUnitIcon from '@mui/icons-material/AcUnit';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import { CheckoutCountdown } from '@/components/common/CheckoutCountdown';


interface RoomCardProps {
    room: RoomWithDetails;
    gridSize: GridSize;
    quickActions: QuickActionType[];
    onRoomClick: (room: RoomWithDetails) => void;
    onActionClick: (action: QuickActionType, room: RoomWithDetails) => void;
}

const RoomCard: React.FC<RoomCardProps> = ({
    room,
    gridSize,
    quickActions,
    onRoomClick,
    onActionClick
}) => {
    const [anchorEl, setAnchorEl] = React.useState<null | HTMLElement>(null);

    const handleMenuOpen = (event: React.MouseEvent<HTMLElement>) => {
        event.stopPropagation();
        setAnchorEl(event.currentTarget);
    };

    const handleMenuClose = (event?: React.MouseEvent) => {
        if (event) {
            event.stopPropagation();
        }
        setAnchorEl(null);
    };

    const handleActionClick = (action: QuickActionType, event: React.MouseEvent) => {
        event.stopPropagation();
        handleMenuClose();
        onActionClick(action, room);
    };

    const getActionIcon = (iconName: string) => {
        switch (iconName) {
            case 'AcUnitIcon': return <AcUnitIcon fontSize="small" />;
            case 'Login': return <LoginIcon fontSize="small" />;
            case 'EditDocument': return <EditDocumentIcon fontSize="small" />;
            case 'Logout': return <LogoutIcon fontSize="small" />;
            case 'CalendarToday': return <CalendarTodayIcon fontSize="small" />;
            case 'CleaningServices': return <CleaningServicesIcon fontSize="small" />;
            case 'Build': return <BuildIcon fontSize="small" />;
            case 'SwapHoriz': return <SwapHorizIcon fontSize="small" />;
            case 'Edit': return <EditIcon fontSize="small" />;
            case 'Delete': return <DeleteIcon fontSize="small" />;
            default: return <MoreVertIcon fontSize="small" />;
        }
    };

    const uiStatus = getUIRoomStatus(room);
    let statusColor = getStatusColor(uiStatus);
    let statusText = getStatusText(uiStatus);

    // Check for active maintenance task first (higher priority)
    const activeMaintenanceTask = Array.from(maintenanceTasksStore.tasks.values()).find(
        task => task.roomId === room.id &&
            (task.status === MaintenanceTaskStatus.PENDING || task.status === MaintenanceTaskStatus.IN_PROGRESS)
    );

    // If there's an active maintenance task, always show maintenance status
    if (activeMaintenanceTask) {
        statusColor = getStatusColor('maintenance'); // Maintenance color
        if (uiStatus === 'occupied') {
            statusText = 'มีแขก + ซ่อมบำรุง';
        } else {
            statusText = 'ซ่อมบำรุง';
        }
    } else {
        // Check if room has active housekeeping task (lower priority than maintenance)
        const activeTask = housekeepingStore.getActiveTaskByRoomId(room.id);

        // Add housekeeping status based on task status
        if (activeTask) {
            if (activeTask.status === 'pending') {
                // Task created but not started yet
                statusColor = getStatusColor('pending_cleaning'); // Orange color
                if (uiStatus === 'occupied') {
                    // Only occupied rooms show combined status
                    statusText = 'มีแขก + รอทำความสะอาด';
                } else if (uiStatus === 'vacant' || uiStatus !== 'pending_cleaning') {
                    // All other rooms show only cleaning status
                    statusText = 'รอทำความสะอาด';
                }
            } else if (activeTask.status === 'in_progress') {
                // Task is being worked on
                statusColor = getStatusColor('cleaning'); // Purple color
                if (uiStatus === 'occupied') {
                    // Only occupied rooms show combined status
                    statusText = 'มีแขก + กำลังทำความสะอาด';
                } else if (uiStatus === 'vacant' || uiStatus !== 'cleaning') {
                    // All other rooms show only cleaning status
                    statusText = 'กำลังทำความสะอาด';
                }
            }
        }
    }

    const availableActions = quickActions.filter(action => !action.condition || action.condition(room));
    const isXSmall = gridSize === 'xsmall';

    // Card dimensions based on grid size
    const getCardDimensions = () => {
        switch (gridSize) {
            case 'xsmall':
                return {
                    minHeight: '100px',
                    padding: '8px',
                    avatarSize: 28,
                    titleSize: 'h6',
                    subtitleSize: 'body2',
                    showDetails: false,
                    showStatusChip: true
                };
            case 'small':
                return {
                    minHeight: '150px',  // ขนาดปานกลาง ไม่ใหญ่ไม่เล็ก
                    padding: '14px',     // padding พอเหมาะ
                    avatarSize: 32,      // avatar ขนาดกลาง
                    titleSize: 'h6',
                    subtitleSize: 'body2',
                    showDetails: false,
                    showStatusChip: true
                };
            case 'large':
                return {
                    minHeight: '220px',
                    padding: '20px',
                    avatarSize: 48,
                    titleSize: 'h5',
                    subtitleSize: 'body2',
                    showDetails: true,
                    showStatusChip: true
                };
            default: // medium
                return {
                    minHeight: '175px',
                    padding: '16px',
                    avatarSize: 38,
                    titleSize: 'h6',
                    subtitleSize: 'body2',
                    showDetails: true,
                    showStatusChip: true
                };
        }
    };

    const cardStyle = getCardDimensions();
    const isSmall = gridSize === 'small';
    const isXSmallOrSmall = isXSmall || isSmall;

    // Status display implemented as a minimal colored dot + label (or dot-only on small)

    return (
        <Card
            sx={{
                position: 'relative',
                height: cardStyle.minHeight,
                cursor: 'pointer',
                bgcolor: 'background.paper',
                border: '1px solid',
                borderColor: 'divider',
                borderRadius: 2,
                transition: 'all 0.12s ease-in-out',
                overflow: 'hidden',
                boxShadow: 'none',
                display: 'flex',
                flexDirection: 'column',
                '&:hover': {
                    borderColor: 'primary.main',
                    boxShadow: (theme) => theme.palette.mode === 'dark'
                        ? '0 2px 8px rgba(0,0,0,0.3)'
                        : '0 2px 8px rgba(0,0,0,0.08)'
                }
            }}
            onClick={() => onRoomClick(room)}
        >
            <CardContent sx={{
                p: cardStyle.padding,
                pb: 0,
                position: 'relative',
                flex: '1 1 auto',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'flex-start',
                background: 'transparent',
                overflow: 'visible',
                minHeight: 0
            }}>

                {/* Status indicator - มุมบนขวา (position absolute) */}
                <Box sx={{
                    position: 'absolute',
                    top: isXSmallOrSmall ? 10 : 12,
                    right: isXSmallOrSmall ? 10 : 12,
                    zIndex: 2,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 0.75,
                    maxWidth: 'calc(100% - 20px)' // ให้พื้นที่เต็มๆ แต่ไม่เกิน card
                }}>
                    {/* Warm Air badge */}
                    {room.isReady && (
                        isXSmall ? (
                            <Tooltip title="วอร์มแอร์" arrow>
                                <Box sx={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    width: 20,
                                    height: 20,
                                    borderRadius: '50%',
                                    bgcolor: (theme) => theme.palette.mode === 'dark'
                                        ? alpha('#5fdbebff', 0.2)
                                        : alpha('#5fdbebff', 0.15),
                                    border: '1px solid',
                                    borderColor: alpha('#5fdbebff', 0.3),
                                    boxShadow: `0 0 0 2px ${alpha('#5fdbebff', 0.08)}`,
                                    flexShrink: 0
                                }}>
                                    <AcUnitIcon
                                        sx={{
                                            fontSize: '0.75rem',
                                            color: '#5fdbebff'
                                        }}
                                    />
                                </Box>
                            </Tooltip>
                        ) : (
                            <Box sx={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 0.5,
                                bgcolor: (theme) => theme.palette.mode === 'dark'
                                    ? alpha('#5fdbebff', 0.2)
                                    : alpha('#5fdbebff', 0.15),
                                px: 0.9,
                                py: 0.25,
                                borderRadius: 1,
                                border: '1px solid',
                                borderColor: alpha('#5fdbebff', 0.3),
                                boxShadow: `0 0 0 2px ${alpha('#5fdbebff', 0.08)}`,
                                flexShrink: 0
                            }}>
                                <AcUnitIcon
                                    sx={{
                                        fontSize: isSmall ? '0.9rem' : '0.95rem',
                                        color: '#5fdbebff'
                                    }}
                                />
                                <Typography
                                    variant="caption"
                                    sx={{
                                        color: '#5fdbebff',
                                        fontWeight: 600,
                                        fontSize: isSmall ? '0.7rem' : '0.72rem',
                                        lineHeight: 1
                                    }}
                                >
                                    วอร์มแอร์
                                </Typography>
                            </Box>
                        )
                    )}

                    {/* Status badge */}
                    {isXSmall ? (
                        <Tooltip title={statusText} arrow>
                            <Box sx={{
                                width: 12,
                                height: 12,
                                borderRadius: '50%',
                                bgcolor: statusColor,
                                boxShadow: `0 0 0 2px ${alpha(statusColor, 0.12)}`,
                                border: `1px solid ${alpha(statusColor, 0.18)}`
                            }} />
                        </Tooltip>
                    ) : (
                        <Box sx={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: isSmall ? 0.75 : 1,
                            bgcolor: (theme) => theme.palette.mode === 'dark'
                                ? alpha(statusColor, 0.15)
                                : alpha(statusColor, 0.06),
                            px: isSmall ? 0.9 : 1,
                            py: isSmall ? 0.2 : 0.25,
                            borderRadius: 1,
                            border: `1px solid ${alpha(statusColor, 0.25)}`,
                            flexShrink: 0
                        }}>
                            <Box sx={{
                                width: isSmall ? 11 : 12,
                                height: isSmall ? 11 : 12,
                                borderRadius: '50%',
                                bgcolor: statusColor,
                                boxShadow: `0 0 0 ${isSmall ? 1.5 : 2}px ${alpha(statusColor, 0.08)}`,
                                flexShrink: 0
                            }} />
                            <Typography
                                variant="caption"
                                sx={{
                                    color: statusColor,
                                    fontWeight: 600,
                                    fontSize: isSmall ? '0.72rem' : undefined,
                                    overflow: 'hidden',
                                    textOverflow: 'ellipsis'
                                }}
                            >
                                {statusText}
                            </Typography>
                        </Box>
                    )}
                </Box>

                {/* Main Content - Room Info (มีพื้นที่เต็มๆ ไม่ชนกับ status และ action) */}
                <Box sx={{
                    display: 'flex',
                    alignItems: isXSmall ? 'center' : 'flex-start',
                    justifyContent: isXSmall ? 'center' : 'flex-start',
                    mb: 1,
                    mt: gridSize === 'large' ? 1 : (isXSmallOrSmall ? 3 : 2.5), // medium ลดลงจาก 3.5 เป็น 2.5
                    pt: 0,
                    textAlign: isXSmall ? 'center' : 'left',
                    // ลดพื้นที่สำหรับ status badge ให้น้อยลง เพื่อให้แสดงข้อมูลได้มากขึ้น
                    pr: isXSmall ? 2 : isSmall ? 4 : 5, // ลดลงจาก 7, 8
                    width: '100%'
                }}>
                    {gridSize !== 'xsmall' && (
                        <Avatar
                            sx={{
                                bgcolor: (theme) => theme.palette.mode === 'dark'
                                    ? alpha(statusColor, 0.2)
                                    : alpha(statusColor, 0.1),
                                color: statusColor,
                                width: cardStyle.avatarSize,
                                height: cardStyle.avatarSize,
                                mr: isXSmallOrSmall ? 1 : 1.5,
                                flexShrink: 0
                            }}
                        >
                            <Hotel fontSize={isXSmallOrSmall ? 'small' : 'medium'} />
                        </Avatar>
                    )}

                    <Box sx={{
                        flex: 1,
                        minWidth: 0,
                        width: '100%',
                        maxWidth: '100%'
                    }}>
                        <Box sx={{ display: 'flex', alignItems: isXSmall ? 'center' : 'flex-start', justifyContent: isXSmall ? 'center' : 'flex-start', gap: 1 }}>
                            <Typography
                                variant={cardStyle.titleSize === 'h5' ? 'h5' : 'h6'}
                                fontWeight="bold"
                                color="text.primary"
                                sx={{
                                    fontSize: isXSmallOrSmall ? '0.95rem' : undefined,
                                    textAlign: isXSmall ? 'center' : undefined,
                                    maxWidth: '100%',
                                    wordBreak: 'break-word'
                                }}
                            >
                                {room.number}
                            </Typography>
                        </Box>
                        {!isXSmall && (
                            isSmall ? (
                                <Box sx={{ mt: 0.25, maxWidth: '100%' }}>
                                    <Typography
                                        variant="body2"
                                        color="text.secondary"
                                        sx={{
                                            fontSize: '0.75rem',
                                            wordBreak: 'break-word'
                                        }}
                                    >
                                        ชั้น {room.floor}
                                    </Typography>
                                    <Typography
                                        variant="body2"
                                        color="text.secondary"
                                        sx={{
                                            fontSize: '0.75rem',
                                            mt: 0.25,
                                            wordBreak: 'break-word'
                                        }}
                                    >
                                        {room.roomType?.name || 'ไม่ทราบประเภท'}
                                    </Typography>
                                </Box>
                            ) : (
                                <Typography
                                    variant="body2"
                                    color="text.secondary"
                                    sx={{
                                        mt: 0.25,
                                        fontSize: isXSmallOrSmall ? '0.75rem' : undefined,
                                        lineHeight: isXSmallOrSmall ? 1.2 : undefined,
                                        maxWidth: '100%',
                                        wordBreak: 'break-word'
                                    }}
                                >
                                    {`ชั้น ${room.floor} • ${room.roomType?.name || 'ไม่ทราบประเภท'}`}
                                </Typography>
                            )
                        )}
                    </Box>
                </Box>

                {/* Guest Info - มีพื้นที่เต็มๆ */}
                {cardStyle.showDetails && room.currentGuest && (
                    <Box sx={{
                        display: 'flex',
                        alignItems: 'center',
                        mt: 'auto',
                        mb: 0.5,
                        p: 1,
                        bgcolor: (theme) => theme.palette.mode === 'dark'
                            ? 'rgba(255, 255, 255, 0.05)'
                            : 'grey.50',
                        borderRadius: 1.5,
                        border: '1px solid',
                        borderColor: (theme) => theme.palette.mode === 'dark'
                            ? 'rgba(255, 255, 255, 0.08)'
                            : 'grey.200',
                        width: '100%',
                        overflow: 'hidden'
                    }}>
                        <Person fontSize="small" sx={{ color: statusColor, mr: 1, flexShrink: 0 }} />
                        <Typography
                            variant="body2"
                            color="text.primary"
                            fontWeight="500"
                            noWrap
                            sx={{ flex: 1, fontSize: '0.875rem' }}
                        >
                            {room.currentGuest.name}
                        </Typography>
                    </Box>
                )}

                {/* Actions Menu */}
                <Menu
                    anchorEl={anchorEl}
                    open={Boolean(anchorEl)}
                    onClose={() => handleMenuClose()}
                    onClick={(e) => e.stopPropagation()}
                    PaperProps={{
                        sx: {
                            mt: 1,
                            minWidth: 180,
                            borderRadius: 2,
                            boxShadow: (theme) => theme.palette.mode === 'dark'
                                ? '0 6px 18px rgba(0, 0, 0, 0.4)'
                                : '0 6px 18px rgba(15, 23, 42, 0.08)',
                            border: '1px solid',
                            borderColor: 'divider',
                            zIndex: 1200,
                            bgcolor: 'background.paper',
                            '& .MuiMenuItem-root': {
                                fontSize: '0.875rem',
                                py: 1.5,
                                px: 2,
                                borderRadius: 1,
                                mx: 0.5,
                                my: 0.25,
                                '&:hover': {
                                    bgcolor: 'action.hover'
                                }
                            }
                        }
                    }}
                    anchorOrigin={{
                        vertical: 'bottom',
                        horizontal: 'right',
                    }}
                    transformOrigin={{
                        vertical: 'top',
                        horizontal: 'right',
                    }}
                >
                    {availableActions.map((action) => {
                        // ถ้า color เป็น hex color string ให้ใช้เลย, ถ้าเป็น semantic color ให้แปลงเป็น theme color
                        const isHexColor = action.color?.startsWith('#');
                        const textColor = isHexColor
                            ? action.color
                            : action.color === 'error' ? 'error.main' :
                                action.color === 'success' ? 'success.main' :
                                    action.color === 'warning' ? 'warning.main' :
                                        action.color === 'info' ? 'info.main' :
                                            action.color === 'primary' ? 'primary.main' : 'text.primary';

                        return (
                            <MenuItem
                                key={action.id}
                                onClick={(e) => handleActionClick(action, e)}
                                sx={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: 1.5,
                                    color: textColor
                                }}
                            >
                                <Box sx={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    color: 'inherit'
                                }}>
                                    {getActionIcon(action.icon)}
                                </Box>
                                {action.label}
                            </MenuItem>
                        );
                    })}
                </Menu>
            </CardContent>

            {/* Card Actions Footer */}
            {availableActions.length > 0 && (
                <CardActions
                    sx={{
                        px: isXSmall ? 1 : cardStyle.padding,
                        py: isXSmall ? 0.75 : (isSmall ? 1 : 1.5),
                        borderColor: 'divider',
                        justifyContent: 'flex-end',
                        gap: 0.75
                    }}
                >
                    {/* Checkout Countdown - แสดงเฉพาะ medium/large */}
                    {!isXSmallOrSmall && room.currentGuest?.checkoutTime && room.currentGuest?.billingType === 'temporary' && (
                        <Box sx={{ mr: 'auto', minWidth: 0, overflow: 'hidden' }}>
                            <CheckoutCountdown
                                checkoutDateTime={new Date(room.currentGuest.checkoutTime)}
                                inline
                                gridSize={gridSize}
                            />
                        </Box>
                    )}

                    {/* Quick actions menu (includes checkin/checkout inside) */}
                    {availableActions.length > 0 && (
                        <Tooltip title="ตัวเลือก">
                            <IconButton
                                size="small"
                                onClick={handleMenuOpen}
                                sx={{
                                    bgcolor: (theme) => theme.palette.mode === 'dark'
                                        ? 'rgba(255, 255, 255, 0.05)'
                                        : 'background.paper',
                                    color: 'text.primary',
                                    width: isXSmall ? 28 : (isSmall ? 32 : 36),
                                    height: isXSmall ? 28 : (isSmall ? 32 : 36),
                                    borderRadius: 1.5,
                                    '&:hover': {
                                        bgcolor: (theme) => theme.palette.action.hover,
                                        borderColor: 'primary.main',
                                        transform: 'translateY(-1px)'
                                    },
                                    '& .MuiSvgIcon-root': {
                                        fontSize: isXSmall ? '0.9rem' : (isSmall ? '0.95rem' : '1.05rem')
                                    }
                                }}
                            >
                                <MoreVertIcon />
                            </IconButton>
                        </Tooltip>
                    )}
                </CardActions>
            )}
        </Card>
    );
};

const ObservedRoomCard = observer(RoomCard);
export default ObservedRoomCard;