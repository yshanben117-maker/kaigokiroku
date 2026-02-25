'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

type Resident = {
    id: number;
    name: string;
    scheduled_days: string | null;
    has_record_today: boolean;
    attendance: string | null;
};

const DAYS = ['日', '月', '火', '水', '木', '金', '土'];

export default function HomePage() {
    const [activeTab, setActiveTab] = useState<'dashboard' | 'manage'>('dashboard');
    const [residents, setResidents] = useState<Resident[]>([]);
    const [date, setDate] = useState(() => new Date().toISOString().split('T')[0]);
    const [isLoading, setIsLoading] = useState(true);

    // Add Modal State
    const [showAddModal, setShowAddModal] = useState(false);
    const [newName, setNewName] = useState('');
    const [newDays, setNewDays] = useState<number[]>([]);

    const router = useRouter();

    useEffect(() => {
        fetchResidents();
    }, [date]);

    const fetchResidents = async () => {
        setIsLoading(true);
        try {
            const res = await fetch(`/api/residents?date=${date}`);
            if (res.status === 401) {
                router.push('/');
                return;
            }
            const data = await res.json();
            if (data.residents) {
                setResidents(data.residents);
            }
        } catch (err) {
            console.error(err);
        } finally {
            setIsLoading(false);
        }
    };

    const handleAddResident = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            const scheduled_days = newDays.sort().join(',');
            const res = await fetch('/api/residents', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name: newName, scheduled_days })
            });
            if (res.ok) {
                setShowAddModal(false);
                setNewName('');
                setNewDays([]);
                fetchResidents();
            } else {
                alert('追加に失敗しました');
            }
        } catch (err) {
            console.error(err);
        }
    };

    const handleDelete = async (id: number) => {
        if (!confirm('この利用者を削除しますか？')) return;
        try {
            const res = await fetch(`/api/residents?id=${id}`, { method: 'DELETE' });
            if (res.ok) {
                fetchResidents();
            } else {
                alert('削除に失敗しました');
            }
        } catch (err) {
            console.error(err);
        }
    };

    const handleLogout = async () => {
        document.cookie = 'auth_session=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;';
        router.push('/');
    };

    const toggleDay = (dayIndex: number) => {
        if (newDays.includes(dayIndex)) {
            setNewDays(newDays.filter(d => d !== dayIndex));
        } else {
            setNewDays([...newDays, dayIndex]);
        }
    };

    // 選択された日付の曜日インデックス (0=日, 1=月...)
    const selectedDateObj = new Date(date);
    const selectedDayOfWeek = selectedDateObj.getDay();

    // 本日の予定者のみを絞り込む
    const todayResidents = residents.filter(r => {
        if (!r.scheduled_days) return false;
        return r.scheduled_days.split(',').includes(String(selectedDayOfWeek));
    });

    const formatScheduledDays = (daysStr: string | null) => {
        if (!daysStr) return '未定';
        return daysStr.split(',').map(d => DAYS[Number(d)]).join('・');
    };

    return (
        <div className="min-h-screen bg-gray-50 pb-20">
            <header className="bg-blue-600 text-white p-4 shadow-md flex justify-between items-center sticky top-0 z-10">
                <h1 className="text-xl font-bold">ケア記録</h1>
                <button onClick={handleLogout} className="bg-blue-800 px-4 py-2 rounded text-sm hover:bg-blue-900 transition">
                    ログアウト
                </button>
            </header>

            {/* Tabs */}
            <div className="flex bg-white shadow-sm border-b">
                <button
                    onClick={() => setActiveTab('dashboard')}
                    className={`flex-1 py-4 font-bold text-center border-b-4 transition ${activeTab === 'dashboard' ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500 hover:bg-gray-50'}`}
                >
                    本日の出欠・記録
                </button>
                <button
                    onClick={() => setActiveTab('manage')}
                    className={`flex-1 py-4 font-bold text-center border-b-4 transition ${activeTab === 'manage' ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500 hover:bg-gray-50'}`}
                >
                    利用者管理
                </button>
            </div>

            <main className="p-4 max-w-3xl mx-auto space-y-6 mt-4">
                {activeTab === 'dashboard' ? (
                    <>
                        {/* Date Selector */}
                        <div className="bg-white p-4 rounded-xl shadow border border-gray-100 flex items-center justify-between">
                            <span className="text-gray-600 font-medium">日付</span>
                            <div className="flex items-center space-x-2">
                                <span className="font-bold text-blue-700">{DAYS[selectedDayOfWeek]}曜日</span>
                                <input
                                    type="date"
                                    value={date}
                                    onChange={(e) => setDate(e.target.value)}
                                    className="border p-2 rounded bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-800"
                                />
                            </div>
                        </div>

                        {/* Today's Residents */}
                        <div className="mb-2">
                            <h2 className="text-lg font-bold text-gray-800">
                                本日の予定者 ({todayResidents.length}名)
                            </h2>
                        </div>

                        {isLoading ? (
                            <div className="text-center py-10 text-gray-400">読み込み中...</div>
                        ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {todayResidents.map((r) => (
                                    <div
                                        key={r.id}
                                        onClick={() => router.push(`/records/${r.id}?date=${date}`)}
                                        className={`p-5 rounded-2xl shadow-sm border cursor-pointer transition transform hover:scale-[1.02] flex items-center justify-between
                                            ${r.has_record_today ? 'bg-white border-green-200' : 'bg-orange-50 border-orange-200'}
                                        `}
                                    >
                                        <div>
                                            <div className="text-sm text-gray-500 mb-1">
                                                {r.attendance === '欠席' ? '欠席' : (r.attendance || '出欠未定')}
                                            </div>
                                            <div className={`text-xl font-bold ${r.attendance === '欠席' ? 'text-gray-400 line-through' : 'text-gray-800'}`}>
                                                {r.name} 様
                                            </div>
                                        </div>
                                        <div className="flex flex-col items-end space-y-2">
                                            <div className={`text-sm font-bold px-3 py-1 rounded-full ${r.has_record_today ? 'bg-green-100 text-green-700' : 'bg-orange-200 text-orange-800'}`}>
                                                {r.has_record_today ? '記録済' : '未入力'}
                                            </div>
                                        </div>
                                    </div>
                                ))}
                                {todayResidents.length === 0 && (
                                    <div className="col-span-1 md:col-span-2 text-center py-10 text-gray-500 bg-white rounded-xl border border-dashed">
                                        この曜日の利用予定者はいません
                                    </div>
                                )}
                            </div>
                        )}
                    </>
                ) : (
                    <>
                        <div className="flex justify-between items-center mb-2">
                            <h2 className="text-lg font-bold text-gray-800">全利用者一覧</h2>
                            <button
                                onClick={() => setShowAddModal(true)}
                                className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg font-medium shadow-sm transition"
                            >
                                + 新規登録
                            </button>
                        </div>

                        {isLoading ? (
                            <div className="text-center py-10 text-gray-400">読み込み中...</div>
                        ) : (
                            <div className="bg-white rounded-xl shadow border overflow-hidden">
                                <ul className="divide-y divide-gray-100">
                                    {residents.map((r) => (
                                        <li key={r.id} className="p-4 flex items-center justify-between hover:bg-gray-50">
                                            <div>
                                                <p className="font-bold text-gray-800">{r.name} 様</p>
                                                <p className="text-sm text-gray-500 mt-1">
                                                    利用予定: {formatScheduledDays(r.scheduled_days)}
                                                </p>
                                            </div>
                                            <div className="flex items-center space-x-3">
                                                <button
                                                    onClick={() => router.push(`/weekly/${r.id}`)}
                                                    className="text-sm text-blue-600 font-bold bg-blue-50 px-3 py-1 rounded hover:bg-blue-100"
                                                >
                                                    週次 🖨️
                                                </button>
                                                <button
                                                    onClick={() => handleDelete(r.id)}
                                                    className="text-sm text-red-600 font-bold bg-red-50 px-3 py-1 rounded hover:bg-red-100"
                                                >
                                                    削除
                                                </button>
                                            </div>
                                        </li>
                                    ))}
                                    {residents.length === 0 && (
                                        <div className="p-8 text-center text-gray-500">
                                            利用者が登録されていません
                                        </div>
                                    )}
                                </ul>
                            </div>
                        )}
                    </>
                )}
            </main >

            {/* Add Resident Modal */}
            {showAddModal && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
                    <div className="bg-white rounded-2xl p-6 w-full max-w-md shadow-2xl">
                        <h2 className="text-xl font-bold mb-4 text-gray-800">新規利用者登録</h2>
                        <form onSubmit={handleAddResident} className="space-y-4">
                            <div>
                                <label className="block text-gray-700 mb-1 font-medium">氏名</label>
                                <input
                                    type="text"
                                    value={newName}
                                    onChange={(e) => setNewName(e.target.value)}
                                    className="w-full border p-3 rounded-lg text-black focus:outline-none focus:ring-2 focus:ring-blue-500"
                                    required
                                />
                            </div>
                            <div>
                                <label className="block text-gray-700 mb-2 font-medium">利用予定曜日</label>
                                <div className="grid grid-cols-4 gap-2">
                                    {DAYS.map((day, idx) => (
                                        <label key={idx} className="flex items-center space-x-2 bg-gray-50 p-2 rounded border cursor-pointer hover:bg-gray-100">
                                            <input
                                                type="checkbox"
                                                checked={newDays.includes(idx)}
                                                onChange={() => toggleDay(idx)}
                                                className="w-4 h-4 text-blue-600 rounded"
                                            />
                                            <span className="text-gray-800">{day}</span>
                                        </label>
                                    ))}
                                </div>
                            </div>
                            <div className="flex space-x-3 pt-4 border-t">
                                <button
                                    type="button"
                                    onClick={() => setShowAddModal(false)}
                                    className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-800 py-3 rounded-lg font-medium transition"
                                >
                                    キャンセル
                                </button>
                                <button
                                    type="submit"
                                    className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-lg font-medium transition"
                                >
                                    登録する
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div >
    );
}

