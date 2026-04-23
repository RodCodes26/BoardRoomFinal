import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/api/supabaseClient';
import { Button } from '@/components/ui/button';
import { Plus } from 'lucide-react';
import EventForm from '../components/events/EventForm';
import EventCard from '../components/events/EventCard.jsx';
import AttendanceModal from '../components/events/AttendanceModal';
import { useCurrentUser } from '@/hooks/useCurrentUser';

const CREATE_BUTTON_CLASS =
  'border border-indigo-900 bg-indigo-700 font-semibold text-white shadow-sm hover:bg-indigo-800';

export default function Events() {
  const [showForm, setShowForm] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null);
  const [attendanceEvent, setAttendanceEvent] = useState(null);
  const queryClient = useQueryClient();
  const { canManageEvents } = useCurrentUser();

  // 1. Updated Fetch Query
  const { data: events = [] } = useQuery({
    queryKey: ['events'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('events')
        .select('*')
        .order('date', { ascending: false });
      if (error) throw error;
      return data;
    }
  });

  // 2. Updated Mutations
  const createMutation = useMutation({
    mutationFn: async (data) => {
      const { error } = await supabase.from('events').insert([data]);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['events'] });
      setShowForm(false);
      setEditingEvent(null);
    }
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }) => {
      const { error } = await supabase.from('events').update(data).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['events'] });
      setShowForm(false);
      setEditingEvent(null);
    }
  });

  const deleteMutation = useMutation({
    mutationFn: async (id) => {
      const { error } = await supabase.from('events').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['events'] });
    }
  });

  const handleSubmit = (data) => {
    if (editingEvent) {
      updateMutation.mutate({ id: editingEvent.id, data });
    } else {
      createMutation.mutate(data);
    }
  };

  const handleEdit = (event) => {
    setEditingEvent(event);
    setShowForm(true);
  };

  const handleDelete = (id) => {
    if (confirm('Are you sure you want to delete this event?')) {
      deleteMutation.mutate(id);
    }
  };

  const upcomingEvents = events.filter(e => e.status === 'upcoming');
  const completedEvents = events.filter(e => e.status === 'completed');

  return (
    <div className="space-y-10">
      <div className="flex items-start justify-between gap-6">
        <div>
          <h1 className="text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">Events</h1>
          <p className="mt-3 text-lg text-slate-600">
            Manage your organization's events and meetings
          </p>
        </div>
        {canManageEvents && (
          <Button
            onClick={() => {
              setEditingEvent(null);
              setShowForm(true);
            }}
            className={`${CREATE_BUTTON_CLASS} h-12 px-6 rounded-xl`}
          >
            <Plus className="w-4 h-4 mr-2" />
            Create Event
          </Button>
        )}
      </div>

      {showForm && (
        <EventForm
          event={editingEvent}
          onSubmit={handleSubmit}
          onCancel={() => {
            setShowForm(false);
            setEditingEvent(null);
          }}
          isLoading={createMutation.isPending || updateMutation.isPending}
        />
      )}

      {/* Upcoming Events */}
      <div className="space-y-5">
        <h2 className="text-2xl font-bold text-slate-900">Upcoming Events</h2>
        {upcomingEvents.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {upcomingEvents.map((event) => (
              <EventCard
                key={event.id}
                event={event}
                onEdit={canManageEvents ? handleEdit : null}
                onDelete={canManageEvents ? handleDelete : null}
                onAttendance={setAttendanceEvent}
              />
            ))}
          </div>
        ) : (
          <p className="text-gray-500 text-center py-12 bg-gray-50 rounded-lg">
            No upcoming events
          </p>
        )}
      </div>

      {/* Completed Events */}
      {completedEvents.length > 0 && (
        <div className="space-y-5 pt-4">
          <h2 className="text-2xl font-bold text-slate-900">Past Events</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {completedEvents.slice(0, 6).map((event) => (
              <EventCard
                key={event.id}
                event={event}
                onEdit={canManageEvents ? handleEdit : null}
                onDelete={canManageEvents ? handleDelete : null}
                onAttendance={setAttendanceEvent}
              />
            ))}
          </div>
        </div>
      )}

      {attendanceEvent && (
        <AttendanceModal
          event={attendanceEvent}
          onClose={() => setAttendanceEvent(null)}
        />
      )}
    </div>
  );
}
