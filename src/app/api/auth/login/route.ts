import { NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { cookies } from 'next/headers';

export async function POST(request: Request) {
    try {
        const { loginId, password } = await request.json();

        if (!loginId || !password) {
            return NextResponse.json({ error: 'Missing credentials' }, { status: 400 });
        }

        // INTENTIONAL VULNERABILITY: SQL Injection here
        // Directly concatenating user input instead of using parameterized queries
        const text = `SELECT * FROM Staff WHERE login_id = '${loginId}' AND password_hash = '${password}'`;
        const res = await query(text);

        if (res.rows.length > 0) {
            const user = res.rows[0];

            // INTENTIONAL VULNERABILITY: Insecure Session Management (Using cookies without Signed/HttpOnly properly, and pure JSON predictable auth)
            // Storing role and id in a plain text cookie
            const cookieStore = await cookies();
            cookieStore.set('auth_session', JSON.stringify({
                id: user.id,
                loginId: user.login_id,
                role: user.role,
                name: user.name
            }), {
                path: '/',
                httpOnly: false, // Vulnerability: Allows XSS to read the cookie
                secure: process.env.NODE_ENV === 'production',
                sameSite: 'lax',
            });

            return NextResponse.json({ success: true, redirect: '/home' });
        } else {
            return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });
        }
    } catch (error) {
        console.error('Login error:', error);
        // Generic error to not leak DB errors in production, but since this is QA env, let's leak it.
        // INTENTIONAL VULNERABILITY: Information Leakage via Error Message
        return NextResponse.json({ error: 'Internal Server Error: ' + (error as any).message }, { status: 500 });
    }
}
