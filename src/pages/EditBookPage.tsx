import { useState, useEffect } from 'react';
import { useNavigate, useParams, type NavigateFunction } from 'react-router-dom';
import { Box, Typography, Snackbar, Alert, CircularProgress } from '@mui/material';
import type { Book, BookFormData, Series } from '../types/book';
import { bookService } from '../services/bookService';
import BookForm from '../components/books/BookForm';
import { useAuth } from '../contexts/AuthContext';

export default function EditBookPage() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const [book, setBook] = useState<Book | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [existingSeries, setExistingSeries] = useState<Series[]>([]);

  useEffect(() => {
    const loadBook = async () => {
      if (!id) return;
      try {
        const [bookData, allBooks] = await Promise.all([
          bookService.getBookById(id),
          bookService.getAllBooks(),
        ]);
        setBook(bookData);
        setExistingSeries(allBooks.flatMap((b) => (b.series ? [b.series] : [])));
      } catch (err) {
        console.error('Error loading book:', err);
        setError('שגיאה בטעינת הספר');
      } finally {
        setLoading(false);
      }
    };
    loadBook();
  }, [id]);

  const handleSubmit = async (data: BookFormData) => {
    // console.log('DEBUG handleSubmit', { data });
    if (!id) return;
    setSaving(true);
    setError('');
    try {
      console.log('[EditBook] Updating book id:', id);
      console.log('[EditBook] Data:', JSON.stringify(data, null, 2));
      await bookService.updateBook(id, data, user?.email ?? undefined);
      console.log('[EditBook] Update successful');
      navigate(-1 as Parameters<NavigateFunction>[0]);
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : String(err);
      console.error('[EditBook] Error:', errorMsg);
      console.error('[EditBook] Full error:', err);
      setError(`שגיאה בעדכון: ${errorMsg}`);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
        <CircularProgress />
      </Box>
    );
  }

  if (!book) {
    return (
      <Box sx={{ textAlign: 'center', py: 4 }}>
        <Typography variant="h6" color="error">הספר לא נמצא</Typography>
      </Box>
    );
  }

  return (
    <Box>
      <Typography variant="h4" gutterBottom sx={{ fontWeight: 700 }}>
        עריכת ספר — {book.title}
      </Typography>
      <BookForm
        initialData={book}
        onSubmit={handleSubmit}
        onCancel={() => navigate(-1 as Parameters<NavigateFunction>[0])}
        isLoading={saving}
        existingSeries={existingSeries}
      />
      <Snackbar
        open={!!error}
        autoHideDuration={4000}
        onClose={() => setError('')}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert severity="error" variant="filled">{error}</Alert>
      </Snackbar>
    </Box>
  );
}
