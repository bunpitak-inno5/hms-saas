import { FC, KeyboardEvent } from 'react';
import { Button, Dialog, DialogActions, DialogContent, DialogTitle, Typography } from '@mui/material';

interface DialogConfirmProps {
  open: boolean;
  type?: "success" | "error" | "warning";
  title?: string;
  message?: string;
  action?: "create" | "edit" | "delete" | "refund";
  onClose?: () => void;
  onSubmit: () => void;
}

const DialogConfirm: FC<DialogConfirmProps> = (props) => {

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Enter') {
      props.onSubmit();
      event.preventDefault();
    }
  };

  return (
    <Dialog open={props.open} fullWidth maxWidth={'xs'}
      disablePortal={false}
      onKeyDown={handleKeyDown}>
      <DialogTitle>{props.title ? props.title : (props.action === "create" ? "บันทึกข้อมูล" : (props.action === "edit" ? "แก้ไขข้อมูล" : (props.action === "refund" ? "คืนเงิน" : "ลบข้อมูล")))}</DialogTitle>
      <DialogContent >
        <Typography >{props.message ? props.message : (props.action === "create" ? "คุณต้องการบันทึกข้อมูลนี้หรือไม่?" : (props.action === "edit" ? "คุณต้องการแก้ไขข้อมูลนี้หรือไม่?" : "คุณต้องการลบข้อมูลนี้หรือไม่?"))}</Typography>
      </DialogContent>
      <DialogActions>
        {props.onClose && <Button variant="text" onClick={() => props.onClose ? props.onClose() : undefined}>ยกเลิก</Button>}
        {/* comment: add disabled = !props.open to fix create double issue */}
        <Button variant="contained" color={props.type ? (props.type === "success" ? "primary" : (props.type === "error" ? "error" : "warning")) : (props.action === "create" ? "primary" : (props.action === "edit" ? "primary" : "error"))} disabled={!props.open} onClick={() => props.onSubmit()}>ยืนยัน</Button>
      </DialogActions>
    </Dialog>
  );
};

export default DialogConfirm;
