import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/DeleteOutlined';
import EditIcon from '@mui/icons-material/Edit';
import SaveIcon from '@mui/icons-material/Save';
import { Card, Dialog, DialogActions, DialogContent, DialogContentText, DialogTitle, IconButton } from '@mui/material';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import {
  DataGrid,
  GridActionsCellItem,
  GridColDef,
  GridEventListener,
  GridRowEditStopReasons,
  GridRowId,
  GridRowModel,
  GridRowModes,
  GridRowModesModel,
  GridRowsProp,
  GridSlotProps,
  GridToolbarContainer,
} from '@mui/x-data-grid';
import * as React from 'react';

import { toast } from 'react-toastify';

import { Iconify } from '../Iconify';

declare module '@mui/x-data-grid' {
  interface ToolbarPropsOverrides {
    setRows: (newRows: (oldRows: GridRowsProp) => GridRowsProp) => void;
    setRowModesModel: (newModel: (oldModel: GridRowModesModel) => GridRowModesModel) => void;
    refreshData: () => void;
    readOnly: boolean;
  }
}

function EditToolbar(props: GridSlotProps['toolbar']) {
  const { setRows, setRowModesModel, refreshData, readOnly } = props;

  const handleAddRow = () => {
    setRows((oldRows) => [...oldRows, { id: 'temp', isNew: true }]);
    setRowModesModel((oldModel) => ({
      ...oldModel,
      temp: { mode: GridRowModes.Edit, fieldToFocus: 'accountId' },
    }));
  };

  return (
    <GridToolbarContainer>
      {!readOnly && (
        <Button color="primary" startIcon={<AddIcon />} onClick={handleAddRow}>
          Add record
        </Button>
      )}

      <Box sx={{ flexGrow: 1 }} />

      <IconButton onClick={refreshData}>
        <Iconify icon="fa:refresh" />
      </IconButton>
    </GridToolbarContainer>
  );
}

export default function GenericGrid(props: {
  initialRows: Array<any>;
  deleteRecord: any;
  insertOrUpdateRecord: any;
  createRecord: any;
  loadData: any;
  activeCollection: string;
  dynamicColumns: Array<GridColDef>;
  refreshPage: any;
  readOnly?: boolean;
  /** Hides rows that fail it. A row being added is always shown. */
  rowFilter?: (row: any) => boolean;
}) {
  const [rows, setRows] = React.useState<Array<any>>(props.initialRows);
  const [rowModesModel, setRowModesModel] = React.useState<GridRowModesModel>({});
  const [pendingDelete, setPendingDelete] = React.useState<any | null>(null);
  const [deleting, setDeleting] = React.useState(false);

  const handleRowEditStop: GridEventListener<'rowEditStop'> = (params, event) => {
    if (params.reason === GridRowEditStopReasons.rowFocusOut) {
      event.defaultMuiPrevented = true;
    }
  };

  const handleEditClick = (id: GridRowId) => () => {
    setRowModesModel({ ...rowModesModel, [id]: { mode: GridRowModes.Edit } });
  };

  const handleSaveClick = (id: GridRowId) => () => {
    setRowModesModel({ ...rowModesModel, [id]: { mode: GridRowModes.View } });
  };

  const handleDeleteClick = (row: any) => () => setPendingDelete(row);

  const confirmDelete = async (): Promise<void> => {
    const row = pendingDelete;
    if (!row) return;
    setDeleting(true);
    try {
      const deleteResult = await props.deleteRecord(row.id);

      if (deleteResult) {
        setRows(rows.filter((x) => x.id !== row.id));
      }

      toast.success('Record deleted successfully');
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setDeleting(false);
      setPendingDelete(null);
      // Reload either way, so a refused delete never leaves a stale row behind.
      props.loadData();
    }
  };

  const deleteTempRecord = () => {
    setRows(rows.filter((x) => x.id !== 'temp'));
  };

  const handleCancelClick = (id: GridRowId) => () => {
    setRowModesModel({
      ...rowModesModel,
      [id]: { mode: GridRowModes.View, ignoreModifications: true },
    });

    const editedRow = rows.find((row) => row.id === id);
    if (editedRow!.isNew) {
      setRows(rows.filter((row) => row.id !== id));
    }
  };

  const processRowUpdate = async (newRow: GridRowModel) => {
    const updatedRow = { ...newRow, isNew: false };
    setRows(rows.map((row) => (row.id === newRow.id ? updatedRow : row)));

    const temp = { ...rowModesModel };
    setRowModesModel(temp);

    try {
      if (newRow.isNew) {
        const { id: _tempId, isNew: _isNew, ...record } = newRow;
        deleteTempRecord();
        await props.createRecord(record);
        toast.success('Record created');
      } else {
        const { isNew: _isNew, ...record } = newRow;
        await props.insertOrUpdateRecord(record);
        toast.success('Record updated');
      }
    } catch (err: any) {
      toast.error(err.message || 'Failed to save record');
    }

    await props.refreshPage();

    return updatedRow;
  };

  const handleRowModesModelChange = (newRowModesModel: GridRowModesModel) => {
    setRowModesModel(newRowModesModel);
  };

  const columns: GridColDef[] = [
    ...props.dynamicColumns,
    {
      field: 'actions',
      type: 'actions',
      headerName: 'Actions',
      align: 'right',
      headerAlign: 'right',
      cellClassName: 'actions',
      width: 100,
      getActions: (row) => {
        const isInEditMode = rowModesModel[row.id]?.mode === GridRowModes.Edit;

        if (isInEditMode) {
          return [
            <GridActionsCellItem icon={<SaveIcon />} label="Save" key={row.id} onClick={handleSaveClick(row.id)} />,
            <GridActionsCellItem
              icon={<Iconify icon="fa:close" />}
              key={row.id}
              label="Cancel"
              className="textPrimary"
              onClick={handleCancelClick(row.id)}
              color="inherit"
            />,
          ];
        }

        return [
          ...(props.readOnly
            ? []
            : [
                <GridActionsCellItem
                  key={row.id}
                  icon={<EditIcon />}
                  label="Edit"
                  className="textPrimary"
                  onClick={handleEditClick(row.id)}
                  color="inherit"
                />,
              ]),
          <GridActionsCellItem
            key={row.id}
            icon={<DeleteIcon />}
            label="Delete"
            onClick={handleDeleteClick(row)}
            color="inherit"
          />,
        ];
      },
    },
  ];

  return (
    <Box
      sx={{
        height: 500,
        width: '100%',
        '& .actions': {
          color: 'text.secondary',
        },
        '& .textPrimary': {
          color: 'text.primary',
        },
      }}
    >
      <Card variant="outlined" sx={{ background: 'transparent', height: '80vh' }}>
        <DataGrid
          rows={props.rowFilter ? rows.filter((row) => row.isNew || props.rowFilter?.(row)) : rows}
          localeText={{
            noRowsLabel: rows.length && props.rowFilter ? 'No records match these filters' : 'No records yet',
          }}
          columns={columns}
          editMode="row"
          rowModesModel={rowModesModel}
          onRowModesModelChange={handleRowModesModelChange}
          onRowEditStop={handleRowEditStop}
          processRowUpdate={processRowUpdate}
          showToolbar
          slots={{
            toolbar: EditToolbar,
          }}
          slotProps={{
            toolbar: {
              setRows: setRows as any,
              setRowModesModel,
              refreshData: props.loadData,
              readOnly: !!props.readOnly,
            },
          }}
        />
      </Card>

      <Dialog open={!!pendingDelete} onClose={() => !deleting && setPendingDelete(null)}>
        <DialogTitle>Delete record</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Delete this {props.activeCollection === 'transactions' ? 'transaction' : 'record'}
            {pendingDelete?.symbol ? ` (${pendingDelete.symbol})` : ''}?
            {props.activeCollection === 'transactions' &&
              ' A buy or sell is undone on its holding and its cash is put back; one whose shares have moved on since is refused.'}{' '}
            This can't be undone.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setPendingDelete(null)} disabled={deleting}>
            Cancel
          </Button>
          <Button onClick={confirmDelete} color="error" variant="contained" disabled={deleting}>
            {deleting ? 'Deleting…' : 'Delete'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
