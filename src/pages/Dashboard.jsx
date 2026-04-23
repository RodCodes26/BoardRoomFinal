import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/api/supabaseClient';
import { Calendar, CheckSquare, DollarSign, TrendingDown } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { format, isAfter, isBefore } from 'date-fns';
import { useCurrentUser } from '@/hooks/useCurrentUser';

const positionColors = {
  President: 'bg-purple-100 text-purple-700',
  'Vice President': 'bg-blue-100 text-blue-700',
  Treasurer: 'bg-green-100 text-green-700',
  Secretary: 'bg-yellow-100 text-yellow-700',
  'Event Coordinator': 'bg-rose-100 text-rose-700',
  Member: 'bg-gray-100 text-gray-600',
};

export default function Dashboard() {
  const { user, position } = useCurrentUser();

  const { data: events = [] } = useQuery({
    queryKey: ['events'],
    queryFn: async () => {
      const { data, error } = await supabase.from('events').select('*');
      if (error) throw error;
      return data;
    }
  });

  const { data: tasks = [] } = useQuery({
    queryKey: ['tasks'],
    queryFn: async () => {
      const { data, error } = await supabase.from('tasks').select('*');
      if (error) throw error;
      return data;
    }
  });

  const { data: expenses = [] } = useQuery({
    queryKey: ['expenses'],
    queryFn: async () => {
      const { data, error } = await supabase.from('expenses').select('*');
      if (error) throw error;
      return data;
    }
  });

  const upcomingEvents = events.filter((event) => event.status === 'upcoming' && isAfter(new Date(event.date), new Date())).slice(0, 3);

  const pendingTasks = tasks.filter((task) => task.status !== 'completed');
  const overdueTasks = tasks.filter(
    (task) => task.due_date && isBefore(new Date(task.due_date), new Date()) && task.status !== 'completed'
  );

  const totalBudget = expenses.reduce((sum, expense) => {
    return sum + (expense.type === 'income' ? expense.amount : -expense.amount);
  }, 0);

  const thisMonthExpenses = expenses
    .filter((expense) => {
      const expenseDate = new Date(expense.date);
      const now = new Date();
      return (
        expenseDate.getMonth() === now.getMonth() &&
        expenseDate.getFullYear() === now.getFullYear() &&
        expense.type === 'expense'
      );
    })
    .reduce((sum, expense) => sum + expense.amount, 0);

  const stats = [
    { title: 'Upcoming Events', value: upcomingEvents.length, icon: Calendar, color: 'from-blue-500 to-blue-600', bgColor: 'bg-blue-50' },
    { title: 'Pending Tasks', value: pendingTasks.length, icon: CheckSquare, color: 'from-purple-500 to-purple-600', bgColor: 'bg-purple-50', subtitle: overdueTasks.length > 0 ? `${overdueTasks.length} overdue` : null },
    { title: 'Current Balance', value: `$${totalBudget.toFixed(2)}`, icon: DollarSign, color: 'from-green-500 to-green-600', bgColor: 'bg-green-50' },
    { title: 'Month Expenses', value: `$${thisMonthExpenses.toFixed(2)}`, icon: TrendingDown, color: 'from-orange-500 to-orange-600', bgColor: 'bg-orange-50' }
  ];

  return (
    <div className="space-y-10">
      <div className="space-y-3">
        <div className="flex items-center gap-3">
          <h1 className="text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">Dashboard</h1>
          {position && (
            <span className={`rounded-full px-4 py-1.5 text-sm font-semibold ${positionColors[position] || positionColors.Member}`}>
              {position}
            </span>
          )}
        </div>
        <p className="text-lg text-slate-600">
          Welcome to your organization overview{user?.full_name || user?.user_metadata?.full_name ? `, ${user.full_name || user.user_metadata?.full_name}` : ''}.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <Card key={stat.title} className="overflow-hidden bg-white">
              <CardContent className="p-7">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-base font-semibold text-slate-600">{stat.title}</p>
                    <p className="mt-3 text-4xl font-bold tracking-tight text-slate-900">{stat.value}</p>
                    {stat.subtitle && <p className="mt-2 text-sm font-semibold text-red-600">{stat.subtitle}</p>}
                  </div>
                  <div className={`flex h-14 w-14 items-center justify-center rounded-2xl ${stat.bgColor}`}>
                    <Icon className="h-7 w-7 text-slate-900/60" />
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Calendar className="w-5 h-5" />
              <span>Upcoming Events</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {upcomingEvents.length > 0 ? (
              <div className="space-y-3">
                {upcomingEvents.map((event) => (
                  <div key={event.id} className="rounded-xl border border-gray-300 bg-white p-5 shadow-sm">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <h4 className="text-lg font-semibold text-slate-900">{event.title}</h4>
                        <p className="mt-2 text-sm text-slate-600">{event.location}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-semibold text-slate-900">{format(new Date(event.date), 'MMM d')}</p>
                        <p className="text-sm text-slate-500">{event.start_time}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-gray-500 text-center py-8">No upcoming events</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <CheckSquare className="w-5 h-5" />
              <span>High Priority Tasks</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {pendingTasks.filter((task) => task.priority === 'high').length > 0 ? (
              <div className="space-y-3">
                {pendingTasks
                  .filter((task) => task.priority === 'high')
                  .slice(0, 3)
                  .map((task) => (
                    <div key={task.id} className="rounded-xl border border-gray-300 bg-white p-5 shadow-sm">
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <h4 className="text-lg font-semibold text-slate-900">{task.title}</h4>
                          <p className="mt-2 text-sm text-slate-600">Assigned to: {task.assigned_to}</p>
                        </div>
                        {task.due_date && (
                          <span
                            className={`rounded-full px-3 py-1 text-sm font-semibold ${
                              isBefore(new Date(task.due_date), new Date())
                                ? 'bg-red-100 text-red-700'
                                : 'bg-yellow-100 text-yellow-700'
                            }`}
                          >
                            {format(new Date(task.due_date), 'MMM d')}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
              </div>
            ) : (
              <p className="text-gray-500 text-center py-8">No high priority tasks</p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
