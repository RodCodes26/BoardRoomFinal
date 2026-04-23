import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/api/supabaseClient';
import { Button } from '@/components/ui/button';
import { Plus } from 'lucide-react';
import TaskForm from '../components/tasks/TaskForm';
import TaskCard from '../components/tasks/TaskCard';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useCurrentUser } from '@/hooks/useCurrentUser';

const CREATE_BUTTON_CLASS =
  'border border-indigo-900 bg-indigo-700 font-semibold text-white shadow-sm hover:bg-indigo-800';

export default function Tasks() {
  const [showForm, setShowForm] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [filterStatus, setFilterStatus] = useState('all');
  const queryClient = useQueryClient();
  const { canManageTasks, canDeleteTasks } = useCurrentUser();

  const { data: tasks = [] } = useQuery({
    queryKey: ['tasks'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('tasks')
        .select('*')
        .order('created_date', { ascending: false });
      if (error) throw error;
      return data;
    }
  });

  const createMutation = useMutation({
    mutationFn: async (data) => {
      const { error } = await supabase.from('tasks').insert([data]);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      setShowForm(false);
      setEditingTask(null);
    }
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }) => {
      const { error } = await supabase.from('tasks').update(data).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      setShowForm(false);
      setEditingTask(null);
    }
  });

  const deleteMutation = useMutation({
    mutationFn: async (id) => {
      const { error } = await supabase.from('tasks').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
    }
  });

  const handleSubmit = (data) => {
    if (editingTask) {
      updateMutation.mutate({ id: editingTask.id, data });
    } else {
      createMutation.mutate(data);
    }
  };

  const handleEdit = (task) => {
    setEditingTask(task);
    setShowForm(true);
  };

  const handleDelete = (id) => {
    if (confirm('Are you sure you want to delete this task?')) {
      deleteMutation.mutate(id);
    }
  };

  const handleStatusChange = (task, newStatus) => {
    updateMutation.mutate({ id: task.id, data: { ...task, status: newStatus } });
  };

  const filteredTasks = tasks.filter(task => {
    if (filterStatus === 'all') return true;
    return task.status === filterStatus;
  });

  const tasksByPriority = {
    high: filteredTasks.filter(t => t.priority === 'high'),
    medium: filteredTasks.filter(t => t.priority === 'medium'),
    low: filteredTasks.filter(t => t.priority === 'low')
  };

  return (
    <div className="space-y-10">
      <div className="flex items-start justify-between gap-6">
        <div>
          <h1 className="text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">Tasks</h1>
          <p className="mt-3 text-lg text-slate-600">Track and manage team assignments</p>
        </div>
        {canManageTasks && (
          <Button
            onClick={() => {
              setEditingTask(null);
              setShowForm(true);
            }}
            className={`${CREATE_BUTTON_CLASS} h-12 px-6 rounded-xl`}
          >
            <Plus className="w-4 h-4 mr-2" />
            Create Task
          </Button>
        )}
      </div>

      {showForm && canManageTasks && (
        <TaskForm
          task={editingTask}
          onSubmit={handleSubmit}
          onCancel={() => {
            setShowForm(false);
            setEditingTask(null);
          }}
          isLoading={createMutation.isPending || updateMutation.isPending}
        />
      )}

      <Tabs value={filterStatus} onValueChange={setFilterStatus}>
        <TabsList className="h-12 rounded-xl bg-slate-100 p-1 shadow-sm">
          <TabsTrigger value="all">All Tasks</TabsTrigger>
          <TabsTrigger value="todo">To Do</TabsTrigger>
          <TabsTrigger value="in_progress">In Progress</TabsTrigger>
          <TabsTrigger value="completed">Completed</TabsTrigger>
        </TabsList>
      </Tabs>

      <div className="space-y-10">
        {['high', 'medium', 'low'].map((priority) => {
          const priorityTasks = tasksByPriority[priority];
          if (priorityTasks.length === 0) return null;
          
          return (
            <div key={priority}>
              <h2 className="mb-5 text-2xl font-bold capitalize text-slate-900">
                {priority} Priority ({priorityTasks.length})
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {priorityTasks.map((task) => (
                  <TaskCard
                    key={task.id}
                    task={task}
                    onEdit={canManageTasks ? handleEdit : null}
                    onDelete={canDeleteTasks ? handleDelete : null}
                    onStatusChange={canManageTasks ? handleStatusChange : null}
                  />
                ))}
              </div>
            </div>
          );
        })}

        {filteredTasks.length === 0 && (
          <p className="rounded-xl bg-white py-12 text-center text-gray-500 shadow-sm">
            No tasks found
          </p>
        )}
      </div>
    </div>
  );
}
