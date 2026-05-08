import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';

export interface ApiBook {
  id: string;
  title: string;
  link: string;
  folderPath?: string;
  stage?: string;
  grade?: string;
  term?: string;
}

export interface BooksState {
  items: ApiBook[];
  status: 'idle' | 'loading' | 'succeeded' | 'failed';
  error: string | null;
}

const initialState: BooksState = {
  items: [],
  status: 'idle',
  error: null,
};

export const fetchBooks = createAsyncThunk('books/fetchBooks', async () => {
  const response = await fetch('/api/books');
  
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || 'Failed to fetch books from API');
  }
  
  const data = await response.json();
  
  return data.map((item: any) => {
    // Clean up title for better display
    const title = item.name
      .replace(/_/g, ' ')
      .replace(/\.pdf$/i, '')
      .trim();

    return {
      id: item.bookUrl || item.link || title,
      title: title,
      link: item.bookUrl || item.link,
      folderPath: item.folder_path,
      stage: item.category?.stage,
      grade: item.category?.grade,
      term: item.category?.term,
    } as ApiBook;
  });
});

const booksSlice = createSlice({
  name: 'books',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchBooks.pending, (state) => {
        state.status = 'loading';
      })
      .addCase(fetchBooks.fulfilled, (state, action: PayloadAction<ApiBook[]>) => {
        state.status = 'succeeded';
        state.items = action.payload;
      })
      .addCase(fetchBooks.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.error.message || 'Failed to fetch books';
      });
  },
});

export default booksSlice.reducer;
