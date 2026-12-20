interface Event {
  id: number;
  time: string;
  title: string;
  description: string;
}

interface EventTimelineProps {
  events: Event[];
}

function EventTimeline({ events }: EventTimelineProps) {
  return (
    <section className="panel timeline-panel" id="event-timeline">
      <div className="panel-heading">
        <div>
          <h3>Recent Network Events</h3>
          <p>Latest activity across the network</p>
        </div>
        <span className="chart-label">ACTIVITY</span>
      </div>

      <div className="event-list">
        {events.length === 0 ? (
          <p>No events available.</p>
        ) : (
          events.map((event) => (
            <div className="event-item" key={event.id}>
              <div className="event-marker" />
              <div className="event-content">
                <span className="event-time">{event.time}</span>
                <h4>{event.title}</h4>
                <p>{event.description}</p>
              </div>
            </div>
          ))
        )}
      </div>
    </section>
  );
}

export default EventTimeline;