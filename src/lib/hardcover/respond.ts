import { NextResponse } from 'next/server';

export async function booksResponse<T>(
  label: string,
  loader: () => Promise<T[]>
): Promise<NextResponse> {
  try {
    return NextResponse.json(await loader());
  } catch (error) {
    console.error(`Failed to load ${label} from Hardcover:`, error);
    return NextResponse.json(
      { error: `Failed to load ${label}` },
      { status: 503 }
    );
  }
}
