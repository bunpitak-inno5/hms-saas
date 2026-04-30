import { useState } from 'react';
import {
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    Button,
    List,
    ListItem,
    ListItemButton,
    ListItemText,
    ListItemIcon,
    Checkbox,
    Typography,
    Box,
    TextField,
    InputAdornment,
} from '@mui/material';
import {
    Search as SearchIcon,
    Hotel as HotelIcon,
} from '@mui/icons-material';
import type { RoomWithDetails } from '@/stores';

interface AddCheckoutDialogProps {
    open: boolean;
    onClose: () => void;
    onConfirm: (roomIds: string[]) => void;
    occupiedRooms: RoomWithDetails[];
}

export function AddCheckoutDialog({
    open,
    onClose,
    onConfirm,
    occupiedRooms,
}: AddCheckoutDialogProps) {
    const [selectedRoomIds, setSelectedRoomIds] = useState<string[]>([]);
    const [searchQuery, setSearchQuery] = useState('');

    const handleToggle = (roomId: string) => {
        setSelectedRoomIds((prev) =>
            prev.includes(roomId)
                ? prev.filter((id) => id !== roomId)
                : [...prev, roomId]
        );
    };

    const handleConfirm = () => {
        if (selectedRoomIds.length > 0) {
            onConfirm(selectedRoomIds);
            setSelectedRoomIds([]);
            setSearchQuery('');
        }
    };

    const handleClose = () => {
        setSelectedRoomIds([]);
        setSearchQuery('');
        onClose();
    };

    // Filter rooms by search query
    const filteredRooms = occupiedRooms.filter((room) =>
        room.number.toLowerCase().includes(searchQuery.toLowerCase()) ||
        room.currentGuest?.name.toLowerCase().includes(searchQuery.toLowerCase())
    );

    return (
        <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
            <DialogTitle>
                <Box display="flex" alignItems="center" gap={1}>
                    <HotelIcon color="primary" />
                    <Typography variant="h6" fontWeight={600}>
                        เลือกห้องที่ต้องการเช็คเอาท์
                    </Typography>
                </Box>
            </DialogTitle>

            <DialogContent>
                {/* Search */}
                <TextField
                    fullWidth
                    placeholder="ค้นหาห้อง หรือชื่อแขก..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    InputProps={{
                        startAdornment: (
                            <InputAdornment position="start">
                                <SearchIcon />
                            </InputAdornment>
                        ),
                    }}
                    sx={{ mb: 2 }}
                />

                {/* Room List */}
                {filteredRooms.length === 0 ? (
                    <Box textAlign="center" py={4}>
                        <Typography variant="body2" color="text.secondary">
                            {searchQuery ? 'ไม่พบห้องที่ค้นหา' : 'ไม่มีห้องที่มีแขกพักอยู่'}
                        </Typography>
                    </Box>
                ) : (
                    <List sx={{ maxHeight: 400, overflow: 'auto' }}>
                        {filteredRooms.map((room) => (
                            <ListItem key={room.id} disablePadding>
                                <ListItemButton
                                    onClick={() => handleToggle(room.id)}
                                    dense
                                >
                                    <ListItemIcon>
                                        <Checkbox
                                            edge="start"
                                            checked={selectedRoomIds.includes(room.id)}
                                            tabIndex={-1}
                                            disableRipple
                                        />
                                    </ListItemIcon>
                                    <ListItemText
                                        primary={
                                            <Typography variant="body1" fontWeight={600}>
                                                ห้อง {room.number}
                                            </Typography>
                                        }
                                        secondary={
                                            <>
                                                <Typography component="span" variant="body2" color="text.secondary" display="block">
                                                    แขก: {room.currentGuest?.name || '-'}
                                                </Typography>
                                                <Typography component="span" variant="caption" color="text.secondary" display="block">
                                                    {room.roomType?.name} • ชั้น {room.floor}
                                                </Typography>
                                            </>
                                        }
                                    />
                                </ListItemButton>
                            </ListItem>
                        ))}
                    </List>
                )}

                {/* Selected count */}
                {selectedRoomIds.length > 0 && (
                    <Box mt={2}>
                        <Typography variant="body2" color="primary">
                            เลือกแล้ว {selectedRoomIds.length} ห้อง
                        </Typography>
                    </Box>
                )}
            </DialogContent>

            <DialogActions>
                <Button onClick={handleClose}>ยกเลิก</Button>
                <Button
                    variant="contained"
                    onClick={handleConfirm}
                    disabled={selectedRoomIds.length === 0}
                >
                    เพิ่มห้องเช็คเอาท์
                </Button>
            </DialogActions>
        </Dialog>
    );
}
