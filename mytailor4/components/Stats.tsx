
import React, { useMemo, useState } from 'react';
import { Order } from '../types';
import { AreaChart, Area, XAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { TrendingUp, ShoppingBag, Calendar, AlertCircle, CheckCircle2, Clock, ChevronLeft, ChevronRight, Package, User } from 'lucide-react';

interface Props {
  orders: Order[];
}

export const Stats: React.FC<Props> = ({ orders }) => {
  // Initialize to the start of the current week (Monday)
  const [startOfWeek, setStartOfWeek] = useState(() => {
    const d = new Date();
    const day = d.getDay() || 7; // Get current day number, convert Sun(0) to 7
    if (day !== 1) d.setHours(-24 * (day - 1)); // Go back to Monday
    return d; 
  });

  // Default selected date to Today
  const [selectedDateStr, setSelectedDateStr] = useState(new Date().toLocaleDateString('zh-CN'));

  const handleWeekChange = (offset: number) => {
      const newDate = new Date(startOfWeek);
      newDate.setDate(newDate.getDate() + (offset * 7));
      setStartOfWeek(newDate);
  };

  const weekDays = useMemo(() => {
    const days = [];
    const curr = new Date(startOfWeek);
    for (let i = 0; i < 7; i++) {
        const d = new Date(curr);
        d.setDate(curr.getDate() + i);
        days.push(d);
    }
    return days;
  }, [startOfWeek]);

  const stats = useMemo(() => {
    const totalIncome = orders.reduce((sum, o) => sum + o.price, 0);
    const pendingOrders = orders.filter(o => o.status === 'pending');
    
    // Critical Overdue Logic
    const now = Date.now();
    const criticalOrders = pendingOrders.filter(o => {
        const diff = (now - o.createdAt) / (1000 * 60 * 60 * 24);
        return diff > 5;
    });

    // Daily tasks for the calendar dots
    const tasksByDate: {[key: string]: {pending: number, completed: number}} = {};
    orders.forEach(o => {
        const d = new Date(o.createdAt).toLocaleDateString('zh-CN');
        if(!tasksByDate[d]) tasksByDate[d] = {pending: 0, completed: 0};
        if(o.status === 'completed') tasksByDate[d].completed++;
        else tasksByDate[d].pending++;
    });

    return { totalIncome, pendingCount: pendingOrders.length, criticalCount: criticalOrders.length, tasksByDate };
  }, [orders]);

  // Chart data: Last 7 days trend
  const chartData = useMemo(() => {
     const data = [];
     for(let i=6; i>=0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const key = d.toLocaleDateString('zh-CN', {month:'2-digit', day:'2-digit'});
        const fullDateStr = d.toLocaleDateString('zh-CN');
        
        const dayTotal = orders
            .filter(o => new Date(o.createdAt).toLocaleDateString('zh-CN') === fullDateStr)
            .reduce((sum, o) => sum + o.price, 0);
            
        data.push({ name: key, value: dayTotal });
     }
     return data;
  }, [orders]);

  // Filter orders for the selected date
  const selectedDateOrders = useMemo(() => {
      return orders.filter(o => new Date(o.createdAt).toLocaleDateString('zh-CN') === selectedDateStr);
  }, [orders, selectedDateStr]);

  return (
    <div className="min-h-screen bg-gray-50 p-4 pb-28">
      {/* Header */}
      <header className="mb-6 px-1">
          <h1 className="text-2xl font-serif font-bold text-gray-900">小刘裁缝铺</h1>
          <p className="text-gray-500 text-xs mt-1">今天也要加油鸭 💪</p>
      </header>

      {/* Alert Section */}
      {stats.criticalCount > 0 && (
          <div className="mb-6 bg-red-50 border border-red-100 rounded-2xl p-4 flex items-center justify-between shadow-sm animate-pulse">
              <div className="flex items-center text-red-700">
                  <AlertCircle className="w-5 h-5 mr-2" />
                  <span className="font-bold text-sm">有 {stats.criticalCount} 个订单积压超过5天！</span>
              </div>
              <span className="bg-red-200 text-red-800 text-xs px-2 py-1 rounded-full font-bold">急</span>
          </div>
      )}

      {/* Weekly Calendar */}
      <div className="bg-white rounded-3xl p-4 shadow-sm border border-gray-100 mb-6">
        <div className="flex justify-between items-center mb-4">
            <button onClick={() => handleWeekChange(-1)} className="p-1 rounded-full hover:bg-gray-100 text-gray-500">
                <ChevronLeft size={20} />
            </button>
            <div className="flex flex-col items-center">
                <h3 className="font-bold text-gray-800 text-sm flex items-center">
                    <Calendar size={16} className="mr-2 text-brand-500"/>
                    {selectedDateStr === new Date().toLocaleDateString('zh-CN') ? '今天' : selectedDateStr} 的详情
                </h3>
                <span className="text-xs text-gray-400">
                    {weekDays[0].toLocaleDateString('zh-CN', {month:'numeric', day:'numeric'})} - {weekDays[6].toLocaleDateString('zh-CN', {month:'numeric', day:'numeric'})}
                </span>
            </div>
            <button onClick={() => handleWeekChange(1)} className="p-1 rounded-full hover:bg-gray-100 text-gray-500">
                <ChevronRight size={20} />
            </button>
        </div>
        
        <div className="flex justify-between">
            {weekDays.map((date, idx) => {
                const dateStr = date.toLocaleDateString('zh-CN');
                const isSelected = selectedDateStr === dateStr;
                const isToday = new Date().toLocaleDateString('zh-CN') === dateStr;
                const task = stats.tasksByDate[dateStr];
                
                return (
                    <div 
                        key={idx} 
                        onClick={() => setSelectedDateStr(dateStr)}
                        className={`flex flex-col items-center space-y-2 cursor-pointer p-1 rounded-xl transition-all ${isSelected ? 'bg-brand-50' : ''}`}
                    >
                        <span className={`text-xs ${isSelected ? 'text-brand-600 font-bold' : 'text-gray-400'}`}>
                            {['一','二','三','四','五','六','日'][date.getDay() === 0 ? 6 : date.getDay() - 1]}
                        </span>
                        <div className={`w-9 h-9 flex items-center justify-center rounded-full text-sm font-bold transition-all
                            ${isSelected 
                                ? 'bg-brand-500 text-white shadow-md scale-110' 
                                : isToday ? 'bg-gray-200 text-gray-800' : 'bg-transparent text-gray-700'}`}>
                            {date.getDate()}
                        </div>
                        <div className="flex space-x-0.5 h-1.5">
                            {task?.pending > 0 && <div className="w-1.5 h-1.5 rounded-full bg-orange-400" />}
                            {task?.completed > 0 && <div className="w-1.5 h-1.5 rounded-full bg-gray-300" />}
                        </div>
                    </div>
                )
            })}
        </div>
      </div>

      {/* Selected Date Orders List (The Reaction!) */}
      <div className="mb-6">
          <h3 className="text-sm font-bold text-gray-800 mb-3 ml-1 flex items-center">
             <Package size={16} className="mr-2 text-brand-600"/>
             当日订单 ({selectedDateOrders.length})
          </h3>
          {selectedDateOrders.length > 0 ? (
              <div className="space-y-3">
                  {selectedDateOrders.map(order => (
                      <div key={order.id} className="bg-white p-3 rounded-2xl shadow-sm border border-gray-100 flex items-center justify-between">
                          <div className="flex items-center space-x-3 overflow-hidden">
                              <img src={order.images?.[0] || (order as any).imageBase64} className="w-10 h-10 rounded-lg object-cover bg-gray-100 flex-shrink-0" alt="mini"/>
                              <div className="min-w-0">
                                  <div className="font-bold text-gray-800 text-sm truncate">{order.customerName}</div>
                                  <div className="text-xs text-gray-500 truncate">{order.note || '无备注'}</div>
                              </div>
                          </div>
                          <div className="flex flex-col items-end flex-shrink-0 ml-2">
                              <span className="font-bold text-brand-600">¥{order.price}</span>
                              <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${order.status === 'completed' ? 'bg-green-100 text-green-700' : 'bg-orange-100 text-orange-700'}`}>
                                  {order.status === 'completed' ? '已发' : '未发'}
                              </span>
                          </div>
                      </div>
                  ))}
              </div>
          ) : (
              <div className="text-center py-8 bg-white rounded-2xl border border-dashed border-gray-200">
                  <p className="text-gray-400 text-sm">这一天没有记录哦</p>
              </div>
          )}
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-2 gap-4 mb-6">
        <div className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 flex flex-col justify-center">
             <div className="flex items-center text-orange-500 mb-1">
                 <Clock size={16} className="mr-2"/>
                 <span className="text-xs font-bold">全店积压</span>
             </div>
             <div className="text-2xl font-bold text-gray-900">{stats.pendingCount} <span className="text-xs text-gray-400">单</span></div>
        </div>
        <div className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 flex flex-col justify-center">
             <div className="flex items-center text-green-600 mb-1">
                 <CheckCircle2 size={16} className="mr-2"/>
                 <span className="text-xs font-bold">累计总收入</span>
             </div>
             <div className="text-2xl font-bold text-gray-900">¥{stats.totalIncome}</div>
        </div>
      </div>

      {/* Chart */}
      <div className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100">
        <h3 className="text-sm font-bold text-gray-800 mb-6">近7天收入趋势</h3>
        <div className="h-40 w-full -ml-2">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData}>
              <defs>
                <linearGradient id="colorVal" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#f97316" stopOpacity={0.2}/>
                  <stop offset="95%" stopColor="#f97316" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f4f6" />
              <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fontSize: 10, fill: '#9ca3af'}} />
              <Tooltip 
                contentStyle={{borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'}}
                formatter={(value: number) => [`¥${value}`, '']}
              />
              <Area type="monotone" dataKey="value" stroke="#f97316" strokeWidth={3} fillOpacity={1} fill="url(#colorVal)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};