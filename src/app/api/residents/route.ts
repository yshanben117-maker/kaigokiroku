import { NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { cookies } from 'next/headers';

export async function GET(request: Request) {
    try {
        const cookieStore = await cookies();
        const sessionCookie = cookieStore.get('auth_session');

        if (!sessionCookie) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const { searchParams } = new URL(request.url);
        const dateStr = searchParams.get('date') || new Date().toISOString().split('T')[0];

        // Fetch residents and check if they have a record for the specified date
        const res = await query(`
      SELECT 
        r.id, 
        r.name, 
        r.scheduled_days,
        CASE WHEN d.id IS NOT NULL THEN true ELSE false END as has_record_today,
        d.attendance
      FROM Resident r
      LEFT JOIN DailyRecord d ON r.id = d.resident_id AND d.record_date = $1
      WHERE r.is_active = true
      ORDER BY r.id ASC
    `, [dateStr]);

        return NextResponse.json({ residents: res.rows });

    } catch (error) {
        console.error('API Error:', error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}

export async function POST(request: Request) {
    try {
        const cookieStore = await cookies();
        if (!cookieStore.get('auth_session')) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const { id, name, scheduled_days } = await request.json();

        if (!name) {
            return NextResponse.json({ error: 'Name is required' }, { status: 400 });
        }

        if (id) {
            // Update existing
            const res = await query(
                `UPDATE Resident SET name = $1, scheduled_days = $2 WHERE id = $3 RETURNING *`,
                [name, scheduled_days || null, id]
            );
            return NextResponse.json({ success: true, resident: res.rows[0] });
        } else {
            // Insert new resident
            const res = await query(
                `INSERT INTO Resident (name, scheduled_days) VALUES ($1, $2) RETURNING *`,
                [name, scheduled_days || null]
            );
            return NextResponse.json({ success: true, resident: res.rows[0] });
        }
    } catch (error) {
        console.error('API Error:', error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}

export async function DELETE(request: Request) {
    try {
        const cookieStore = await cookies();
        if (!cookieStore.get('auth_session')) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const { searchParams } = new URL(request.url);
        const id = searchParams.get('id');

        if (!id) {
            return NextResponse.json({ error: 'ID is required' }, { status: 400 });
        }

        // Logical delete
        await query(`UPDATE Resident SET is_active = false WHERE id = $1`, [id]);

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error('API Error:', error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}
