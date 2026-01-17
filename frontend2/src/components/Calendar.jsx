import React from "react";
import { useDroppable } from "@dnd-kit/core";
import "./Calendar.css";

const CalendarDay = ({
  day,
  dateKey,
  rehearsals,
  isToday,
  isPast,
  onDateClick,
}) => {
  const { setNodeRef, isOver } = useDroppable({
    id: `date-${dateKey}`,
    data: { date: dateKey, day },
  });

  const handleClick = () => {
    if (onDateClick) {
      onDateClick(dateKey, day);
    }
  };

  return (
    <div
      ref={setNodeRef}
      className={`calendar-day ${isToday ? "today" : ""} ${
        isPast ? "past" : ""
      } ${isOver ? "drop-over" : ""}`}
      onClick={handleClick}
    >
      <div className="calendar-day-number">{day}</div>
      {rehearsals.length > 0 && (
        <div className="calendar-rehearsals">
          {rehearsals.slice(0, 2).map((rehearsal) => (
            <div key={rehearsal.id} className="calendar-rehearsal-badge">
              {rehearsal.startTime
                ? rehearsal.startTime.substring(0, 5)
                : "TBA"}
            </div>
          ))}
          {rehearsals.length > 2 && (
            <div className="calendar-rehearsal-badge more">
              +{rehearsals.length - 2}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

const Calendar = ({
  currentMonth,
  currentYear,
  rehearsalsByDate,
  onDateClick,
}) => {
  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
  const firstDayOfMonth = new Date(currentYear, currentMonth, 1).getDay();

  const monthNames = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ];

  const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  const formatDateKey = (day) => {
    const date = new Date(currentYear, currentMonth, day);
    return date.toISOString().split("T")[0];
  };

  const isToday = (day) => {
    const today = new Date();
    return (
      day === today.getDate() &&
      currentMonth === today.getMonth() &&
      currentYear === today.getFullYear()
    );
  };

  const isPastDate = (day) => {
    const date = new Date(currentYear, currentMonth, day);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return date < today;
  };

  const renderDay = (day, index) => {
    if (day === null) {
      return <div key={`empty-${index}`} className="calendar-day empty" />;
    }

    const dateKey = formatDateKey(day);
    const dayRehearsals = rehearsalsByDate[dateKey] || [];

    return (
      <CalendarDay
        key={day}
        day={day}
        dateKey={dateKey}
        rehearsals={dayRehearsals}
        isToday={isToday(day)}
        isPast={isPastDate(day)}
        onDateClick={onDateClick}
      />
    );
  };

  const days = [];
  // Add empty cells for days before the first day of the month
  for (let i = 0; i < firstDayOfMonth; i++) {
    days.push(null);
  }
  // Add all days of the month
  for (let day = 1; day <= daysInMonth; day++) {
    days.push(day);
  }

  return (
    <div className="calendar-container">
      <div className="calendar-header">
        <h2 className="calendar-month-year">
          {monthNames[currentMonth]} {currentYear}
        </h2>
      </div>
      <div className="calendar-grid">
        {/* Day names header */}
        {dayNames.map((dayName) => (
          <div key={dayName} className="calendar-day-name">
            {dayName}
          </div>
        ))}
        {/* Calendar days */}
        {days.map((day, index) => renderDay(day, index))}
      </div>
    </div>
  );
};

export default Calendar;
