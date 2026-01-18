import { useQuery, useMutation } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Anchor, Calendar, Users, DollarSign, CreditCard, Loader2, Clock, MapPin, Edit2, Trash2, X, Plus, Newspaper } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { format } from "date-fns";
import { useI18n } from "@/hooks/useI18n";
import { useCruiseTranslations } from "@/hooks/useCruiseTranslations";
import Header from "@/components/header";
import Footer from "@/components/footer";
import { useToast } from "@/hooks/use-toast";
import { useState, useEffect, useRef } from "react";
import { Map, Anchor as AnchorIcon, MapPin as MapPinIcon, RotateCw, Download } from "lucide-react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

interface Booking {
  id: string;
  cruiseId: string;
  sailingId: string;
  passengerId: string;
  totalPrice: string;
  status: string;
  createdAt: string;
  cruise?: {
    id: string;
    name: string;
    shipId: string;
    ship?: {
      id: string;
      name: string;
    };
    line?: {
      id: string;
      name: string;
      code: string;
    };
  };
  sailing?: {
    id: string;
    departureDate: string;
    returnDate: string;
    basePrice: string;
    itinerary?: {
      id: string;
      ports?: Array<{
        id: string;
        destination?: {
          id: string;
          name: string;
          latitude?: number;
          longitude?: number;
        };
        dayNumber?: number;
        arrivalTime?: string;
        departureTime?: string;
      }>;
    };
  };
}

function ShipNewspaperSection({ sailingId }: { sailingId: string }) {
  const { translateUI } = useCruiseTranslations();
  const { toast } = useToast();
  const [selectedDay, setSelectedDay] = useState<number | null>(null);

  const { data: newspapers = [], isLoading } = useQuery({
    queryKey: [`/api/sailings/${sailingId}/newspapers`],
    queryFn: async () => {
      const res = await apiRequest('GET', `/api/sailings/${sailingId}/newspapers`);
      return res.json();
    },
  });

  if (isLoading) {
    return (
      <div className="pt-4 border-t text-center py-8">
        <Loader2 className="w-6 h-6 animate-spin mx-auto text-muted-foreground" />
        <p className="text-sm text-muted-foreground mt-2">{translateUI('선상신문 로딩 중...', 'Loading newspapers...')}</p>
      </div>
    );
  }

  if (newspapers.length === 0) {
    return (
      <div className="pt-4 border-t text-center py-8">
        <Newspaper className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
        <p className="text-sm text-muted-foreground">{translateUI('이용 가능한 선상신문이 없습니다', 'No newspapers available')}</p>
      </div>
    );
  }

  const selectedNewspaper = selectedDay ? newspapers.find((n: any) => n.day === selectedDay) : newspapers[0];

  return (
    <div className="pt-4 border-t space-y-3">
      <h3 className="font-semibold text-sm flex items-center gap-2">
        <Newspaper className="w-4 h-4" />
        {translateUI('선상신문', 'Ship Newspapers')}
      </h3>

      {/* Day Selector */}
      <div className="flex gap-2 flex-wrap">
        {newspapers.map((newspaper: any) => (
          <Button
            key={newspaper.id}
            size="sm"
            variant={selectedDay === newspaper.day ? 'default' : 'outline'}
            onClick={() => setSelectedDay(newspaper.day)}
            className="text-xs"
            data-testid={`button-newspaper-day-${newspaper.day}`}
          >
            Day {newspaper.day}
          </Button>
        ))}
      </div>

      {/* Newspaper Content */}
      {selectedNewspaper && (
        <div className="bg-slate-50 dark:bg-slate-900/30 p-4 rounded-lg border border-slate-200 dark:border-slate-700 space-y-3">
          <div>
            <h4 className="font-semibold text-sm">{selectedNewspaper.title}</h4>
            {selectedNewspaper.date && (
              <p className="text-xs text-muted-foreground">{selectedNewspaper.date}</p>
            )}
          </div>

          {/* Content */}
          {selectedNewspaper.content && (
            <div className="text-sm text-slate-700 dark:text-slate-300 whitespace-pre-wrap">
              {selectedNewspaper.content}
            </div>
          )}

          {/* Highlights */}
          {selectedNewspaper.highlights && selectedNewspaper.highlights.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">{translateUI('주요 이벤트', 'Highlights')}</p>
              <ul className="space-y-1 text-xs text-slate-700 dark:text-slate-300">
                {selectedNewspaper.highlights.map((highlight: string, idx: number) => (
                  <li key={idx} className="flex gap-2">
                    <span>•</span>
                    <span>{highlight}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Images */}
          {selectedNewspaper.images && selectedNewspaper.images.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">{translateUI('사진', 'Photos')}</p>
              <div className="grid grid-cols-2 gap-2">
                {selectedNewspaper.images.map((image: string, idx: number) => (
                  <img
                    key={idx}
                    src={image}
                    alt={`Newspaper ${selectedNewspaper.day} image ${idx}`}
                    className="w-full h-32 object-cover rounded"
                    data-testid={`img-newspaper-${selectedNewspaper.day}-${idx}`}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function ActivityScheduleSection({ bookingId }: { bookingId: string }) {
  const { translateUI } = useCruiseTranslations();
  const { toast } = useToast();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<any>(null);
  const [draggedItem, setDraggedItem] = useState<any>(null);
  const [schedulesList, setSchedulesList] = useState<any[]>([]);
  const [isAddingNew, setIsAddingNew] = useState(false);
  const [newForm, setNewForm] = useState<any>({
    day: 1,
    time: '09:00',
    type: 'activity',
    title: '',
    description: '',
    venue: '',
    dressCode: 'casual',
    notes: ''
  });

  const { data: schedules = [], isLoading, refetch } = useQuery({
    queryKey: [`/api/bookings/${bookingId}/activity-schedule`],
    queryFn: async () => {
      const res = await apiRequest('GET', `/api/bookings/${bookingId}/activity-schedule`);
      return res.json();
    },
  });

  // Update local state when schedules change
  useEffect(() => {
    setSchedulesList(schedules);
  }, [schedules]);

  const updateMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await apiRequest('PATCH', `/api/bookings/${bookingId}/activity-schedule/${data.id}`, {
        day: data.day,
        time: data.time,
        type: data.type,
        title: data.title,
        description: data.description,
        venue: data.venue,
        dressCode: data.dressCode,
        notes: data.notes
      });
      return res.json();
    },
    onSuccess: () => {
      toast({
        description: translateUI('일정이 수정되었습니다', 'Schedule updated'),
      });
      setEditingId(null);
      refetch();
    },
    onError: () => {
      toast({
        description: translateUI('수정 중 오류가 발생했습니다', 'Error updating schedule'),
        variant: 'destructive',
      });
    }
  });

  const deleteMutation = useMutation({
    mutationFn: async (scheduleId: string) => {
      const res = await apiRequest('DELETE', `/api/bookings/${bookingId}/activity-schedule/${scheduleId}`);
      return res.json();
    },
    onSuccess: () => {
      toast({
        description: translateUI('일정이 삭제되었습니다', 'Schedule deleted'),
      });
      refetch();
    },
    onError: () => {
      toast({
        description: translateUI('삭제 중 오류가 발생했습니다', 'Error deleting schedule'),
        variant: 'destructive',
      });
    }
  });

  const addMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await apiRequest('POST', `/api/bookings/${bookingId}/activity-schedule`, {
        day: parseInt(data.day),
        time: data.time,
        type: data.type,
        title: data.title,
        description: data.description,
        venue: data.venue,
        dressCode: data.dressCode,
        notes: data.notes
      });
      return res.json();
    },
    onSuccess: () => {
      toast({
        description: translateUI('일정이 추가되었습니다', 'Schedule added'),
      });
      setIsAddingNew(false);
      setNewForm({
        day: 1,
        time: '09:00',
        type: 'activity',
        title: '',
        description: '',
        venue: '',
        dressCode: 'casual',
        notes: ''
      });
      refetch();
    },
    onError: () => {
      toast({
        description: translateUI('추가 중 오류가 발생했습니다', 'Error adding schedule'),
        variant: 'destructive',
      });
    }
  });

  if (isLoading || schedulesList.length === 0) {
    return null;
  }

  // Group by day
  const groupedByDay = schedulesList.reduce((acc: any, schedule: any) => {
    if (!acc[schedule.day]) acc[schedule.day] = [];
    acc[schedule.day].push(schedule);
    return acc;
  }, {});

  const startEdit = (schedule: any) => {
    setEditingId(schedule.id);
    setEditForm({ ...schedule });
  };

  const handleDragStart = (schedule: any) => {
    setDraggedItem(schedule);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.currentTarget.classList.add('bg-blue-100', 'dark:bg-blue-900/40');
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.currentTarget.classList.remove('bg-blue-100', 'dark:bg-blue-900/40');
  };

  const handleDrop = (e: React.DragEvent, targetSchedule: any) => {
    e.preventDefault();
    e.currentTarget.classList.remove('bg-blue-100', 'dark:bg-blue-900/40');
    
    if (!draggedItem || draggedItem.id === targetSchedule.id) return;

    const newList = [...schedulesList];
    const draggedIdx = newList.findIndex(s => s.id === draggedItem.id);
    const targetIdx = newList.findIndex(s => s.id === targetSchedule.id);

    [newList[draggedIdx], newList[targetIdx]] = [newList[targetIdx], newList[draggedIdx]];
    setSchedulesList(newList);
    setDraggedItem(null);
  };

  return (
    <div className="pt-4 border-t space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-semibold text-sm flex items-center gap-2">
            <Calendar className="w-4 h-4" />
            {translateUI('크루즈 일정', 'Cruise Full Schedule')}
          </h3>
          <p className="text-xs text-muted-foreground mt-1">{translateUI('드래그하여 일정 순서를 변경할 수 있습니다', 'Drag to reorder activities')}</p>
        </div>
        <Button
          size="sm"
          onClick={() => setIsAddingNew(true)}
          disabled={isAddingNew}
          className="gap-1 bg-green-600 hover:bg-green-700 text-white"
          data-testid="button-add-schedule"
        >
          <Plus className="w-4 h-4" />
          {translateUI('일정 추가', 'Add Activity')}
        </Button>
      </div>

      {isAddingNew && (
        <div className="bg-green-50 dark:bg-green-900/20 p-4 rounded border border-green-200 dark:border-green-800 space-y-3">
          <h4 className="font-semibold text-sm">{translateUI('새 일정 추가', 'Add New Activity')}</h4>
          <div className="grid grid-cols-2 gap-2">
            <select
              value={newForm.day}
              onChange={(e) => setNewForm({ ...newForm, day: e.target.value })}
              className="border rounded px-2 py-1 text-xs"
              data-testid="select-add-day"
            >
              {[1, 2, 3, 4, 5, 6].map(d => (
                <option key={d} value={d}>Day {d}</option>
              ))}
            </select>
            <input
              type="time"
              value={newForm.time}
              onChange={(e) => setNewForm({ ...newForm, time: e.target.value })}
              className="border rounded px-2 py-1 text-xs"
              data-testid="input-add-time"
            />
            <select
              value={newForm.type}
              onChange={(e) => setNewForm({ ...newForm, type: e.target.value })}
              className="border rounded px-2 py-1 text-xs"
              data-testid="select-add-type"
            >
              <option value="breakfast">Breakfast</option>
              <option value="lunch">Lunch</option>
              <option value="dinner">Dinner</option>
              <option value="activity">Activity</option>
              <option value="shorex">Shore Excursion</option>
              <option value="show">Show</option>
              <option value="meeting">Meeting</option>
            </select>
            <select
              value={newForm.dressCode}
              onChange={(e) => setNewForm({ ...newForm, dressCode: e.target.value })}
              className="border rounded px-2 py-1 text-xs"
              data-testid="select-add-dresscode"
            >
              <option value="casual">Casual</option>
              <option value="smart_casual">Smart Casual</option>
              <option value="formal">Formal</option>
              <option value="elegant">Elegant</option>
            </select>
          </div>
          <input
            type="text"
            placeholder={translateUI('제목', 'Title')}
            value={newForm.title}
            onChange={(e) => setNewForm({ ...newForm, title: e.target.value })}
            className="border rounded px-2 py-1 text-xs w-full"
            data-testid="input-add-title"
          />
          <input
            type="text"
            placeholder={translateUI('장소', 'Venue')}
            value={newForm.venue}
            onChange={(e) => setNewForm({ ...newForm, venue: e.target.value })}
            className="border rounded px-2 py-1 text-xs w-full"
            data-testid="input-add-venue"
          />
          <textarea
            placeholder={translateUI('설명', 'Description')}
            value={newForm.description}
            onChange={(e) => setNewForm({ ...newForm, description: e.target.value })}
            className="border rounded px-2 py-1 text-xs w-full"
            rows={2}
            data-testid="input-add-description"
          />
          <textarea
            placeholder={translateUI('메모', 'Notes')}
            value={newForm.notes}
            onChange={(e) => setNewForm({ ...newForm, notes: e.target.value })}
            className="border rounded px-2 py-1 text-xs w-full"
            rows={2}
            data-testid="input-add-notes"
          />
          <div className="flex gap-2">
            <Button
              size="sm"
              onClick={() => addMutation.mutate(newForm)}
              disabled={addMutation.isPending || !newForm.title}
              className="text-xs bg-green-600 hover:bg-green-700"
              data-testid="button-save-new-schedule"
            >
              {addMutation.isPending ? translateUI('추가 중...', 'Adding...') : translateUI('추가', 'Add')}
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setIsAddingNew(false)}
              className="text-xs"
              data-testid="button-cancel-add-schedule"
            >
              {translateUI('취소', 'Cancel')}
            </Button>
          </div>
        </div>
      )}

      <div className="space-y-3">
        {Object.entries(groupedByDay)
          .sort((a, b) => parseInt(a[0]) - parseInt(b[0]))
          .map(([day, daySchedules]: [string, any]) => (
            <div key={day} className="bg-gradient-to-r from-slate-50 to-slate-100 dark:from-slate-900/50 dark:to-slate-800/50 p-4 rounded-lg border border-slate-200 dark:border-slate-700">
              <div className="mb-3 pb-3 border-b">
                <p className="font-bold text-sm text-slate-700 dark:text-slate-300">
                  📅 {translateUI(`Day ${day}`, `Day ${day}`)}
                </p>
              </div>
              <div className="space-y-2">
                {daySchedules.map((schedule: any, idx: number) => (
                  <div key={schedule.id}>
                    {editingId === schedule.id ? (
                      <div className="bg-blue-50 dark:bg-blue-900/20 p-3 rounded space-y-2 border border-blue-200 dark:border-blue-800">
                        <div className="grid grid-cols-2 gap-2">
                          <input
                            type="time"
                            value={editForm.time}
                            onChange={(e) => setEditForm({ ...editForm, time: e.target.value })}
                            className="border rounded px-2 py-1 text-xs"
                            data-testid="input-edit-time"
                          />
                          <input
                            type="text"
                            placeholder={translateUI('유형', 'Type')}
                            value={editForm.type}
                            onChange={(e) => setEditForm({ ...editForm, type: e.target.value })}
                            className="border rounded px-2 py-1 text-xs"
                            data-testid="input-edit-type"
                          />
                        </div>
                        <input
                          type="text"
                          placeholder={translateUI('제목', 'Title')}
                          value={editForm.title}
                          onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                          className="border rounded px-2 py-1 text-xs w-full"
                          data-testid="input-edit-title"
                        />
                        <input
                          type="text"
                          placeholder={translateUI('장소', 'Venue')}
                          value={editForm.venue}
                          onChange={(e) => setEditForm({ ...editForm, venue: e.target.value })}
                          className="border rounded px-2 py-1 text-xs w-full"
                          data-testid="input-edit-venue"
                        />
                        <input
                          type="text"
                          placeholder={translateUI('드레스코드', 'Dress Code')}
                          value={editForm.dressCode}
                          onChange={(e) => setEditForm({ ...editForm, dressCode: e.target.value })}
                          className="border rounded px-2 py-1 text-xs w-full"
                          data-testid="input-edit-dresscode"
                        />
                        <textarea
                          placeholder={translateUI('메모', 'Notes')}
                          value={editForm.notes}
                          onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })}
                          className="border rounded px-2 py-1 text-xs w-full"
                          rows={2}
                          data-testid="input-edit-notes"
                        />
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            onClick={() => updateMutation.mutate(editForm)}
                            disabled={updateMutation.isPending}
                            className="text-xs"
                            data-testid="button-save-schedule"
                          >
                            {updateMutation.isPending ? translateUI('저장 중...', 'Saving...') : translateUI('저장', 'Save')}
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setEditingId(null)}
                            className="text-xs"
                            data-testid="button-cancel-schedule"
                          >
                            {translateUI('취소', 'Cancel')}
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div
                        draggable
                        onDragStart={() => handleDragStart(schedule)}
                        onDragOver={handleDragOver}
                        onDragLeave={handleDragLeave}
                        onDrop={(e) => handleDrop(e, schedule)}
                        className="bg-white dark:bg-slate-800 p-3 rounded text-xs space-y-1 border border-slate-200 dark:border-slate-700 hover:border-primary dark:hover:border-primary transition-all cursor-move hover:shadow-md"
                        data-testid={`schedule-item-${schedule.id}`}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-muted-foreground">☰</span>
                            <Clock className="w-3 h-3 text-primary" />
                            <span className="font-bold text-primary">{schedule.time}</span>
                            <Badge variant="outline" className="text-xs bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300">{schedule.type}</Badge>
                          </div>
                          <div className="flex gap-1">
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => startEdit(schedule)}
                              className="h-6 w-6 p-0 hover:bg-blue-100 dark:hover:bg-blue-900/40"
                              data-testid={`button-edit-schedule-${schedule.id}`}
                            >
                              <Edit2 className="w-3 h-3 text-blue-600 dark:text-blue-400" />
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => deleteMutation.mutate(schedule.id)}
                              disabled={deleteMutation.isPending}
                              className="h-6 w-6 p-0 hover:bg-red-100 dark:hover:bg-red-900/40"
                              data-testid={`button-delete-schedule-${schedule.id}`}
                            >
                              <Trash2 className="w-3 h-3 text-red-600 dark:text-red-400" />
                            </Button>
                          </div>
                        </div>
                        <div className="font-bold text-slate-800 dark:text-slate-200">{schedule.title}</div>
                        {schedule.venue && (
                          <div className="flex items-center gap-1 text-muted-foreground">
                            <MapPin className="w-3 h-3" />
                            {schedule.venue}
                          </div>
                        )}
                        {schedule.dressCode && (
                          <div className="text-muted-foreground text-xs">
                            👔 {translateUI('드레스코드', 'Dress code')}: <span className="font-semibold">{schedule.dressCode}</span>
                          </div>
                        )}
                        {schedule.notes && (
                          <div className="text-muted-foreground italic text-xs bg-yellow-50 dark:bg-yellow-900/20 p-1 rounded">💡 {schedule.notes}</div>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ))}
      </div>
    </div>
  );
}

function CruiseMapSection({ booking }: { booking: Booking }) {
  const { translateUI } = useCruiseTranslations();
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const polylineRef = useRef<L.Polyline | null>(null);
  const [mapRotation, setMapRotation] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  // Fetch sailing details to get ports
  const { data: sailingDetails, isLoading } = useQuery({
    queryKey: [`/api/cruises/${booking.sailingId}`],
    queryFn: async () => {
      const res = await apiRequest('GET', `/api/cruises/${booking.sailingId}`);
      return res.json();
    },
    enabled: !!booking.sailingId
  });

  // Extract ports from sailing details (API returns itinerary array directly)
  const ports = (sailingDetails as any)?.itinerary || [];

  // Compute port coordinates once for consistency
  const portCoordinates = ports.map((port: any, idx: number) => {
    const destName = typeof port.destination === 'string' ? port.destination : (port.destination?.name || 'Port');
    const lat = typeof port.destination === 'object' 
      ? (port.destination?.latitude ? parseFloat(String(port.destination.latitude)) : 0)
      : 0;
    const lng = typeof port.destination === 'object'
      ? (port.destination?.longitude ? parseFloat(String(port.destination.longitude)) : 0)
      : 0;
    
    // Debug log
    console.log(`Port ${idx + 1}: ${destName}, Lat: ${lat}, Lng: ${lng}`, port);
    
    return {
      name: destName,
      day: port.day || port.dayNumber || idx + 1,
      lat,
      lng,
      arrival: port.arrivalTime,
      departure: port.departureTime,
      index: idx
    };
  });

  // Initialize Leaflet map
  useEffect(() => {
    if (!portCoordinates.length || !mapContainerRef.current) return;

    // Clean up existing map
    if (mapRef.current) {
      mapRef.current.remove();
      mapRef.current = null;
    }

    if (portCoordinates.length === 0) return;

    // Create bounds from all ports with padding
    const bounds = L.latLngBounds(
      portCoordinates.map((p: any) => [p.lat, p.lng] as [number, number])
    );

    // Initialize map with center
    const map = L.map(mapContainerRef.current, {
      zoomControl: true,
      scrollWheelZoom: true,
    }).fitBounds(bounds, { padding: [100, 100], maxZoom: 8 });
    
    mapRef.current = map;

    // Add OpenStreetMap tiles
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap',
      maxZoom: 19,
    }).addTo(map);

    // Add zoom control explicitly
    L.control.zoom({ position: 'topright' }).addTo(map);

    // Add drag event listeners for visual feedback
    map.on('dragstart', () => setIsDragging(true));
    map.on('dragend', () => setIsDragging(false));

    // Apply rotation to map panes only (not the container)
    const applyRotation = (rotation: number) => {
      const panes = map._container.querySelectorAll('.leaflet-pane');
      panes.forEach((pane: any) => {
        pane.style.transform = `rotate(${rotation}deg)`;
        pane.style.transformOrigin = 'center center';
        pane.style.transition = 'transform 0.2s ease';
      });
    };
    
    // Store the rotation function for later use
    (mapRef.current as any)._applyRotation = applyRotation;

    // Add port markers
    portCoordinates.forEach((port: any, idx: number) => {
      const isStart = idx === 0;
      const isEnd = idx === portCoordinates.length - 1;
      
      const markerColor = isStart ? '#22c55e' : isEnd ? '#ef4444' : '#3b82f6';
      
      const markerHtml = `
        <div style="
          background-color: ${markerColor};
          color: white;
          width: 40px;
          height: 40px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          font-weight: bold;
          font-size: 13px;
          border: 3px solid white;
          box-shadow: 0 2px 8px rgba(0,0,0,0.3);
          cursor: pointer;
        ">Day ${port.day}</div>
      `;

      const customIcon = L.divIcon({
        html: markerHtml,
        className: 'leaflet-marker',
        iconSize: [40, 40],
        iconAnchor: [20, 20],
        popupAnchor: [0, -20]
      });

      const popup = `
        <div style="font-family: Arial, sans-serif; font-size: 12px;">
          <div style="font-weight: bold; margin-bottom: 4px;">${port.name}</div>
          <div style="color: #666;">도착: ${port.arrival || '-'}</div>
          <div style="color: #666;">출발: ${port.departure || '-'}</div>
        </div>
      `;

      L.marker([port.lat, port.lng], { icon: customIcon })
        .bindPopup(popup, { maxWidth: 250 })
        .bindTooltip(port.name, { 
          permanent: true, 
          direction: 'top',
          offset: [0, -20],
          className: 'leaflet-tooltip-custom'
        })
        .addTo(map);
    });

    // Add route lines
    const polylineCoordinates = portCoordinates.map((p: any) => [p.lat, p.lng] as [number, number]);
    const polyline = L.polyline(polylineCoordinates, { 
      color: '#3b82f6', 
      weight: 3, 
      opacity: 0.8,
      dashArray: '10, 5',
      lineCap: 'round',
      lineJoin: 'round'
    }).addTo(map);
    
    polylineRef.current = polyline;

    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, [portCoordinates.length, portCoordinates]);
  
  if (isLoading) {
    return (
      <div className="pt-4 border-t space-y-3">
        <div className="text-sm text-muted-foreground text-center py-8">
          {translateUI('지도 로딩 중...', 'Loading map...')}
        </div>
      </div>
    );
  }

  if (portCoordinates.length === 0) {
    return (
      <div className="pt-4 border-t space-y-3">
        <div className="text-sm text-muted-foreground text-center py-8">
          {translateUI('포트 정보를 불러올 수 없습니다', 'Port information unavailable')}
        </div>
      </div>
    );
  }

  const handleRotateMap = () => {
    const newRotation = (mapRotation + 10) % 360;
    setMapRotation(newRotation);
    if (mapRef.current) {
      // Reapply rotation to all panes
      const panes = mapRef.current._container.querySelectorAll('.leaflet-pane');
      panes.forEach((pane: any) => {
        pane.style.transform = `rotate(${newRotation}deg)`;
        pane.style.transformOrigin = 'center center';
        pane.style.transition = 'transform 0.2s ease';
      });
    }
  };

  const handleRotateMapReverse = () => {
    const newRotation = (mapRotation - 10 + 360) % 360;
    setMapRotation(newRotation);
    if (mapRef.current) {
      // Reapply rotation to all panes
      const panes = mapRef.current._container.querySelectorAll('.leaflet-pane');
      panes.forEach((pane: any) => {
        pane.style.transform = `rotate(${newRotation}deg)`;
        pane.style.transformOrigin = 'center center';
        pane.style.transition = 'transform 0.2s ease';
      });
    }
  };

  const handleDownloadScreenshot = async () => {
    if (!mapContainerRef.current) return;
    try {
      const html2canvas = (await import('html2canvas')).default;
      const canvas = await html2canvas(mapContainerRef.current, {
        allowTaint: true,
        useCORS: true,
        backgroundColor: '#ffffff'
      });
      const link = document.createElement('a');
      link.href = canvas.toDataURL('image/png');
      link.download = `cruise-route-${new Date().toISOString().split('T')[0]}.png`;
      link.click();
    } catch (error) {
      console.error('스크린샷 다운로드 실패:', error);
    }
  };

  return (
    <div className="pt-4 border-t space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-sm flex items-center gap-2">
          <Map className="w-4 h-4" />
          {translateUI('크루즈 경로', 'Cruise Route')}
        </h3>
        <div className="flex items-center gap-2">
          <Button 
            size="sm" 
            variant="outline"
            onClick={handleRotateMapReverse}
            className="gap-2"
            data-testid="button-rotate-map-reverse"
            title={translateUI('반시계방향 회전', 'Rotate Counter-clockwise')}
          >
            <RotateCw className="w-3 h-3" style={{ transform: 'scaleX(-1)' }} />
          </Button>
          <Button 
            size="sm" 
            variant="outline"
            onClick={handleRotateMap}
            className="gap-2"
            data-testid="button-rotate-map"
            title={translateUI('시계방향 회전', 'Rotate Clockwise')}
          >
            <RotateCw className="w-3 h-3" />
          </Button>
          <Button 
            size="sm" 
            variant="outline"
            onClick={handleDownloadScreenshot}
            className="gap-2"
            data-testid="button-download-map"
          >
            <Download className="w-3 h-3" />
            {translateUI('다운로드', 'Screenshot')}
          </Button>
        </div>
      </div>
      
      <div 
        ref={mapContainerRef} 
        className="rounded-lg overflow-hidden bg-white dark:bg-slate-800"
        style={{ 
          height: '600px', 
          width: '100%', 
          minHeight: '500px', 
          borderWidth: '2px',
          borderColor: isDragging ? '#10b981' : '#93c5fd',
          boxShadow: isDragging ? '0 0 12px rgba(16, 185, 129, 0.5)' : '0 0 8px rgba(147, 197, 253, 0.3)',
          cursor: isDragging ? 'grabbing' : 'grab',
          transition: isDragging ? 'all 0.1s ease' : 'all 0.3s ease'
        }}
      />
      
      {/* Port details list */}
      <div className="space-y-2">
        <h4 className="font-semibold text-xs text-slate-700 dark:text-slate-300 flex items-center gap-2">
          <AnchorIcon className="w-3 h-3" />
          {translateUI('선박 경로 상세', 'Port Details')}
        </h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {portCoordinates.map((port: any) => {
            const isStart = port.index === 0;
            const isEnd = port.index === portCoordinates.length - 1;
            const badgeColor = isStart ? 'bg-green-500' : isEnd ? 'bg-red-500' : 'bg-blue-500';
            
            return (
              <div key={port.index} className="bg-white dark:bg-slate-800 p-2 rounded border border-slate-200 dark:border-slate-700 text-xs">
                <div className="flex items-start gap-2">
                  <div className="flex-shrink-0">
                    <div className={`w-5 h-5 rounded-full ${badgeColor} flex items-center justify-center text-white text-xs font-bold`}>
                      {port.day}
                    </div>
                  </div>
                  <div className="flex-1">
                    <p className="font-semibold text-slate-800 dark:text-slate-200">{port.name}</p>
                    {port.arrival && <p className="text-muted-foreground">🚢 {translateUI('도착', 'Arrival')}: {port.arrival}</p>}
                    {port.departure && <p className="text-muted-foreground">🚀 {translateUI('출발', 'Departure')}: {port.departure}</p>}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function PayNowButton({ bookingId, totalPrice, cruiseName }: { bookingId: string; totalPrice: string; cruiseName: string }) {
  const { translateUI } = useCruiseTranslations();
  
  const paymentMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest('POST', '/api/checkout', {
        bookingId,
        amount: Math.round(parseFloat(totalPrice) * 100),
        currency: 'USD',
        cruiseName
      });
      return res.json();
    },
    onSuccess: (data) => {
      if (data.url) {
        window.location.href = data.url;
      }
    }
  });

  return (
    <Button
      onClick={() => paymentMutation.mutate()}
      disabled={paymentMutation.isPending}
      className="gap-2 bg-green-600 hover:bg-green-700 text-white"
      data-testid="button-pay-now"
    >
      {paymentMutation.isPending ? (
        <>
          <Loader2 className="w-4 h-4 animate-spin" />
          {translateUI('결제 중...', 'Processing...')}
        </>
      ) : (
        <>
          <CreditCard className="w-4 h-4" />
          {translateUI('지금 결제', 'Pay Now')}
        </>
      )}
    </Button>
  );
}

export default function MyBookings() {
  const [, setLocation] = useLocation();
  const { formatCurrency, currentLanguage, currentCurrency } = useI18n();
  const { translateCruiseData, translateUI } = useCruiseTranslations();
  const [activeTab, setActiveTab] = useState<{ [key: string]: 'schedule' | 'map' }>({});

  // Re-render when language or currency changes
  const dateFormatter = new Intl.DateTimeFormat(currentLanguage === 'zh-CN' ? 'zh-Hans' : currentLanguage === 'zh-TW' ? 'zh-Hant' : currentLanguage, {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  });

  const { data: bookings = [], isLoading } = useQuery<Booking[]>({
    queryKey: ["/api/bookings"],
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary mx-auto"></div>
          <p className="mt-4 text-muted-foreground">{translateUI('로딩 중...', 'Loading...')}</p>
        </div>
      </div>
    );
  }

  return (
    <div key={`${currentLanguage}-${currentCurrency}`} className="min-h-screen bg-background">
      <Header />
      {/* Header */}
      <header className="bg-white border-b sticky top-4 z-40">
        <div className="max-w-7xl mx-auto px-4 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Button
                variant="ghost"
                onClick={() => setLocation("/")}
                className="gap-2"
                data-testid="button-back"
              >
                <ArrowLeft className="w-4 h-4" />
                {translateUI('홈으로', 'Back')}
              </Button>
              <div className="flex items-center gap-2">
                <Anchor className="w-6 h-6 text-primary" />
                <h1 className="text-2xl font-bold">{translateUI('내 예약', 'My Bookings')}</h1>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-6xl mx-auto px-4 py-8">
        {bookings.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <Anchor className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground text-lg">{translateUI('예약 내역이 없습니다', 'No bookings yet')}</p>
              <p className="text-sm text-muted-foreground mt-2">{translateUI('크루즈를 검색하고 예약해보세요', 'Search and book a cruise')}</p>
              <Button
                onClick={() => setLocation("/search")}
                className="mt-4"
                data-testid="button-search-cruises"
              >
                {translateUI('크루즈 검색하기', 'Search Cruises')}
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {bookings.map((booking) => (
              <Card key={booking.id} className="overflow-hidden hover:shadow-lg transition-shadow" data-testid={`booking-card-${booking.id}`}>
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <CardTitle className="text-lg">
                        {translateCruiseData(booking.cruise?.name) || translateUI('예약 정보', 'Booking Info')}
                      </CardTitle>
                      <p className="text-sm text-muted-foreground mt-1">
                        {translateUI('배', 'Ship')}: {translateCruiseData(booking.cruise?.ship?.name) || translateUI('미정', 'Pending')}
                      </p>
                    </div>
                    <Badge 
                      variant={booking.status === 'confirmed' ? 'default' : 'secondary'}
                      data-testid={`badge-status-${booking.id}`}
                    >
                      {booking.status === 'confirmed' ? translateUI('확정됨', 'Confirmed') : translateUI('대기중', 'Pending')}
                    </Badge>
                  </div>
                </CardHeader>

                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Departure */}
                    <div className="flex gap-3">
                      <Calendar className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />
                      <div>
                        <p className="text-sm text-muted-foreground">{translateUI('출발일', 'Departure')}</p>
                        <p className="font-semibold">
                          {booking.sailing?.departureDate
                            ? dateFormatter.format(new Date(booking.sailing.departureDate))
                            : translateUI('미정', 'Pending')}
                        </p>
                      </div>
                    </div>

                    {/* Return */}
                    <div className="flex gap-3">
                      <Anchor className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />
                      <div>
                        <p className="text-sm text-muted-foreground">{translateUI('귀항일', 'Return')}</p>
                        <p className="font-semibold">
                          {booking.sailing?.returnDate
                            ? dateFormatter.format(new Date(booking.sailing.returnDate))
                            : translateUI('미정', 'Pending')}
                        </p>
                      </div>
                    </div>

                    {/* Price */}
                    <div className="flex gap-3">
                      <DollarSign className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />
                      <div>
                        <p className="text-sm text-muted-foreground">{translateUI('총 가격', 'Total Price')}</p>
                        <p className="font-semibold text-lg">
                          {formatCurrency(booking.totalPrice, currentCurrency)}
                        </p>
                      </div>
                    </div>

                    {/* Booking ID */}
                    <div className="flex gap-3">
                      <Users className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />
                      <div>
                        <p className="text-sm text-muted-foreground">{translateUI('예약 번호', 'Booking Reference')}</p>
                        <p className="font-semibold font-mono text-sm">
                          {booking.id.substring(0, 8).toUpperCase()}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Booking Date */}
                  <div className="pt-4 border-t text-xs text-muted-foreground">
                    {translateUI('예약 번호', 'Booking Reference')}일: {booking.createdAt ? dateFormatter.format(new Date(booking.createdAt)) : translateUI('미정', 'Pending')}
                  </div>

                  {/* Tabs */}
                  <div className="pt-4 border-t flex gap-2 flex-wrap">
                    <Button
                      size="sm"
                      variant={(activeTab[booking.id] || 'schedule') === 'schedule' ? 'default' : 'outline'}
                      onClick={() => setActiveTab({ ...activeTab, [booking.id]: 'schedule' })}
                      className="text-xs"
                      data-testid={`tab-schedule-${booking.id}`}
                    >
                      {translateUI('일정', 'Schedule')}
                    </Button>
                    <Button
                      size="sm"
                      variant={(activeTab[booking.id] || 'schedule') === 'map' ? 'default' : 'outline'}
                      onClick={() => setActiveTab({ ...activeTab, [booking.id]: 'map' })}
                      className="text-xs"
                      data-testid={`tab-map-${booking.id}`}
                    >
                      {translateUI('지도', 'Map')}
                    </Button>
                    <Button
                      size="sm"
                      variant={(activeTab[booking.id] || 'schedule') === 'newspaper' ? 'default' : 'outline'}
                      onClick={() => setActiveTab({ ...activeTab, [booking.id]: 'newspaper' })}
                      className="text-xs"
                      data-testid={`tab-newspaper-${booking.id}`}
                    >
                      <Newspaper className="w-3 h-3 mr-1" />
                      {translateUI('선상신문', 'Newspaper')}
                    </Button>
                  </div>

                  {/* Tab Content */}
                  {(activeTab[booking.id] || 'schedule') === 'schedule' ? (
                    <ActivityScheduleSection bookingId={booking.id} />
                  ) : (activeTab[booking.id] || 'schedule') === 'map' ? (
                    <CruiseMapSection booking={booking} />
                  ) : (
                    <ShipNewspaperSection sailingId={booking.sailingId} />
                  )}

                  {/* Action Buttons */}
                  {booking.status === 'pending' && (
                    <div className="pt-4 flex gap-2">
                      <PayNowButton bookingId={booking.id} totalPrice={booking.totalPrice} cruiseName={booking.cruise?.name || 'Cruise'} />
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
