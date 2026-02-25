'use client';

import { useState, useEffect, use } from 'react';
import { useRouter } from 'next/navigation';

export default function RecordPage({ params, searchParams }: { params: Promise<{ residentId: string }>, searchParams: Promise<{ date: string }> }) {
    const router = useRouter();

    const resolvedParams = use(params);
    const resolvedSearchParams = use(searchParams);

    const residentId = resolvedParams.residentId;
    const initDate = resolvedSearchParams.date || new Date().toISOString().split('T')[0];

    const [date, setDate] = useState(initDate);
    const [saving, setSaving] = useState(false);

    // Form State
    const [attendance, setAttendance] = useState('出席');
    const [temperature, setTemperature] = useState('');
    const [bpHigh, setBpHigh] = useState('');
    const [bpLow, setBpLow] = useState('');
    const [pulse, setPulse] = useState('');
    const [spo2, setSpo2] = useState('');
    const [mealAmount, setMealAmount] = useState('10');
    const [mealType, setMealType] = useState('常食');
    const [excretion, setExcretion] = useState('');
    const [bathing, setBathing] = useState(false);
    const [memo, setMemo] = useState('');

    useEffect(() => {
        fetchRecord();
    }, [date]);

    const fetchRecord = async () => {
        try {
            const res = await fetch(`/api/records?residentId=${residentId}&date=${date}`);
            const data = await res.json();
            if (data.record) {
                setAttendance(data.record.attendance || '出席');
                setTemperature(data.record.temperature || '');
                setBpHigh(data.record.bp_high || '');
                setBpLow(data.record.bp_low || '');
                setPulse(data.record.pulse || '');
                setSpo2(data.record.spo2 || '');
                setMealAmount(data.record.meal_amount !== null ? String(data.record.meal_amount) : '10');
                setMealType(data.record.meal_type || '常食');
                setExcretion(data.record.excretion || '');
                setBathing(data.record.bathing || false);
                setMemo(data.record.memo || '');
            } else {
                setAttendance('出席');
                setTemperature('');
                setBpHigh('');
                setBpLow('');
                setPulse('');
                setSpo2('');
                setMealAmount('10');
                setMealType('常食');
                setExcretion('');
                setBathing(false);
                setMemo('');
            }
        } catch (err) {
            console.error(err);
        }
    };

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        setSaving(true);
        try {
            const payload = {
                residentId: parseInt(residentId),
                recordDate: date,
                attendance,
                temperature: temperature ? parseFloat(temperature) : null,
                bpHigh: bpHigh ? parseInt(bpHigh) : null,
                bpLow: bpLow ? parseInt(bpLow) : null,
                pulse: pulse ? parseInt(pulse) : null,
                spo2: spo2 ? parseInt(spo2) : null,
                mealAmount: parseInt(mealAmount),
                mealType,
                excretion,
                bathing,
                memo,
            };

            const res = await fetch('/api/records', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            if (res.ok) {
                alert('保存しました');
                router.push('/home');
            } else {
                alert('保存に失敗しました');
            }
        } catch (err) {
            console.error(err);
            alert('エラーが発生しました');
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="min-h-screen bg-gray-50 pb-20 text-gray-800">
            <header className="bg-blue-600 text-white p-4 shadow-md flex items-center sticky top-0 z-10">
                <button onClick={() => router.push('/home')} className="mr-4 text-2xl px-2 hover:bg-blue-700 rounded transition">&larr;</button>
                <h1 className="text-xl font-bold flex-1 text-center pr-8">日次記録入力</h1>
            </header>

            <main className="p-4 max-w-2xl mx-auto mt-4 rounded-xl space-y-6">
                <div className="bg-white p-5 rounded-xl shadow-sm border mb-4 flex justify-between items-center">
                    <span className="font-bold text-lg">日付: </span>
                    <input
                        type="date"
                        value={date}
                        onChange={(e) => setDate(e.target.value)}
                        className="border-b-2 font-bold text-lg p-2 focus:outline-none focus:border-blue-500"
                    />
                </div>

                <form onSubmit={handleSave} className="space-y-6">
                    {/* Attendance */}
                    <div className="bg-white p-6 rounded-xl shadow border space-y-4">
                        <h2 className="text-lg font-bold border-b pb-2 text-gray-800">出欠席</h2>
                        <div className="flex space-x-4">
                            {['出席', '欠席'].map(type => (
                                <button
                                    key={type}
                                    type="button"
                                    onClick={() => setAttendance(type)}
                                    className={`flex-1 py-3 rounded-lg font-bold text-lg border-2 transition ${attendance === type
                                        ? (type === '出席' ? 'bg-blue-50 border-blue-600 text-blue-700' : 'bg-red-50 border-red-600 text-red-700')
                                        : 'border-gray-200 text-gray-500 hover:bg-gray-50'}`}
                                >
                                    {type}
                                </button>
                            ))}
                        </div>
                    </div>

                    {attendance === '出席' && (
                        <>
                            {/* Vitals */}
                            <div className="bg-white p-6 rounded-xl shadow border space-y-4">
                                <h2 className="text-lg font-bold border-b pb-2 text-blue-800">バイタルサイン</h2>

                                <div className="flex items-center justify-between">
                                    <label className="font-medium text-gray-700 w-1/3">体温 (℃)</label>
                                    <input type="number" step="0.1" value={temperature} onChange={e => setTemperature(e.target.value)} className="w-2/3 border p-3 rounded-lg focus:ring-2 focus:ring-blue-500 text-lg" placeholder="36.5" />
                                </div>

                                <div className="flex items-center justify-between">
                                    <label className="font-medium text-gray-700 w-1/3">血圧 (mmHg)</label>
                                    <div className="w-2/3 flex items-center space-x-2">
                                        <input type="number" value={bpHigh} onChange={e => setBpHigh(e.target.value)} className="w-1/2 border p-3 rounded-lg text-lg text-center" placeholder="上" />
                                        <span className="text-gray-400">/</span>
                                        <input type="number" value={bpLow} onChange={e => setBpLow(e.target.value)} className="w-1/2 border p-3 rounded-lg text-lg text-center" placeholder="下" />
                                    </div>
                                </div>

                                <div className="flex items-center justify-between">
                                    <label className="font-medium text-gray-700 w-1/3">脈拍 (回/分)</label>
                                    <input type="number" value={pulse} onChange={e => setPulse(e.target.value)} className="w-2/3 border p-3 rounded-lg focus:ring-2 focus:ring-blue-500 text-lg" placeholder="70" />
                                </div>

                                <div className="flex items-center justify-between">
                                    <label className="font-medium text-gray-700 w-1/3">SpO2 (%)</label>
                                    <input type="number" value={spo2} onChange={e => setSpo2(e.target.value)} className="w-2/3 border p-3 rounded-lg focus:ring-2 focus:ring-blue-500 text-lg" placeholder="98" />
                                </div>
                            </div>

                            {/* Daily Living Log */}
                            <div className="bg-white p-6 rounded-xl shadow border space-y-4">
                                <h2 className="text-lg font-bold border-b pb-2 text-green-800">生活記録</h2>

                                <div className="space-y-4 pt-2">
                                    <div className="flex items-center">
                                        <label className="font-medium text-gray-700 w-1/3 text-lg">食事形態</label>
                                        <select value={mealType} onChange={e => setMealType(e.target.value)} className="w-2/3 border p-3 rounded-xl text-lg bg-gray-50 focus:ring-2 focus:ring-blue-500 appearance-none">
                                            <option value="常食">常食</option>
                                            <option value="一口大">一口大</option>
                                            <option value="粗刻み食">粗刻み食</option>
                                            <option value="極刻み食">極刻み食</option>
                                            <option value="ペースト食">ペースト食</option>
                                            <option value="流動食">流動食</option>
                                        </select>
                                    </div>
                                    <div className="space-y-2">
                                        <label className="font-medium text-gray-700 block text-lg">食事量 (0〜10)</label>
                                        <div className="flex items-center space-x-4">
                                            <input type="range" min="0" max="10" value={mealAmount} onChange={e => setMealAmount(e.target.value)} className="w-full h-3 bg-gray-200 rounded-lg appearance-none cursor-pointer" />
                                            <span className="font-bold text-2xl text-blue-600 w-8 text-center">{mealAmount}</span>
                                        </div>
                                    </div>
                                </div>

                                <div className="space-y-2 pt-4 border-t border-dashed">
                                    <label className="font-medium text-gray-700 block text-lg">排泄状況</label>
                                    <select value={excretion} onChange={e => setExcretion(e.target.value)} className="w-full border p-4 rounded-xl text-lg bg-gray-50 focus:ring-2 focus:ring-blue-500 appearance-none">
                                        <option value="">選択してください</option>
                                        <option value="なし">なし</option>
                                        <option value="普通尿">普通尿</option>
                                        <option value="多尿">多尿</option>
                                        <option value="普通便">普通便</option>
                                        <option value="軟便">軟便</option>
                                        <option value="ハタ便">ハタ便</option>
                                        <option value="下痢">下痢</option>
                                    </select>
                                </div>

                                <div className="flex items-center justify-between pt-4 border-t border-dashed">
                                    <label className="font-medium text-gray-700 text-lg">入浴</label>
                                    <button
                                        type="button"
                                        onClick={() => setBathing(!bathing)}
                                        className={`px-8 py-3 rounded-xl font-bold text-lg transition ${bathing ? 'bg-blue-600 text-white shadow-md' : 'bg-gray-200 text-gray-600'}`}
                                    >
                                        {bathing ? '入浴済' : '未入浴'}
                                    </button>
                                </div>
                            </div>
                        </>
                    )}

                    {/* Memo */}
                    <div className="bg-white p-6 rounded-xl shadow border space-y-4">
                        <h2 className="text-lg font-bold border-b pb-2 text-purple-800">自由記述メモ</h2>
                        {attendance === '欠席' && (
                            <p className="text-orange-600 text-sm mb-2 font-bold">※欠席理由などがあればこちらにご記入ください。</p>
                        )}
                        <div className="mb-2 p-3 bg-orange-50 border border-orange-200 rounded text-sm text-gray-700 overflow-hidden">
                            <strong>現在保存されているメモ内容: </strong>
                            <div dangerouslySetInnerHTML={{ __html: memo || '（なし）' }} />
                        </div>
                        <textarea
                            value={memo}
                            onChange={e => setMemo(e.target.value)}
                            className="w-full border p-4 rounded-xl text-lg focus:ring-2 focus:ring-blue-500 min-h-[120px]"
                            placeholder="特記事項があれば入力してください"
                        />
                    </div>

                    <div className="h-20"></div> {/* Spacer */}

                    <div className="fixed bottom-0 left-0 w-full p-4 bg-white border-t border-gray-200 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.1)] z-10">
                        <button
                            type="submit"
                            disabled={saving}
                            className="w-full max-w-2xl mx-auto flex items-center justify-center bg-blue-600 hover:bg-blue-700 text-white py-4 px-6 rounded-xl font-bold text-xl shadow-md transition disabled:bg-blue-300"
                        >
                            {saving ? '保存中...' : '記録を保存する'}
                        </button>
                    </div>
                </form>
            </main>
        </div>
    );
}
