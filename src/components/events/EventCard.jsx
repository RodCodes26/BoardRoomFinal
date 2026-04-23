import React from 'react';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Calendar, MapPin, Clock, Edit, Trash2, Users } from 'lucide-react';
import { format, isValid, parseISO } from 'date-fns';

export default function EventCard({ event, onEdit, onDelete, onAttendance }) {
  const typeColors = {
    meeting: 'bg-blue-100 text-blue-800',
    social: 'bg-purple-100 text-purple-800',
    fundraiser: 'bg-green-100 text-green-800',
    workshop: 'bg-orange-100 text-orange-800',
    other: 'bg-gray-100 text-gray-800'
  };

  const statusColors = {
    upcoming: 'bg-yellow-100 text-yellow-800',
    completed: 'bg-green-100 text-green-800',
    cancelled: 'bg-red-100 text-red-800'
  };

  // Safe date formatter
  const formatDate = (dateString) => {
    if (!dateString) return 'No date set';
    const date = new Date(dateString);
    return isValid(date) ? format(date, 'EEEE, MMMM d, yyyy') : 'Invalid Date';
  };

  return (
    <Card className="hover:shadow-lg transition-shadow">
      <CardHeader className="pb-3">
        <div className="flex justify-between items-start">
          <h3 className="font-semibold text-lg text-gray-900">{event.title}</h3>
          {(onEdit || onDelete) && (
            <div className="flex space-x-1">
              {onEdit && (
                <Button variant="ghost" size="icon" onClick={() => onEdit(event)}>
                  <Edit className="w-4 h-4" />
                </Button>
              )}
              {onDelete && (
                <Button variant="ghost" size="icon" onClick={() => onDelete(event.id)}>
                  <Trash2 className="w-4 h-4 text-red-500" />
                </Button>
              )}
            </div>
          )}
        </div>
        <div className="flex space-x-2 mt-2">
          <Badge className={typeColors[event.type] || 'bg-gray-100 text-gray-800'}>
            {event.type}
          </Badge>
          <Badge className={statusColors[event.status] || 'bg-gray-100 text-gray-800'}>
            {event.status}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-2">
        {event.description && (
          <p className="text-sm text-gray-600 line-clamp-2">{event.description}</p>
        )}
        <div className="space-y-1 text-sm text-gray-600">
          <div className="flex items-center space-x-2">
            <Calendar className="w-4 h-4" />
            <span>{formatDate(event.date)}</span>
          </div>
          {event.start_time && (
            <div className="flex items-center space-x-2">
              <Clock className="w-4 h-4" />
              <span>
                {event.start_time}
                {event.end_time && ` - ${event.end_time}`}
              </span>
            </div>
          )}
          {event.location && (
            <div className="flex items-center space-x-2">
              <MapPin className="w-4 h-4" />
              <span>{event.location}</span>
            </div>
          )}
        </div>
        <Button
          variant="outline"
          size="sm"
          className="w-full mt-3"
          onClick={() => onAttendance(event)}
        >
          <Users className="w-4 h-4 mr-2" />
          Track Attendance
        </Button>
      </CardContent>
    </Card>
  );
}