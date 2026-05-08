import { NextResponse } from 'next/server';

const EXTERNAL_API = 'https://sandybrown-trout-625992.hostingersite.com/books/api.php';

export async function GET() {
  try {
    const response = await fetch(EXTERNAL_API, {
      headers: {
        'Accept': 'application/json',
        'User-Agent': 'Mozilla/5.0 (compatible; NextJS-App)',
      },
      next: { revalidate: 3600 }, // cache 1 hour
    });

    if (!response.ok) {
      return NextResponse.json(
        { error: `External API returned status: ${response.status}` },
        { status: 502 }
      );
    }

    const text = await response.text();
    let data: unknown;
    try {
      data = JSON.parse(text);
    } catch {
      console.error('[/api/books] Failed to parse JSON. Preview:', text.substring(0, 200));
      return NextResponse.json(
        { error: 'الـ API لا يُعيد بيانات JSON صالحة.' },
        { status: 502 }
      );
    }

    // Normalize: accept array at root or under data key
    const booksArray: unknown[] = Array.isArray(data)
      ? data
      : data && typeof data === 'object' && Array.isArray((data as Record<string, unknown>).data)
        ? (data as Record<string, unknown>).data as unknown[]
        : [];

    return NextResponse.json(booksArray);
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Unknown error';
    console.error('[/api/books] Error:', msg);
    return NextResponse.json(
      { error: 'فشل الاتصال بالمصدر الخارجي للكتب.' },
      { status: 500 }
    );
  }
}
