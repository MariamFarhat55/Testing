"use client";
// Integrated and verified Books API Data

import { useEffect, useState, useMemo } from 'react';
import { useAppDispatch, useAppSelector } from '@/lib/store/hooks';
import { fetchBooks } from '@/lib/store/booksSlice';
import { Search, BookOpen } from 'lucide-react';

export default function BooksClient() {
  const dispatch = useAppDispatch();
  const { items, status, error } = useAppSelector(state => state.books);

  const [search, setSearch] = useState('');
  const [stage, setStage] = useState('');
  const [grade, setGrade] = useState('');
  const [page, setPage] = useState(1);
  const itemsPerPage = 12;

  useEffect(() => {
    if (status === 'idle') {
      dispatch(fetchBooks());
    }
  }, [status, dispatch]);

  // API Books Logic
  const apiStages = useMemo(() => Array.from(new Set(items.map(b => b.stage).filter(Boolean))), [items]);
  const apiGrades = useMemo(() => Array.from(new Set(items.filter(b => !stage || b.stage === stage).map(b => b.grade).filter(Boolean))), [items, stage]);

  const filteredItems = useMemo(() => {
    return items.filter(book => {
      const matchSearch = book.title.toLowerCase().includes(search.toLowerCase());
      const matchStage = stage ? book.stage === stage : true;
      const matchGrade = grade ? book.grade === grade : true;
      return matchSearch && matchStage && matchGrade;
    });
  }, [items, search, stage, grade]);

  const paginatedItems = filteredItems.slice(0, page * itemsPerPage);
  const hasMore = paginatedItems.length < filteredItems.length;

  const handleReset = () => {
    setSearch('');
    setStage('');
    setGrade('');
    setPage(1);
  };

  if (status === 'loading' && items.length === 0) {
    return <div className="py-12 text-center text-lg font-bold text-zinc-600">جاري تحميل الكتب...</div>;
  }

  if (status === 'failed') {
    return <div className="py-12 text-center text-lg font-bold text-red-600">حدث خطأ أثناء تحميل الكتب: {error}</div>;
  }

  return (
    <div className="space-y-6">
      <form className="rounded-3xl border border-zinc-200/70 bg-white p-5 shadow-sm md:rounded-2xl md:p-4" onSubmit={e => e.preventDefault()}>
        <div className="grid grid-cols-3 gap-3 md:grid-cols-1">
          <div className="flex flex-col gap-2">
            <label className="text-sm font-bold text-zinc-700">بحث</label>
            <div className="relative">
              <input
                type="text"
                placeholder="ابحث عن كتاب..."
                value={search}
                onChange={e => { setSearch(e.target.value); setPage(1); }}
                className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2.5 text-sm text-zinc-900"
              />
              <Search className="absolute left-3 top-3 h-4 w-4 text-zinc-400" />
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-sm font-bold text-zinc-700">المرحلة الدراسية</label>
            <select
              value={stage}
              onChange={e => { setStage(e.target.value); setGrade(''); setPage(1); }}
              className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2.5 text-sm text-zinc-900"
            >
              <option value="">كل المراحل</option>
              {apiStages.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-sm font-bold text-zinc-700">الصف الدراسي</label>
            <select
              value={grade}
              onChange={e => { setGrade(e.target.value); setPage(1); }}
              className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2.5 text-sm text-zinc-900"
              disabled={!stage && apiGrades.length === 0}
            >
              <option value="">كل الصفوف</option>
              {apiGrades.map(g => <option key={g} value={g}>{g}</option>)}
            </select>
          </div>

          <div className="flex flex-col gap-2 justify-end col-span-3 md:col-span-1">
            <button
              type="button"
              onClick={handleReset}
              className="w-full rounded-xl border border-zinc-300 bg-zinc-50 px-4 py-2.5 text-center text-sm font-extrabold text-zinc-700 transition-colors hover:bg-zinc-100"
            >
              مسح الفلاتر
            </button>
          </div>
        </div>
      </form>

      {paginatedItems.length > 0 ? (
        <>
          <section className="grid grid-cols-3 gap-4 md:grid-cols-1 md:gap-3">
            {paginatedItems.map(item => (
              <BookCard key={item.id} book={item} />
            ))}
          </section>
          {hasMore && (
            <div className="flex justify-center pt-4">
              <button
                onClick={() => setPage(p => p + 1)}
                className="rounded-xl bg-zinc-900 px-6 py-3 text-sm font-extrabold text-white transition-colors hover:bg-zinc-800"
              >
                تحميل المزيد
              </button>
            </div>
          )}
        </>
      ) : (
        <p className="rounded-3xl border border-dashed border-zinc-200 bg-white p-8 text-center text-sm font-semibold text-zinc-600 md:rounded-2xl">
          لا توجد كتب مطابقة للبحث الحالي.
        </p>
      )}
    </div>
  );
}

function BookCard({ book }: { book: any }) {
  const bookCat = book.stage && book.grade ? `${book.stage} - ${book.grade}` : 'عام';
  const link = book.link;

  return (
    <a href={link} target="_blank" rel="noopener noreferrer" className="flex flex-col rounded-[28px] border border-zinc-200/80 bg-white p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md block">
      <div className="mb-4 aspect-[3/4] w-full overflow-hidden rounded-xl bg-white flex items-center justify-center relative border border-zinc-200/80 p-4">
        <img src="/logo1.png" alt="مكتبة المعلمين" className="w-full h-auto object-contain opacity-90 grayscale-[0.2]" />
      </div>
      <span className="inline-flex self-start rounded-full px-3 py-1 text-xs font-bold bg-amber-50 text-amber-700">
        {bookCat}
      </span>
      <h2 className="mt-4 text-xl font-black leading-9 text-zinc-950 md:text-lg md:leading-8 line-clamp-2" title={book.title}>
        {book.title}
      </h2>

      <div className="mt-auto pt-5 flex gap-2 md:flex-col">
        <span className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-zinc-900 px-4 py-2.5 text-sm font-extrabold text-white transition-colors hover:bg-zinc-800">
          قراءة الآن
        </span>
      </div>
    </a>
  );
}
