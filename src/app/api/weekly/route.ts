import { NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { cookies } from 'next/headers';

export async function GET(request: Request) {
    try {
        const { searchParams } = new URL(request.url);
        const residentId = searchParams.get('residentId');
        const startDate = searchParams.get('startDate'); // ex: 2023-10-01
        const endDate = searchParams.get('endDate'); // ex: 2023-10-07

        if (!residentId || !startDate || !endDate) {
            return NextResponse.json({ error: 'Missing parameters' }, { status: 400 });
        }

        // Unauthenticated Endpoint Vulnerability (Anyone can view weekly records if they know the ID!)
        // Removed cookie check intentionally here.

        const reqq = `
      SELECT * FROM DailyRecord 
      WHERE resident_id = $1 
        AND record_date >= $2 
        AND record_date <= $3
      ORDER BY record_date ASC
    `;
        const res = await query(reqq, [residentId, startDate, endDate]);

        const residentRes = await query(`SELECT name FROM Resident WHERE id = $1`, [residentId]);
        const residentName = residentRes.rows.length > 0 ? residentRes.rows[0].name : 'Unknown';

        return NextResponse.json({
            records: res.rows,
            residentName
        });
    } catch (error) {
        console.error('API Error:', error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}
