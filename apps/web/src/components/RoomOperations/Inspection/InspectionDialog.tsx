import { useState, useEffect } from 'react';
import { observer } from 'mobx-react-lite';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Box,
  Typography,
  TextField,
  Stack,
  IconButton,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Checkbox,
  FormControlLabel,
  Autocomplete,
  Divider,
  useMediaQuery,
} from '@mui/material';
import { useTheme } from '@mui/material/styles';
import Grid2 from '@mui/material/Grid2';
import {
  Add as AddIcon,
  Remove as RemoveIcon,
  Delete as DeleteIcon,
  Close as CloseIcon,
  Warning as WarningIcon,
  LocalBar as MinibarIcon,
  CheckCircle as CheckIcon,
} from '@mui/icons-material';
import type { DamageItem, MinibarItem, InspectionTask } from '@/stores/inspectionStore';
import { damageItemsStore, productsStore } from '@/stores';
import { damageItemsService } from '@/features/Settings/Services/damageItemsService';
import { productsService } from '@/features/Settings/Services/productsService';

interface DamageCondition {
  itemId: string;
  itemName: string;
  defaultPrice: number;
  isGood: boolean; // true = ปกติ, false = เสียหาย
  quantity: number;
  notes: string;
  linkedProductId?: string;
  isStockItem?: boolean;
  stockQuantity?: number;
}

interface InspectionDialogProps {
  open: boolean;
  task: InspectionTask | null;
  onClose: () => void;
  onComplete: (
    taskId: string,
    damageItems: DamageItem[],
    minibarItems: MinibarItem[],
    notes: string
  ) => void;
}

export const InspectionDialog = observer(function InspectionDialog({
  open,
  task,
  onClose,
  onComplete,
}: InspectionDialogProps) {
  const theme = useTheme();
  const isNarrowScreen = useMediaQuery(theme.breakpoints.down('sm'));
  const [damageConditions, setDamageConditions] = useState<DamageCondition[]>([]);
  const [minibarItems, setMinibarItems] = useState<MinibarItem[]>([]);
  const [notes, setNotes] = useState('');

  // Minibar form state
  const [selectedProduct, setSelectedProduct] = useState<typeof productsStore.products[0] | null>(null);
  const [minibarQty, setMinibarQty] = useState(1);

  // Load master data and initialize damage conditions
  useEffect(() => {
    if (open) {
      const loadData = async () => {
        try {

          const [damageItemsRes, productsRes] = await Promise.all([
            damageItemsService.getAll({ take: 1000 }),
            productsService.getAll({ isAll: true }),
          ]);

          damageItemsStore.setDamageItems(damageItemsRes.data);
          productsStore.setProducts(productsRes.data);


          // Initialize damage conditions (always start fresh - no draft)
          const conditions: DamageCondition[] = damageItemsStore.damageItems.map(item => {
            const linkedProduct = item.productId ? productsStore.products.find(p => p.id === item.productId) : undefined;
            return {
              itemId: item.id,
              itemName: item.name,
              defaultPrice: item.defaultChargePrice || 0,
              isGood: true,
              quantity: 1,
              notes: '',
              linkedProductId: item.productId,
              isStockItem: linkedProduct?.isStockItem,
              stockQuantity: linkedProduct?.stockQuantity,
            };
          });
          setDamageConditions(conditions);
        } catch (error) {
          console.error('❌ Error loading master data:', error);
        }
      };

      loadData();
    } else {
      // Clear state when closing dialog
      setDamageConditions([]);
      setMinibarItems([]);
      setNotes('');
      setSelectedProduct(null);
      setMinibarQty(1);
    }
  }, [open]);

  const handleConditionChange = (itemId: string, isGood: boolean) => {
    setDamageConditions(prev =>
      prev.map(condition =>
        condition.itemId === itemId
          ? { ...condition, isGood, quantity: isGood ? 1 : (condition.quantity || 1) }
          : condition
      )
    );
  };

  const handleQuantityChange = (itemId: string, nextQuantity: number) => {
    const quantity = Math.max(1, Math.floor(Number(nextQuantity) || 1));
    setDamageConditions(prev =>
      prev.map(condition =>
        condition.itemId === itemId
          ? { ...condition, quantity }
          : condition
      )
    );
  };

  const handleNotesChange = (itemId: string, notes: string) => {
    setDamageConditions(prev =>
      prev.map(condition =>
        condition.itemId === itemId
          ? { ...condition, notes }
          : condition
      )
    );
  };

  const handleAddMinibar = () => {
    if (!selectedProduct || minibarQty <= 0) return;

    // Check stock
    if (selectedProduct.isStockItem && minibarQty > selectedProduct.stockQuantity) {
      alert(`สินค้าไม่พอ (คงเหลือ ${selectedProduct.stockQuantity} ชิ้น)`);
      return;
    }

    const newItem: MinibarItem = {
      id: `minibar-${Date.now()}`,
      productId: selectedProduct.id,
      productName: selectedProduct.name,
      quantity: minibarQty,
      unitPrice: selectedProduct.price || 0,
      total: minibarQty * (selectedProduct.price || 0),
    };

    setMinibarItems([...minibarItems, newItem]);

    // Reset form
    setSelectedProduct(null);
    setMinibarQty(1);
  };

  const handleRemoveMinibar = (id: string) => {
    setMinibarItems(minibarItems.filter(item => item.id !== id));
  };

  const handleComplete = () => {
    if (!task) return;

    // แปลง damage conditions เป็น DamageItem[] (เฉพาะของที่เสียหาย)
    const damageItems: DamageItem[] = damageConditions
      .filter(condition => !condition.isGood)
      .map(condition => ({
        id: `damage-${Date.now()}-${condition.itemId}`,
        damageItemMasterId: condition.itemId,
        name: condition.itemName,
        description: condition.notes || `${condition.itemName} - เสียหาย`,
        quantity: Math.max(1, condition.quantity || 1),
        repairCost: condition.defaultPrice,
        photos: [],
      }));

    onComplete(task.id, damageItems, minibarItems, notes);

    // Reset state
    setDamageConditions([]);
    setMinibarItems([]);
    setNotes('');
  };

  const damagedItems = damageConditions.filter(item => !item.isGood);
  const goodItems = damageConditions.filter(item => item.isGood);
  const totalDamageCost = damagedItems.reduce(
    (sum, item) => sum + (Number(item.defaultPrice) * Math.max(1, item.quantity || 1)),
    0
  );
  const totalMinibarCost = minibarItems.reduce((sum, item) => sum + Number(item.total), 0);
  const grandTotal = totalDamageCost + totalMinibarCost;

  if (!task) return null;

  const productOptions = productsStore.products.filter(p => p.type === 'Minibar' || p.type === 'Service');

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="lg"
      fullWidth
      PaperProps={{
        sx: isNarrowScreen
          ? {
            borderRadius: 2,
            height: 'calc(100dvh - 24px)',
            maxHeight: 'calc(100dvh - 24px)',
            m: 1.5,
            width: 'calc(100% - 24px)',
          }
          : { height: '90vh' }
      }}
    >
      <DialogTitle sx={isNarrowScreen ? { pb: 1, px: 2, pt: 2 } : undefined}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 2 }}>
          <Box>
            <Typography variant="h6" fontWeight={600}>
              ตรวจห้อง {task.room.number}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              แขก: {task.guestName}
            </Typography>
          </Box>
          <IconButton onClick={onClose} size="small">
            <CloseIcon />
          </IconButton>
        </Box>
      </DialogTitle>

      <DialogContent
        dividers={!isNarrowScreen}
        sx={isNarrowScreen ? { px: 2, py: 1 } : { p: 3 }}
      >
        <Stack spacing={{ xs: 2, md: 3 }}>
          {/* Damage Condition Checklist */}
          <Paper elevation={0} sx={{ p: 2.5, border: '1px solid', borderColor: 'divider', borderRadius: 2 }}>
            <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 2 }}>
              <CheckIcon color="success" />
              <Typography variant="subtitle1" fontWeight={600}>
                ตรวจสอบสภาพของในห้อง
              </Typography>
            </Stack>

            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              โปรดตรวจสอบสภาพของแต่ละชิ้นในห้อง หากของชิ้นใดอยู่ในสภาพดีให้ติ๊กถูก หากเสียหายจะคิดค่าเสียหายเต็มราคา
            </Typography>

            <TableContainer
              component={Paper}
              elevation={0}
              sx={{
                border: '1px solid',
                borderColor: 'divider',
                mb: 2,
                overflowX: 'auto',
                WebkitOverflowScrolling: 'touch',
              }}
            >
              <Table size="small" sx={{ minWidth: { xs: 900, md: 'unset' } }}>
                <TableHead>
                  <TableRow>
                    <TableCell sx={{ whiteSpace: { xs: 'nowrap', md: 'normal' } }}>รายการของ</TableCell>
                    <TableCell align="center" width={120} sx={{ whiteSpace: { xs: 'nowrap', md: 'normal' } }}>สภาพ</TableCell>
                    <TableCell align="center" width={120} sx={{ whiteSpace: { xs: 'nowrap', md: 'normal' } }}>จำนวน</TableCell>
                    <TableCell align="right" width={120} sx={{ whiteSpace: { xs: 'nowrap', md: 'normal' } }}>ค่าเสียหาย</TableCell>
                    <TableCell width={250} sx={{ whiteSpace: { xs: 'nowrap', md: 'normal' } }}>หมายเหตุ</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {damageConditions.map((condition) => (
                    <TableRow key={condition.itemId} hover>
                      <TableCell>
                        <Typography variant="body2" fontWeight={500}>
                          {condition.itemName}
                        </Typography>
                        <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
                          <Typography variant="caption" color="text.secondary">
                            ราคา: ฿{condition.defaultPrice.toLocaleString()}
                          </Typography>
                          {condition.stockQuantity !== undefined && (
                            <Typography variant="caption" color={condition.stockQuantity > 0 ? "success.main" : "error.main"}>
                              (สต็อก: {condition.stockQuantity})
                            </Typography>
                          )}
                        </Box>
                      </TableCell>

                      <TableCell align="center">
                        <FormControlLabel
                          control={
                            <Checkbox
                              checked={condition.isGood}
                              onChange={(e) => handleConditionChange(condition.itemId, e.target.checked)}
                              color="success"
                            />
                          }
                          label={condition.isGood ? "ปกติ" : "เสียหาย"}
                        />
                      </TableCell>

                      <TableCell align="center">
                        <Stack direction="row" spacing={0.5} alignItems="center" justifyContent="center">
                          <IconButton
                            size="small"
                            onClick={() => handleQuantityChange(condition.itemId, (condition.quantity || 1) - 1)}
                            disabled={condition.isGood || (condition.quantity || 1) <= 1}
                          >
                            <RemoveIcon fontSize="small" />
                          </IconButton>
                          <Typography variant="body2" fontWeight={600} sx={{ minWidth: 24, textAlign: 'center' }}>
                            {condition.isGood ? '-' : (condition.quantity || 1)}
                          </Typography>
                          <IconButton
                            size="small"
                            onClick={() => handleQuantityChange(condition.itemId, (condition.quantity || 1) + 1)}
                            disabled={condition.isGood}
                          >
                            <AddIcon fontSize="small" />
                          </IconButton>
                        </Stack>
                      </TableCell>

                      <TableCell align="right">
                        <Typography
                          variant="body2"
                          fontWeight={600}
                          color={!condition.isGood ? 'error.main' : 'text.secondary'}
                        >
                          ฿{!condition.isGood
                            ? (Number(condition.defaultPrice) * Math.max(1, condition.quantity || 1)).toLocaleString()
                            : '0'}
                        </Typography>
                      </TableCell>

                      <TableCell>
                        <TextField
                          value={condition.notes}
                          onChange={(e) => handleNotesChange(condition.itemId, e.target.value)}
                          placeholder="หมายเหตุเพิ่มเติม..."
                          size="small"
                          fullWidth
                          multiline
                          rows={1}
                          disabled={condition.isGood}
                        />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>

            {/* Damage Summary */}
            <Paper elevation={0} sx={{ p: 2, border: '1px solid', borderColor: 'divider', borderRadius: 2 }}>
              <Typography variant="subtitle2" fontWeight={600} sx={{ mb: 1 }}>
                สรุปผลการตรวจสอบ:
              </Typography>
              <Box
                sx={{
                  display: 'grid',
                  gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, 1fr)' },
                  gap: { xs: 1, sm: 3 },
                  alignItems: 'center',
                }}
              >
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, minWidth: 0 }}>
                  <CheckIcon sx={{ color: 'success.main', fontSize: 20 }} />
                  <Typography variant="body2" sx={{ minWidth: 0 }}>
                    รายการปกติ: <strong>{goodItems.length} รายการ</strong>
                  </Typography>
                </Box>

                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, minWidth: 0 }}>
                  <WarningIcon sx={{ color: 'error.main', fontSize: 20 }} />
                  <Typography variant="body2" sx={{ minWidth: 0 }}>
                    รายการเสียหาย: <strong>{damagedItems.length} รายการ</strong>
                  </Typography>
                </Box>

                <Box
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 1,
                    justifyContent: { xs: 'flex-start', sm: 'flex-end' },
                    gridColumn: { xs: 'auto', sm: 'auto' },
                  }}
                >
                  <Typography
                    variant="body1"
                    color="error.main"
                    fontWeight={800}
                    sx={{ fontSize: { xs: '1rem', sm: '1rem' } }}
                  >
                    ค่าเสียหายรวม: ฿{totalDamageCost.toLocaleString()}
                  </Typography>
                </Box>
              </Box>
            </Paper>
          </Paper>

          <Divider />

          {/* Minibar Section */}
          <Box>
            <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 2 }}>
              <MinibarIcon color="primary" />
              <Typography variant="subtitle1" fontWeight={600}>
                มินิบาร์
              </Typography>
            </Stack>

            <Grid2 container spacing={2}>
              <Grid2 size={{ xs: 12, md: 6 }}>
                <Paper elevation={0} sx={{ p: 2, border: '1px solid', borderColor: 'divider', borderRadius: 2 }}>
                  <Typography variant="subtitle2" fontWeight={600} sx={{ mb: 2 }}>
                    เพิ่มมินิบาร์ที่ใช้ไป
                  </Typography>

                  <Stack spacing={2}>
                    <Autocomplete
                      size="small"
                      options={productOptions}
                      getOptionLabel={(option) => option?.name}
                      value={selectedProduct}
                      onChange={(_, value) => setSelectedProduct(value)}
                      renderInput={(params) => (
                        <TextField {...params} label="เลือกสินค้า" />
                      )}
                      renderOption={(props, option) => (
                        <li {...props}>
                          <Box sx={{ width: '100%' }}>
                            <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                              <Typography variant="body2" fontWeight={500}>
                                {option.name}
                              </Typography>
                              {option.isStockItem && (
                                <Typography variant="caption" color={option.stockQuantity > 0 ? "success.main" : "error.main"}>
                                  (คงเหลือ: {option.stockQuantity})
                                </Typography>
                              )}
                            </Box>
                            <Typography variant="caption" color="text.secondary">
                              ราคา: ฿{option.price?.toLocaleString() || 0}
                            </Typography>
                          </Box>
                        </li>
                      )}
                    />

                    <Stack direction="row" spacing={2} alignItems="flex-end">
                      <TextField
                        size="small"
                        label="จำนวน"
                        type="number"
                        value={minibarQty}
                        onChange={(e) => setMinibarQty(Number(e.target.value))}
                        sx={{ width: 100 }}
                        InputProps={{
                          inputProps: { min: 1 }
                        }}
                      />
                      {selectedProduct && (
                        <TextField
                          size="small"
                          label="ราคารวม"
                          value={`฿${(minibarQty * (selectedProduct.price || 0)).toLocaleString()}`}
                          InputProps={{
                            readOnly: true,
                          }}
                          sx={{ flex: 1 }}
                        />
                      )}
                      <Button
                        variant="contained"
                        startIcon={<AddIcon />}
                        onClick={handleAddMinibar}
                        disabled={!selectedProduct}
                        sx={{ borderRadius: 2 }}
                      >
                        เพิ่ม
                      </Button>
                    </Stack>
                  </Stack>
                </Paper>
              </Grid2>

              <Grid2 size={{ xs: 12, md: 6 }}>
                <Box>
                  <Typography variant="subtitle2" fontWeight={600} gutterBottom sx={{ mb: 1 }}>
                    รายการมินิบาร์ ({minibarItems.length})
                  </Typography>
                  {minibarItems.length === 0 ? (
                    <Paper elevation={0} sx={{ p: 3, textAlign: 'center', border: '1px dashed', borderColor: 'divider' }}>
                      <Typography variant="body2" color="text.secondary">
                        ยังไม่มีรายการมินิบาร์
                      </Typography>
                    </Paper>
                  ) : (
                    <TableContainer component={Paper} elevation={0} sx={{ border: '1px solid', borderColor: 'divider' }}>
                      <Table size="small">
                        <TableHead>
                          <TableRow>
                            <TableCell>สินค้า</TableCell>
                            <TableCell align="center" width={60}>จำนวน</TableCell>
                            <TableCell align="right" width={80}>รวม</TableCell>
                            <TableCell align="center" width={50}></TableCell>
                          </TableRow>
                        </TableHead>
                        <TableBody>
                          {minibarItems.map((item) => (
                            <TableRow key={item.id} hover>
                              <TableCell>
                                <Typography variant="body2" fontWeight={500}>
                                  {item.productName}
                                </Typography>
                              </TableCell>
                              <TableCell align="center">{item.quantity}</TableCell>
                              <TableCell align="right">
                                <Typography variant="body2" fontWeight={600} color="primary">
                                  ฿{item.total.toLocaleString()}
                                </Typography>
                              </TableCell>
                              <TableCell align="center">
                                <IconButton size="small" color="error" onClick={() => handleRemoveMinibar(item.id)}>
                                  <DeleteIcon fontSize="small" />
                                </IconButton>
                              </TableCell>
                            </TableRow>
                          ))}
                          <TableRow>
                            <TableCell colSpan={2} align="right">
                              <Typography variant="body2" fontWeight={600}>รวมมินิบาร์</Typography>
                            </TableCell>
                            <TableCell align="right">
                              <Typography component={'div'} variant="body1" fontWeight={700} color="primary">
                                ฿{totalMinibarCost.toLocaleString()}
                              </Typography>
                            </TableCell>
                            <TableCell />
                          </TableRow>
                        </TableBody>
                      </Table>
                    </TableContainer>
                  )}
                </Box>
              </Grid2>
            </Grid2>
          </Box>

          <Divider />

          {/* Grand Total */}
          {(damagedItems.length > 0 || minibarItems.length > 0) && (
            <Paper elevation={0} sx={{
              p: { xs: 1.5, sm: 2.5 },
              border: '1px solid',
              borderColor: 'divider',
              borderRadius: 2
            }}>
              <Box
                sx={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: { xs: 'flex-start', sm: 'center' },
                  flexDirection: { xs: 'column', sm: 'row' },
                  gap: { xs: 0.5, sm: 2 },
                }}
              >
                <Typography variant="h6" fontWeight={600} sx={{ fontSize: { xs: '1rem', sm: '1.25rem' } }}>
                  รวมค่าใช้จ่ายเพิ่มเติมทั้งหมด
                </Typography>
                <Typography
                  variant="h5"
                  fontWeight={800}
                  sx={{ fontSize: { xs: '1.25rem', sm: '1.5rem' }, color: 'error.main' }}
                >
                  ฿{grandTotal.toLocaleString()}
                </Typography>
              </Box>
            </Paper>
          )}

          {/* Bottom Section */}
          <Paper elevation={0} sx={{ p: 2.5, border: '1px solid', borderColor: 'divider', borderRadius: 2 }}>
            <Stack spacing={2}>
              <TextField
                label="หมายเหตุ"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                multiline
                rows={2}
                fullWidth
                placeholder="บันทึกข้อมูลเพิ่มเติม..."
              />
            </Stack>
          </Paper>
        </Stack>
      </DialogContent>

      <DialogActions
        sx={
          isNarrowScreen
            ? { px: 2, pb: 'max(16px, env(safe-area-inset-bottom))', pt: 1 }
            : { p: 2.5, gap: 1 }
        }
      >
        {isNarrowScreen ? (
          <Stack spacing={1} sx={{ width: '100%' }}>
            <Button variant="contained" onClick={handleComplete} fullWidth sx={{ minHeight: 44 }}>
              ยืนยันผลการตรวจ
            </Button>
            <Button variant="outlined" onClick={onClose} fullWidth sx={{ minHeight: 44 }}>
              ยกเลิก
            </Button>
          </Stack>
        ) : (
          <>
            <Button onClick={onClose} color="inherit" sx={{ borderRadius: 2 }}>
              ยกเลิก
            </Button>
            <Button
              variant="contained"
              size="large"
              onClick={handleComplete}
              sx={{ borderRadius: 2, px: 4 }}
            >
              ยืนยันผลการตรวจ
            </Button>
          </>
        )}
      </DialogActions>
    </Dialog>
  );
});
