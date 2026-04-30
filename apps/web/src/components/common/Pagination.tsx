import React from 'react';
import {
  Box,
  Typography,
  Pagination as MuiPagination,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  SelectChangeEvent,
} from '@mui/material';

interface PaginationProps {
  // Data
  totalItems: number;
  currentPage: number;
  itemsPerPage: number;

  // Actions
  onPageChange: (page: number) => void;
  onItemsPerPageChange: (itemsPerPage: number) => void;

  // Options
  itemsPerPageOptions?: number[];
  showItemsPerPageSelector?: boolean;
  showResultsInfo?: boolean;

  // Labels
  itemLabel?: string; // e.g., "งาน", "รายการ", "ห้อง"
  resultsInfoTemplate?: (start: number, end: number, total: number, itemLabel: string) => string;
}

const Pagination: React.FC<PaginationProps> = ({
  totalItems,
  currentPage,
  itemsPerPage,
  onPageChange,
  onItemsPerPageChange,
  itemsPerPageOptions = [10, 20, 50, 100],
  showItemsPerPageSelector = true,
  showResultsInfo = true,
  itemLabel = 'รายการ',
  resultsInfoTemplate = (start, end, total, label) =>
    `แสดงผล ${start}-${end} จาก ${total} ${label}`,
}) => {
  const totalPages = Math.ceil(totalItems / itemsPerPage);
  const startItem = totalItems === 0 ? 0 : (currentPage - 1) * itemsPerPage + 1;
  const endItem = Math.min(currentPage * itemsPerPage, totalItems);

  const handlePageChange = (_: React.ChangeEvent<unknown>, page: number) => {
    onPageChange(page);
  };

  const handleItemsPerPageChange = (event: SelectChangeEvent<number>) => {
    const newItemsPerPage = event.target.value as number;
    onItemsPerPageChange(newItemsPerPage);

    // Reset to page 1 when changing items per page
    onPageChange(1);
  };

  // Don't render pagination if there's only one page and no items per page selector
  if (totalPages <= 1 && !showItemsPerPageSelector) {
    return null;
  }

  return (
    <Box
      sx={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: 2,
        mt: 2,
        pt: 2,
        borderTop: '1px solid',
        borderColor: 'divider',
      }}
    >
      {/* Results Info */}
      {showResultsInfo && (
        <Typography variant="body2" color="text.secondary">
          {resultsInfoTemplate(startItem, endItem, totalItems, itemLabel)}
        </Typography>
      )}

      {/* Pagination Controls */}
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
        {/* Items Per Page Selector */}
        {showItemsPerPageSelector && totalItems > Math.min(...itemsPerPageOptions) && (
          <FormControl size="small" sx={{ minWidth: 120 }}>
            <InputLabel>รายการต่อหน้า</InputLabel>
            <Select
              value={itemsPerPage}
              label="รายการต่อหน้า"
              onChange={handleItemsPerPageChange}
            >
              {itemsPerPageOptions.map((option) => (
                <MenuItem key={option} value={option}>
                  {option}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        )}

        {/* Page Navigation */}
        {totalPages > 1 && (
          <MuiPagination
            count={totalPages}
            page={currentPage}
            onChange={handlePageChange}
            color="primary"
            shape="rounded"
            showFirstButton
            showLastButton
            siblingCount={1}
            boundaryCount={1}
          />
        )}
      </Box>
    </Box>
  );
};

export default Pagination;