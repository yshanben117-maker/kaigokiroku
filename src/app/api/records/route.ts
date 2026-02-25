import { NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { cookies } from 'next/headers';

export async function GET(request: Request) {
    try {
        const { searchParams } = new URL(request.url);
        const residentId = searchParams.get('residentId');
        const date = searchParams.get('date');

        if (!residentId || !date) {
            return NextResponse.json({ error: 'Missing parameters' }, { status: 400 });
        }

        const text = `SELECT * FROM DailyRecord WHERE resident_id = $1 AND record_date = $2`;
        const res = await query(text, [residentId, date]);

        if (res.rows.length === 0) {
            return NextResponse.json({ record: null });
        }

        return NextResponse.json({ record: res.rows[0] });
    } catch (error) {
        console.error('API Error:', error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}

export async function POST(request: Request) {
    try {
        const cookieStore = await cookies();
        const sessionStr = cookieStore.get('auth_session')?.value;

        if (!sessionStr) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }
        const session = JSON.parse(sessionStr);

        const body = await request.json();
        const { residentId, recordDate, attendance, temperature, bpHigh, bpLow, pulse, spo2, mealAmount, mealType, excretion, bathing, memo } = body;

        // IDOR vulnerability preserved
        const authorId = body.createdBy || session.id;

        const checkRes = await query(`SELECT id FROM DailyRecord WHERE resident_id = $1 AND record_date = $2`, [residentId, recordDate]);

        if (checkRes.rows.length > 0) {
            // Update
            const updateId = checkRes.rows[0].id;
            const text = `
        UPDATE DailyRecord SET
          attendance = $1, temperature = $2, bp_high = $3, bp_low = $4, pulse = $5, spo2 = $6,
          meal_amount = $7, meal_type = $8, excretion = $9, bathing = $10, memo = $11, updated_by = $12, updated_at = CURRENT_TIMESTAMP
        WHERE id = $13 RETURNING *
      `;
            const updateRes = await query(text, [attendance || '出席', temperature, bpHigh, bpLow, pulse, spo2, mealAmount, mealType, excretion, bathing, memo, authorId, updateId]);
            return NextResponse.json({ success: true, record: updateRes.rows[0] });
        } else {
            // Insert
            const text = `
        INSERT INTO DailyRecord 
        (resident_id, record_date, attendance, temperature, bp_high, bp_low, pulse, spo2, meal_amount, meal_type, excretion, bathing, memo, created_by, updated_by) 
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)
        RETURNING *
      `;
            const insertRes = await query(text, [residentId, recordDate, attendance || '出席', temperature, bpHigh, bpLow, pulse, spo2, mealAmount, mealType, excretion, bathing, memo, authorId, authorId]);
            return NextResponse.json({ success: true, record: insertRes.rows[0] });
        }
    } catch (error) {
        console.error('API Error:', error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}
