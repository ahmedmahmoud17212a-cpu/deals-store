import { NextResponse } from 'next/server';
import { photoLibrary } from '@/lib/photo-library';
import { assertOrigin, errorResponse, isAdmin, readBody } from '@/lib/http';
import { getCatalog, productSchema, saveCatalog, CatalogChanged } from '@/lib/admin-data';
const headers = { 'Cache-Control': 'no-store' };
export async function GET() {
  if (!(await isAdmin()))
    return NextResponse.json({ error: 'Sign in to Store Studio.' }, { status: 401, headers });
  try {
    const photos = photoLibrary;
    return NextResponse.json({ ...(await getCatalog()), photos }, { headers });
  } catch {
    return NextResponse.json({ error: 'Unable to load the catalogue.' }, { status: 503, headers });
  }
}
export async function POST(request: Request) {
  if (!(await isAdmin()))
    return NextResponse.json({ error: 'Sign in to Store Studio.' }, { status: 401, headers });
  try {
    assertOrigin(request);
    const body = await readBody(request);
    if (
      !['save', 'archive', 'restore'].includes(body.action) ||
      typeof body.revision !== 'string' ||
      body.revision.length !== 64
    )
      throw new Error('Invalid catalogue change.');
    const parsed = productSchema.safeParse(body.product);
    if (!parsed.success)
      return NextResponse.json(
        {
          error: 'Please check the product details: name, colour, size, price and selected photos.',
        },
        { status: 400, headers },
      );
    for (const photo of [parsed.data.image, ...(parsed.data.gallery || [])]) {
      if (!photoLibrary.includes(photo)) throw new Error('Select a photo from the library.');
    }
    return NextResponse.json(
      await saveCatalog(parsed.data, body.action, body.revision, body.initialStock ?? 0),
      { headers },
    );
  } catch (e) {
    return errorResponse(e, e instanceof CatalogChanged ? 409 : 400);
  }
}
