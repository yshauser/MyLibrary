import React, { useState, useMemo, useRef, useEffect } from 'react';
import { toShortDanacode } from '../../utils/danacode';
import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TableSortLabel,
  TablePagination,
  Paper,
  TextField,
  Box,
  Chip,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  IconButton,
  Tooltip,
  Collapse,
  Typography,
  InputAdornment,
  Stack,
  Badge,
  Button,
  Avatar,
  Dialog,
  DialogContent,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import type { SelectChangeEvent } from '@mui/material';
import {
  Search as SearchIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  KeyboardArrowDown,
  KeyboardArrowUp,
  MenuBook as LoanIcon,
  MenuBook as BookIcon,
  Clear as ClearIcon,
  Close as CloseIcon,
  FilterList as FilterIcon,
} from '@mui/icons-material';
import { useNavigate, useSearchParams } from 'react-router-dom';
import type { Book, ReadingStatus } from '../../types/book';
import { useAuth } from '../../contexts/AuthContext';
import { GENRES, SUB_GENRES, READING_STATUSES } from '../../config/constants';
import BookExpandedRow from './BookExpandedRow';
import BookCardList from './BookCardList';

interface BookTableProps {
  books: Book[];
  onDelete: (book: Book) => void;
  onLoan: (book: Book) => void;
}

type Order = 'asc' | 'desc';
type SortableField = 'internalId' | 'title' | 'authors' | 'genres' | 'readingStatus';

function getAuthorDisplay(book: Book): string {
  return book.authors
    .map((a) => `${a.firstName} ${a.lastName}`)
    .join(', ');
}

function getComparatorValue(book: Book, field: SortableField): string {
  switch (field) {
    case 'internalId':
      return book.internalId || '';
    case 'title':
      return book.title || '';
    case 'authors':
      return book.authors?.[0]?.lastName || '';
    case 'genres':
      return book.genres?.[0] || '';
    case 'readingStatus':
      return book.readingStatus || '';
    default:
      return '';
  }
}

export default function BookTable({ books, onDelete, onLoan }: BookTableProps) {
  const { isAdmin } = useAuth();
  const navigate = useNavigate();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));

  const [searchParams, setSearchParams] = useSearchParams();
  const searchQuery = searchParams.get('search') ?? '';
  const genreFilter = searchParams.get('genre') ?? '';
  const subGenreFilter = searchParams.get('subGenre') ?? '';
  const statusFilter = searchParams.get('status') ?? '';
  const loanFilter = searchParams.get('loan') ?? '';
  const seriesFilter = searchParams.get('series') ?? '';
  const orderBy = (searchParams.get('orderBy') as SortableField) || 'internalId';
  const order = (searchParams.get('order') as Order) || 'asc';
  const page = parseInt(searchParams.get('page') ?? '0', 10);
  const rowsPerPage = parseInt(searchParams.get('rows') ?? '25', 10);
  const [expandedRow, setExpandedRow] = useState<string | null>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [coverOpen, setCoverOpen] = useState<{ url: string; title: string } | null>(null);

  const [searchInput, setSearchInput] = useState(searchQuery);
  const committedSearch = useRef(searchQuery);
  const searchTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    if (searchQuery !== committedSearch.current) {
      committedSearch.current = searchQuery;
      clearTimeout(searchTimer.current);
      setSearchInput(searchQuery);
    }
  }, [searchQuery]);

  useEffect(() => () => clearTimeout(searchTimer.current), []);

  const handleSearchChange = (value: string) => {
    setSearchInput(value);
    clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(() => {
      committedSearch.current = value;
      setParam('search', value);
    }, 300);
  };

  const clearSearch = () => {
    clearTimeout(searchTimer.current);
    setSearchInput('');
    committedSearch.current = '';
    setParam('search', '');
  };

  const setParam = (key: string, value: string) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (value) { next.set(key, value); } else { next.delete(key); }
      next.delete('page');
      return next;
    });
  };

  const setPage = (newPage: number) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (newPage > 0) { next.set('page', String(newPage)); } else { next.delete('page'); }
      return next;
    });
  };

  const setRowsPerPage = (rows: number) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (rows !== 25) { next.set('rows', String(rows)); } else { next.delete('rows'); }
      next.delete('page');
      return next;
    });
  };

  const handleSort = (field: SortableField) => {
    const isAsc = orderBy === field && order === 'asc';
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.set('orderBy', field);
      next.set('order', isAsc ? 'desc' : 'asc');
      return next;
    });
  };

  const availableSeries = useMemo(() => {
    const names = new Set<string>();
    books.forEach((book) => {
      if (book.series?.name) names.add(book.series.name);
    });
    return Array.from(names).sort((a, b) => a.localeCompare(b, 'he'));
  }, [books]);

  const filteredAndSortedBooks = useMemo(() => {
    let filtered = [...books];

    if (searchQuery) {
      const words = searchQuery.trim().toLowerCase().split(/\s+/).filter(Boolean);
      filtered = filtered.filter((book) => {
        const searchableText = [
          book.title,
          book.internalId,
          book.isbn,
          book.danacode,
          book.danacode ? toShortDanacode(book.danacode) : '',
          ...(book.authors?.flatMap((a) => [a.firstName, a.lastName]) ?? []),
          book.series?.name,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        return words.every((word) => searchableText.includes(word));
      });
    }

    if (genreFilter) {
      filtered = filtered.filter((book) => book.genres?.includes(genreFilter));
    }

    if (subGenreFilter) {
      filtered = filtered.filter((book) => book.subGenres?.includes(subGenreFilter));
    }

    if (statusFilter) {
      filtered = filtered.filter((book) => book.readingStatus === statusFilter);
    }

    if (seriesFilter) {
      filtered = filtered.filter((book) => book.series?.name === seriesFilter);
    }

    if (loanFilter === 'loaned') {
      filtered = filtered.filter((book) => book.currentLoan);
    } else if (loanFilter === 'available') {
      filtered = filtered.filter((book) => !book.currentLoan);
    }

    filtered.sort((a, b) => {
      let comparison: number;
      if (orderBy === 'internalId') {
        const aNum = parseInt(a.internalId || '0', 10) || 0;
        const bNum = parseInt(b.internalId || '0', 10) || 0;
        comparison = aNum - bNum;
      } else {
        const aVal = getComparatorValue(a, orderBy);
        const bVal = getComparatorValue(b, orderBy);
        comparison = aVal.localeCompare(bVal, 'he');
      }
      return order === 'asc' ? comparison : -comparison;
    });

    return filtered;
  }, [books, searchQuery, genreFilter, subGenreFilter, statusFilter, seriesFilter, loanFilter, orderBy, order]);

  const paginatedBooks = useMemo(() => {
    const start = page * rowsPerPage;
    return filteredAndSortedBooks.slice(start, start + rowsPerPage);
  }, [filteredAndSortedBooks, page, rowsPerPage]);

  const clearFilters = () => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.delete('search');
      next.delete('genre');
      next.delete('subGenre');
      next.delete('status');
      next.delete('loan');
      next.delete('series');
      next.delete('page');
      return next;
    });
  };

  const activeFilterCount = [genreFilter, subGenreFilter, statusFilter, loanFilter, seriesFilter].filter(Boolean).length;
  const hasActiveFilters = searchQuery || genreFilter || subGenreFilter || statusFilter || loanFilter || seriesFilter;

  const filterDropdowns = (
    <Stack direction={isMobile ? 'column' : 'row'} spacing={2} flexWrap="wrap" useFlexGap>
      <FormControl size="small" sx={{ minWidth: 140 }}>
        <InputLabel>ז׳אנר</InputLabel>
        <Select
          value={genreFilter}
          label="ז׳אנר"
          onChange={(e: SelectChangeEvent) => setParam('genre', e.target.value)}
        >
          <MenuItem value="">הכל</MenuItem>
          {GENRES.map((g) => (
            <MenuItem key={g} value={g}>{g}</MenuItem>
          ))}
        </Select>
      </FormControl>
      <FormControl size="small" sx={{ minWidth: 140 }}>
        <InputLabel>תת-ז׳אנר</InputLabel>
        <Select
          value={subGenreFilter}
          label="תת-ז׳אנר"
          onChange={(e: SelectChangeEvent) => setParam('subGenre', e.target.value)}
        >
          <MenuItem value="">הכל</MenuItem>
          {SUB_GENRES.map((g) => (
            <MenuItem key={g} value={g}>{g}</MenuItem>
          ))}
        </Select>
      </FormControl>
      <FormControl size="small" sx={{ minWidth: 140 }}>
        <InputLabel>סטטוס קריאה</InputLabel>
        <Select
          value={statusFilter}
          label="סטטוס קריאה"
          onChange={(e: SelectChangeEvent) => setParam('status', e.target.value)}
        >
          <MenuItem value="">הכל</MenuItem>
          {Object.entries(READING_STATUSES).map(([key, label]) => (
            <MenuItem key={key} value={key}>{label}</MenuItem>
          ))}
        </Select>
      </FormControl>
      <FormControl size="small" sx={{ minWidth: 140 }}>
        <InputLabel>סדרה</InputLabel>
        <Select
          value={seriesFilter}
          label="סדרה"
          onChange={(e: SelectChangeEvent) => setParam('series', e.target.value)}
        >
          <MenuItem value="">הכל</MenuItem>
          {availableSeries.map((s) => (
            <MenuItem key={s} value={s}>{s}</MenuItem>
          ))}
        </Select>
      </FormControl>
      <FormControl size="small" sx={{ minWidth: 140 }}>
        <InputLabel>השאלה</InputLabel>
        <Select
          value={loanFilter}
          label="השאלה"
          onChange={(e: SelectChangeEvent) => setParam('loan', e.target.value)}
        >
          <MenuItem value="">הכל</MenuItem>
          <MenuItem value="loaned">מושאל</MenuItem>
          <MenuItem value="available">זמין</MenuItem>
        </Select>
      </FormControl>
      {hasActiveFilters && (
        <Tooltip title="נקה סינונים">
          <IconButton onClick={clearFilters} size="small" color="secondary">
            <ClearIcon />
          </IconButton>
        </Tooltip>
      )}
    </Stack>
  );

  return (
    <Box>
      {/* Search and Filters */}
      <Paper sx={{ p: 2, mb: 2 }}>
        <Stack spacing={2}>
          <Stack direction="row" spacing={1} alignItems="center">
            <TextField
              fullWidth
              placeholder="חיפוש לפי שם ספר, מחבר, ISBN, מספר מזהה, סדרה..."
              value={searchInput}
              onChange={(e) => handleSearchChange(e.target.value)}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon />
                  </InputAdornment>
                ),
                endAdornment: searchInput ? (
                  <InputAdornment position="end">
                    <IconButton size="small" onClick={clearSearch}>
                      <ClearIcon />
                    </IconButton>
                  </InputAdornment>
                ) : null,
              }}
              size="small"
            />
            {isMobile && (
              <Badge badgeContent={activeFilterCount} color="secondary">
                <Button
                  variant={filtersOpen ? 'contained' : 'outlined'}
                  size="small"
                  onClick={() => setFiltersOpen((v) => !v)}
                  startIcon={<FilterIcon />}
                  sx={{ whiteSpace: 'nowrap', minWidth: 'fit-content' }}
                >
                  סינון
                </Button>
              </Badge>
            )}
          </Stack>
          {isMobile ? (
            <Collapse in={filtersOpen}>
              {filterDropdowns}
            </Collapse>
          ) : (
            filterDropdowns
          )}
          <Typography variant="body2" color="text.secondary">
            {filteredAndSortedBooks.length} ספרים
            {hasActiveFilters ? ` (מסונן מתוך ${books.length})` : ''}
          </Typography>
        </Stack>
      </Paper>

      {/* Mobile card view */}
      {isMobile && (
        <BookCardList
          books={paginatedBooks}
          onDelete={onDelete}
          onLoan={onLoan}
        />
      )}
      {isMobile && (
        <TablePagination
          component="div"
          count={filteredAndSortedBooks.length}
          page={page}
          onPageChange={(_, newPage) => setPage(newPage)}
          rowsPerPage={rowsPerPage}
          onRowsPerPageChange={(e) => setRowsPerPage(parseInt(e.target.value, 10))}
          rowsPerPageOptions={[10, 25, 50]}
          labelRowsPerPage=""
          labelDisplayedRows={({ from, to, count }) => `${from}-${to} מתוך ${count}`}
        />
      )}

      {/* Desktop table */}
      {!isMobile && <TableContainer component={Paper}>
        <Table size={isMobile ? 'small' : 'medium'}>
          <TableHead>
            <TableRow sx={{ bgcolor: 'primary.main' }}>
              <TableCell sx={{ color: 'white', width: 40 }} />
              <TableCell sx={{ color: 'white', width: 60 }}>עטיפה</TableCell>
              <TableCell sx={{ color: 'white' }}>
                <TableSortLabel
                  active={orderBy === 'title'}
                  direction={orderBy === 'title' ? order : 'asc'}
                  onClick={() => handleSort('title')}
                  sx={{ '&.MuiTableSortLabel-root': { color: 'white' }, '& .MuiTableSortLabel-icon': { color: 'white !important' } }}
                >
                  שם הספר
                </TableSortLabel>
              </TableCell>
              <TableCell sx={{ color: 'white' }}>
                <TableSortLabel
                  active={orderBy === 'authors'}
                  direction={orderBy === 'authors' ? order : 'asc'}
                  onClick={() => handleSort('authors')}
                  sx={{ '&.MuiTableSortLabel-root': { color: 'white' }, '& .MuiTableSortLabel-icon': { color: 'white !important' } }}
                >
                  מחבר
                </TableSortLabel>
              </TableCell>
              {!isMobile && (
                <>
                  <TableCell sx={{ color: 'white' }}>
                    <TableSortLabel
                      active={orderBy === 'genres'}
                      direction={orderBy === 'genres' ? order : 'asc'}
                      onClick={() => handleSort('genres')}
                      sx={{ '&.MuiTableSortLabel-root': { color: 'white' }, '& .MuiTableSortLabel-icon': { color: 'white !important' } }}
                    >
                      ז׳אנר
                    </TableSortLabel>
                  </TableCell>
                  <TableCell sx={{ color: 'white' }}>סדרה</TableCell>
                  <TableCell sx={{ color: 'white' }}>
                    <TableSortLabel
                      active={orderBy === 'readingStatus'}
                      direction={orderBy === 'readingStatus' ? order : 'asc'}
                      onClick={() => handleSort('readingStatus')}
                      sx={{ '&.MuiTableSortLabel-root': { color: 'white' }, '& .MuiTableSortLabel-icon': { color: 'white !important' } }}
                    >
                      סטטוס
                    </TableSortLabel>
                  </TableCell>
                  <TableCell sx={{ color: 'white' }}>השאלה</TableCell>
                </>
              )}
              {isAdmin && <TableCell sx={{ color: 'white' }}>פעולות</TableCell>}
            </TableRow>
          </TableHead>
          <TableBody>
            {paginatedBooks.map((book) => (
              <React.Fragment key={book.id}>
                <TableRow
                  hover
                  sx={{ cursor: 'pointer', '& > *': { borderBottom: expandedRow === book.id ? 'unset' : undefined } }}
                  onClick={() => setExpandedRow(expandedRow === book.id ? null : book.id)}
                >
                  <TableCell>
                    <IconButton size="small">
                      {expandedRow === book.id ? <KeyboardArrowUp /> : <KeyboardArrowDown />}
                    </IconButton>
                  </TableCell>
                  <TableCell sx={{ py: 0.5 }}>
                    {book.coverImageUrl ? (
                      <Box
                        component="img"
                        src={book.coverImageUrl}
                        alt={book.title}
                        onClick={(e) => { e.stopPropagation(); setCoverOpen({ url: book.coverImageUrl!, title: book.title }); }}
                        sx={{
                          width: 40,
                          height: 56,
                          objectFit: 'cover',
                          borderRadius: 1,
                          display: 'block',
                          cursor: 'zoom-in',
                        }}
                      />
                    ) : (
                      <Avatar
                        variant="rounded"
                        sx={{ width: 40, height: 56, bgcolor: 'primary.light' }}
                      >
                        <BookIcon />
                      </Avatar>
                    )}
                  </TableCell>
                  <TableCell sx={{ fontWeight: 500 }}>{book.title}</TableCell>
                  <TableCell>{getAuthorDisplay(book)}</TableCell>
                  {!isMobile && (
                    <>
                      <TableCell>
                        <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>
                          {book.genres?.map((g) => (
                            <Chip key={g} label={g} size="small" variant="outlined" />
                          ))}
                        </Box>
                      </TableCell>
                      <TableCell>
                        {book.series?.name && (
                          <Typography variant="body2">
                            {book.series.name}
                            {book.series.volumeNumber ? ` (${book.series.volumeNumber})` : ''}
                          </Typography>
                        )}
                      </TableCell>
                      <TableCell>
                        {book.readingStatus && (
                          <Chip
                            label={READING_STATUSES[book.readingStatus as ReadingStatus]}
                            size="small"
                            color={
                              book.readingStatus === 'read'
                                ? 'success'
                                : book.readingStatus === 'reading'
                                ? 'info'
                                : 'default'
                            }
                          />
                        )}
                      </TableCell>
                      <TableCell>
                        {book.currentLoan ? (
                          <Chip label={`מושאל ל${book.currentLoan.loanerName}`} size="small" color="warning" />
                        ) : (
                          <Chip label="זמין" size="small" color="success" variant="outlined" />
                        )}
                      </TableCell>
                    </>
                  )}
                  {isAdmin && (
                    <TableCell onClick={(e) => e.stopPropagation()}>
                      <Box sx={{ display: 'flex', gap: 0.5 }}>
                        <Tooltip title="עריכה">
                          <IconButton size="small" onClick={() => navigate(`/edit/${book.id}`)}>
                            <EditIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="השאלה">
                          <IconButton size="small" onClick={() => onLoan(book)}>
                            <LoanIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="מחיקה">
                          <IconButton size="small" color="error" onClick={() => onDelete(book)}>
                            <DeleteIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </Box>
                    </TableCell>
                  )}
                </TableRow>
                <TableRow>
                  <TableCell sx={{ py: 0 }} colSpan={isAdmin ? (isMobile ? 5 : 9) : (isMobile ? 4 : 8)}>
                    <Collapse in={expandedRow === book.id} timeout="auto" unmountOnExit>
                      <BookExpandedRow book={book} />
                    </Collapse>
                  </TableCell>
                </TableRow>
              </React.Fragment>
            ))}
            {paginatedBooks.length === 0 && (
              <TableRow>
                <TableCell colSpan={isAdmin ? 9 : 8} align="center" sx={{ py: 4 }}>
                  <Typography color="text.secondary">
                    {books.length === 0 ? 'אין ספרים בספרייה' : 'לא נמצאו ספרים התואמים את החיפוש'}
                  </Typography>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
        <TablePagination
          component="div"
          count={filteredAndSortedBooks.length}
          page={page}
          onPageChange={(_, newPage) => setPage(newPage)}
          rowsPerPage={rowsPerPage}
          onRowsPerPageChange={(e) => setRowsPerPage(parseInt(e.target.value, 10))}
          rowsPerPageOptions={[10, 25, 50, 100]}
          labelRowsPerPage="שורות בעמוד:"
          labelDisplayedRows={({ from, to, count }) => `${from}-${to} מתוך ${count}`}
        />
      </TableContainer>}

      {/* Cover image lightbox */}
      <Dialog
        open={Boolean(coverOpen)}
        onClose={() => setCoverOpen(null)}
        maxWidth="sm"
        onClick={() => setCoverOpen(null)}
      >
        <IconButton
          onClick={(e) => { e.stopPropagation(); setCoverOpen(null); }}
          sx={{ position: 'absolute', top: 8, right: 8, bgcolor: 'rgba(0,0,0,0.45)', color: 'white', zIndex: 1 }}
          size="small"
        >
          <CloseIcon fontSize="small" />
        </IconButton>
        <DialogContent sx={{ p: 0, lineHeight: 0 }}>
          {coverOpen && (
            <Box
              component="img"
              src={coverOpen.url}
              alt={coverOpen.title}
              sx={{ display: 'block', maxWidth: '100%', maxHeight: '80vh', cursor: 'zoom-out' }}
            />
          )}
        </DialogContent>
      </Dialog>
    </Box>
  );
}
