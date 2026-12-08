export function parseSchedule(schedule) {
  if (!schedule) return null;
  
  if (typeof schedule === 'string') {
    try {
      return JSON.parse(schedule);
    } catch {
      return null;
    }
  }
  
  if (Array.isArray(schedule)) {
    return schedule;
  }
  
  if (typeof schedule === 'object') {
    return [schedule];
  }
  
  return null;
}

export function formatScheduleDisplay(schedule) {
  const parsed = parseSchedule(schedule);
  if (!parsed || parsed.length === 0) return 'Chưa có lịch';
  
  return parsed.map(s => `Thứ ${s.dayOfWeek} ${s.session} (${s.periods} tiết, ${s.startTime}-${s.endTime}, ${s.room})`).join(', ');
}

export function formatScheduleShort(schedule) {
  const parsed = parseSchedule(schedule);
  if (!parsed || parsed.length === 0) return 'Chưa có lịch';
  
  return parsed.map(s => `Thứ ${s.dayOfWeek} ${s.session}`).join(', ');
}

export function formatScheduleRooms(schedule) {
  const parsed = parseSchedule(schedule);
  if (!parsed || parsed.length === 0) return 'TBA';
  
  return parsed.map(s => s.room).join(', ');
}

export function getSessionCount(schedule) {
  const parsed = parseSchedule(schedule);
  if (!parsed || parsed.length === 0) return 0;
  
  return parsed.length;
}

export function formatScheduleForTable(schedule) {
  const parsed = parseSchedule(schedule);
  if (!parsed || parsed.length === 0) return 'Chưa có lịch';
  
  return parsed.map((s, idx) => (
    <div key={idx} className="flex items-center gap-1.5">
      <span className="material-symbols-outlined text-outline text-[18px]">calendar_today</span>
      <span>Thứ {s.dayOfWeek} • {s.session}</span>
    </div>
  ));
}

export function formatScheduleRoomsForTable(schedule) {
  const parsed = parseSchedule(schedule);
  if (!parsed || parsed.length === 0) return <span className="text-outline">—</span>;
  
  return parsed.map((s, idx) => (
    <div key={idx} className="flex items-center gap-1.5">
      <span className="material-symbols-outlined text-outline text-[18px]">schedule</span>
      <span>{s.room}</span>
    </div>
  ));
}