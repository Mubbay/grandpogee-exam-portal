import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { getSettings, updateSettings, saveUploadedFile } from '@/lib/db';

export async function GET() {
  try {
    const settings = getSettings();
    // Don't expose SMTP password
    return NextResponse.json({ settings: { ...settings, smtpPassword: settings.smtpPassword ? '••••••••' : '' } });
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    await requireAuth(['admin']);
    const contentType = request.headers.get('content-type') || '';
    
    if (contentType.includes('multipart/form-data')) {
      const formData = await request.formData();
      const logo = formData.get('logo') as File;
      if (logo) {
        const buffer = Buffer.from(await logo.arrayBuffer());
        const logoUrl = saveUploadedFile(buffer, logo.name, 'logos');
        updateSettings({ logoUrl });
        return NextResponse.json({ success: true, logoUrl });
      }
    } else {
      const body = await request.json();
      const updated = updateSettings(body);
      return NextResponse.json({ success: true, settings: { ...updated, smtpPassword: updated.smtpPassword ? '••••••••' : '' } });
    }

    return NextResponse.json({ error: 'No data provided' }, { status: 400 });
  } catch {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
}
