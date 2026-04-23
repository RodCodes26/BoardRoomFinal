import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase'; // Connected to our new Supabase client
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, Trash2, UserCheck, UserX } from 'lucide-react';

export default function AttendanceModal({ event, onClose }) {
  const [newMember, setNewMember] = useState({ name: '', email: '', status: 'present' });
  const queryClient = useQueryClient();

  // 1. Fetch Attendance from Supabase
  const { data: attendance = [] } = useQuery({
    queryKey: ['attendance', event.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('attendance')
        .select('*')
        .eq('event_id', event.id);
      if (error) throw error;
      return data;
    }
  });

  // 2. Create Mutation
  const createMutation = useMutation({
    mutationFn: async (data) => {
      const { data: result, error } = await supabase.from('attendance').insert([data]);
      if (error) throw error;
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['attendance', event.id] });
      setNewMember({ name: '', email: '', status: 'present' });
    }
  });

  // 3. Update Mutation
  const updateMutation = useMutation({
    mutationFn: async ({ id, status }) => {
      const { data, error } = await supabase
        .from('attendance')
        .update({ status })
        .eq('id', id);
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['attendance', event.id] });
    }
  });

  // 4. Delete Mutation
  const deleteMutation = useMutation({
    mutationFn: async (id) => {
      const { error } = await supabase.from('attendance').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['attendance', event.id] });
    }
  });

  const handleAddMember = () => {
    if (newMember.name) {
      createMutation.mutate({
        event_id: event.id,
        member_name: newMember.name,
        member_email: newMember.email,
        status: newMember.status
      });
    }
  };

  const presentCount = attendance.filter(a => a.status === 'present').length;
  const absentCount = attendance.filter(a => a.status === 'absent').length;

  return (
    <Dialog open={true} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Attendance: {event.title}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="flex space-x-4 p-4 bg-gray-50 rounded-lg">
            <div className="flex items-center space-x-2">
              <UserCheck className="w-5 h-5 text-green-600" />
              <span className="text-sm font-medium">Present: {presentCount}</span>
            </div>
            <div className="flex items-center space-x-2">
              <UserX className="w-5 h-5 text-red-600" />
              <span className="text-sm font-medium">Absent: {absentCount}</span>
            </div>
          </div>

          <div className="border rounded-lg p-4 space-y-3">
            <h3 className="font-medium">Add Attendee</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <Label htmlFor="name">Name *</Label>
                <Input
                  id="name"
                  value={newMember.name}
                  onChange={(e) => setNewMember({ ...newMember, name: e.target.value })}
                  placeholder="Member name"
                />
              </div>
              <div>
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={newMember.email}
                  onChange={(e) => setNewMember({ ...newMember, email: e.target.value })}
                  placeholder="member@email.com"
                />
              </div>
              <div>
                <Label htmlFor="status">Status</Label>
                <Select
                  value={newMember.status}
                  onValueChange={(value) => setNewMember({ ...newMember, status: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="present">Present</SelectItem>
                    <SelectItem value="absent">Absent</SelectItem>
                    <SelectItem value="excused">Excused</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <Button onClick={handleAddMember} className="w-full" disabled={!newMember.name}>
              <Plus className="w-4 h-4 mr-2" />
              Add Attendee
            </Button>
          </div>

          <div>
            <h3 className="font-medium mb-3">Attendance List ({attendance.length})</h3>
            {attendance.length > 0 ? (
              <div className="space-y-2">
                {attendance.map((record) => (
                  <div
                    key={record.id}
                    className="flex items-center justify-between p-3 border rounded-lg hover:bg-gray-50"
                  >
                    <div>
                      <p className="font-medium">{record.member_name}</p>
                      {record.member_email && (
                        <p className="text-sm text-gray-600">{record.member_email}</p>
                      )}
                    </div>
                    <div className="flex items-center space-x-2">
                      <Select
                        value={record.status}
                        onValueChange={(value) =>
                          updateMutation.mutate({ id: record.id, status: value })
                        }
                      >
                        <SelectTrigger className="w-32">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="present">Present</SelectItem>
                          <SelectItem value="absent">Absent</SelectItem>
                          <SelectItem value="excused">Excused</SelectItem>
                        </SelectContent>
                      </Select>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => deleteMutation.mutate(record.id)}
                      >
                        <Trash2 className="w-4 h-4 text-red-500" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-gray-500 text-center py-8 bg-gray-50 rounded-lg">
                No attendance records yet
              </p>
            )}
          </div>
        </div>

        <DialogFooter>
          <Button onClick={onClose}>Close</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
