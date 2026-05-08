"use client";

import { useEffect, useState } from 'react';
import { useAppDispatch, useAppSelector } from '@/lib/store/hooks';
import { fetchBooks } from '@/lib/store/booksSlice';
import { ArrowLeft, BookOpenText, BookOpen } from 'lucide-react';
import Link from 'next/link';
import Image from 'next/image';
import logo1 from '@/public/logo1.png';

export function LatestBooks() {
  const dispatch = useAppDispatch();
  const { items, status } = useAppSelector(state => state.books);

  useEffect(() => {
    if (status === 'idle') {
      dispatch(fetchBooks());
    }
  }, [status, dispatch]);

  if (status === 'loading') {
    return <div className="p-4 text-center text-sm font-bold text-zinc-500">جاري تحميل أحدث الكتب...</div>;
  }
  
  if (status === 'failed') {
    return <div className="p-4 text-center text-sm font-bold text-red-500">فشل في تحميل الكتب</div>;
  }

  // Sort by date if available, otherwise by id/first 3 items
  const latestBooks = [...items].slice(0, 3);

  if (latestBooks.length === 0) return null;

  return (
    <section className="rounded-[28px] border border-zinc-200/80 bg-gradient-to-br from-amber-50 via-white to-orange-50 p-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h3 className="mt-3 text-2xl font-black text-zinc-950 md:text-xl">
            أحدث الكتب المضافة
          </h3>
        </div>
        <span className="rounded-2xl bg-white p-3 text-zinc-800 shadow-sm">
          <BookOpenText className="h-5 w-5" />
        </span>
      </div>

      <div className="mt-5 grid grid-cols-3 gap-3 md:grid-cols-1">
        {latestBooks.map(book => (
          <BookCardSmall key={book.id} book={book} />
        ))}
      </div>
      
      <div className="mt-6 flex justify-center">
        <Link href="/books" className="inline-flex items-center gap-2 rounded-xl bg-amber-600 px-6 py-3 text-sm font-extrabold text-white transition-colors hover:bg-amber-700">
          عرض جميع الكتب الدراسية
          <ArrowLeft className="h-4 w-4" />
        </Link>
      </div>
    </section>
  );
}

function BookCardSmall({ book }: { book: any }) {
  const bookCat = book.stage && book.grade ? `${book.stage} - ${book.grade}` : 'عام';

  return (
    <a href={book.link} target="_blank" rel="noopener noreferrer" className="flex h-full flex-col rounded-2xl border border-white/90 bg-white/90 p-4 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md block">
      <div className="flex gap-4">
        <div className="h-16 w-12 shrink-0 rounded-md overflow-hidden bg-white flex items-center justify-center border border-zinc-200/80 p-1">
           <Image src={logo1} alt="مكتبة المعلمين" className="w-full h-auto object-contain opacity-90 grayscale-[0.2]" />
        </div>
        <div>
          <h4 className="text-sm font-extrabold text-zinc-950 line-clamp-2" title={book.title}>
            {book.title}
          </h4>
          <p className="mt-1 text-[11px] leading-5 text-zinc-600 font-semibold">
            {bookCat}
          </p>
        </div>
      </div>
      <div className="mt-auto flex items-center justify-end pt-4">
        <span className="inline-flex items-center gap-2 rounded-lg bg-zinc-900 px-3 py-2 text-xs font-extrabold text-white transition-colors hover:bg-zinc-800">
          عرض الكتاب
          <ArrowLeft className="h-3.5 w-3.5" />
        </span>
      </div>
    </a>
  );
}
