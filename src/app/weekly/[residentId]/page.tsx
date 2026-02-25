'use client';

import { useState, useEffect, use } from 'react';

// Utility to get week start and end
const getWeekRange = (dateString?: string) => {
    const curr = dateString ? new Date(dateString) : new Date();
    const first = curr.getDate() - curr.getDay() + 1; // Monday
    const last = first + 6; // Sunday

    const startDate = new Date(curr.setDate(first)).toISOString().split('T')[0];
    const endDate = new Date(curr.setDate(last)).toISOString().split('T')[0];
    return { startDate, endDate };
};

export default function WeeklyPage({ params }: { params: Promise<{ residentId: string }> }) {
    const resolvedParams = use(params);
    const residentId = resolvedParams.residentId;
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const [records, setRecords] = useState<any[]>([]);
    const [residentName, setResidentName] = useState('');

    useEffect(() => {
        const { startDate: start, endDate: end } = getWeekRange();
        setStartDate(start);
        setEndDate(end);
    }, []);

    useEffect(() => {
        if (startDate && endDate) {
            fetchWeeklyData();
        }
    }, [startDate, endDate]);

    const fetchWeeklyData = async () => {
        try {
            const res = await fetch(`/api/weekly?residentId=${residentId}&startDate=${startDate}&endDate=${endDate}`);
            const data = await res.json();
            if (data.records) {
                setRecords(data.records);
                setResidentName(data.residentName);
            }
        } catch (err) {
            console.error(err);
        }
    };

    const handlePrint = () => {
        window.print();
    };

    // Helper to format date nicely
    const formatDate = (dateString: string) => {
        const d = new Date(dateString);
        const dayNames = ['日', '月', '火', '水', '木', '金', '土'];
        return `${d.getMonth() + 1}/${d.getDate()} (${dayNames[d.getDay()]})`;
    };

    return (
        <div className="min-h-screen bg-gray-100 p-4 print:p-0 print:bg-white text-black">

            {/* Non-Printable Controls */}
            <div className="max-w-4xl mx-auto mb-6 flex justify-between items-center bg-white p-4 rounded-xl shadow print:hidden">
                <button onClick={() => window.history.back()} className="px-4 py-2 border rounded hover:bg-gray-50">戻る</button>
                <div className="flex items-center space-x-2">
                    <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} className="border p-2 rounded" />
                    <span>〜</span>
                    <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} className="border p-2 rounded" />
                </div>
                <button onClick={handlePrint} className="bg-blue-600 text-white px-6 py-2 rounded shadow hover:bg-blue-700">PDF印刷</button>
            </div>

            {/* Printable A4 Container */}
            <div className="max-w-[210mm] mx-auto bg-white print:w-[210mm] print:h-[297mm] print:shadow-none shadow-xl print:p-8 p-10 ring-1 ring-gray-200">

                <header className="border-b-4 border-blue-800 pb-4 mb-8 flex justify-between items-end">
                    <div>
                        <h1 className="text-3xl font-extrabold text-blue-900 tracking-wider">週間介護記録レポート</h1>
                        <p className="text-lg text-gray-600 mt-2 font-medium">対象期間: {startDate} 〜 {endDate}</p>
                    </div>
                    <div className="text-2xl font-bold bg-blue-50 px-6 py-2 border border-blue-200 rounded-lg">
                        {residentName} 様
                    </div>
                </header>

                <table className="w-full text-left border-collapse border border-gray-400">
                    <thead>
                        <tr className="bg-gray-100 text-sm">
                            <th className="border border-gray-400 p-2 w-24">日付</th>
                            <th className="border border-gray-400 p-2 w-20">体温(℃)</th>
                            <th className="border border-gray-400 p-2 w-24">血圧(mmHg)</th>
                            <th className="border border-gray-400 p-2 w-16">脈拍</th>
                            <th className="border border-gray-400 p-2 w-16">SpO2</th>
                            <th className="border border-gray-400 p-2 w-16">食事量</th>
                            <th className="border border-gray-400 p-2 w-20">排泄</th>
                            <th className="border border-gray-400 p-2 w-16">入浴</th>
                            <th className="border border-gray-400 p-2">特記事項</th>
                        </tr>
                    </thead>
                    <tbody>
                        {records.length === 0 ? (
                            <tr>
                                <td colSpan={9} className="text-center p-8 text-gray-500 font-medium border border-gray-400">
                                    指定期間の記録がありません
                                </td>
                            </tr>
                        ) : (
                            records.map((r, i) => (
                                <tr key={i} className="text-sm">
                                    <td className="border border-gray-400 p-2 font-bold bg-gray-50">{formatDate(r.record_date)}</td>
                                    <td className="border border-gray-400 p-2">{r.temperature || '-'}</td>
                                    <td className="border border-gray-400 p-2">{r.bp_high ? `${r.bp_high}/${r.bp_low}` : '-'}</td>
                                    <td className="border border-gray-400 p-2">{r.pulse || '-'}</td>
                                    <td className="border border-gray-400 p-2">{r.spo2 || '-'}</td>
                                    <td className="border border-gray-400 p-2 font-bold">{r.meal_amount}</td>
                                    <td className="border border-gray-400 p-2">{r.excretion || '-'}</td>
                                    <td className="border border-gray-400 p-2">{r.bathing ? '済' : '-'}</td>
                                    <td className="border border-gray-400 p-2 text-xs">
                                        {/* VULNERABILITY XSS via dangerouslySetInnerHTML happens here too during PDF Generation! */}
                                        <div dangerouslySetInnerHTML={{ __html: r.memo || '' }} />
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>

                {/* Footer for Print */}
                <div className="mt-12 pt-4 border-t-2 border-gray-300 flex justify-between text-gray-500">
                    <p>施設名: [施設名プレースホルダー]</p>
                    <p>出力日: {new Date().toISOString().split('T')[0]}</p>
                </div>

            </div>

            <style dangerouslySetInnerHTML={{
                __html: `
        @media print {
          body * {
            visibility: hidden;
          }
          .print\\:w-\\[210mm\\] * {
            visibility: visible;
          }
          .print\\:w-\\[210mm\\] {
            position: absolute;
            left: 0;
            top: 0;
            margin: 0;
            box-shadow: none;
          }
        }
      `}} />
        </div>
    );
}
