import React from 'react';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Edit, Trash2, Calendar, User } from 'lucide-react';
import { format, isBefore, isValid, parseISO } from 'date-fns';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

export default function TaskCard({ task, onEdit, onDelete, onStatusChange }) {
  const priorityColors = {
    low: 'bg-blue-100 text-blue-800',
    medium: 'bg-yellow-100 text-yellow-800',
    high: 'bg-red-100 text-red-800'
  };

  const statusColors = {
    todo: 'bg-gray-100 text-gray-800',
    in_progress: 'bg-purple-100 text-purple-800',
    completed: 'bg-green-100 text-green-800'
  };

  // Safe Date Formatting
  const isOverdue = task.due_date && 
    isBefore(parseISO(task.due_date), new Date()) && 
    task.status !== 'completed';

  const formatTaskDate = (dateStr) => {
    if (!dateStr) return 'No date';
    const date = parseISO(dateStr);
    return isValid(date) ? format(date, 'MMM d, yyyy') : 'Invalid Date';
  };

  return (
    <Card className="hover:shadow-lg transition-shadow">
      <CardHeader className="pb-3">
        <div className="flex justify-between items-start">
          <h3 className="font-semibold text-lg text-gray-900">{task.title}</h3>
          {(onEdit || onDelete) && (
            <div className="flex space-x-1">
              {onEdit && (
                <Button variant="ghost" size="icon" onClick={() => onEdit(task)}>
                  <Edit className="w-4 h-4" />
                </Button>
              )}
              {onDelete && (
              <Button variant="ghost" size="icon" onClick={() => onDelete(task.id)}>
                <Trash2 className="w-4 h-4 text-red-500" />
              </Button>
              )}
            </div>
          )}
        </div>
        <div className="flex flex-wrap gap-2 mt-2">
          <Badge className={priorityColors[task.priority] || 'bg-gray-100'}>
            {task.priority || 'None'}
          </Badge>

          {onStatusChange ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className={`px-2 py-1 rounded-full text-xs font-medium ${statusColors[task.status] || 'bg-gray-100'} cursor-pointer hover:opacity-80`}>
                  {task.status?.replace('_', ' ') || 'Todo'}
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuItem onClick={() => onStatusChange(task, 'todo')}>To Do</DropdownMenuItem>
                <DropdownMenuItem onClick={() => onStatusChange(task, 'in_progress')}>In Progress</DropdownMenuItem>
                <DropdownMenuItem onClick={() => onStatusChange(task, 'completed')}>Completed</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <Badge className={statusColors[task.status] || 'bg-gray-100 text-gray-800'}>
              {task.status?.replace('_', ' ') || 'Todo'}
            </Badge>
          )}

          {isOverdue && (
            <Badge className="bg-red-500 text-white">Overdue</Badge>
          )}
        </div>
      </CardHeader>
      
      <CardContent className="space-y-2">
        {task.description && (
          <p className="text-sm text-gray-600 line-clamp-2">{task.description}</p>
        )}
        <div className="space-y-1 text-sm text-gray-600">
          <div className="flex items-center space-x-2">
            <User className="w-4 h-4" />
            <span>{task.assigned_to || 'Unassigned'}</span>
          </div>
          {task.due_date && (
            <div className="flex items-center space-x-2">
              <Calendar className="w-4 h-4" />
              <span className={isOverdue ? 'text-red-600 font-medium' : ''}>
                Due: {formatTaskDate(task.due_date)}
              </span>
            </div>
          )}
          <div className="pt-1">
            <Badge variant="outline" className="text-xs">
              {task.category?.replace('_', ' ') || 'General'}
            </Badge>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
